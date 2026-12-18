from uuid import UUID
from sqlalchemy.ext.asyncio import AsyncSession
from app.core.database import sessionlocal
from app.rag_pipeline.chunker import TranscriptChunkerService
from app.rag_pipeline.ingestion import YoutubeTranscriptService
from app.rag_pipeline.vector_store import QdrantService
from app.repositories.video_repository import VideoRepository
from app.models.models import VideoStatus
from app.core.logger import logger
from app.rag_pipeline.rag_schema import IndexingResponse
from app.core.redis import redis_client
import json

async def _publish_progress(db_video_id: UUID | str, stage: str, percent: int, message: str):
    try:
        data = json.dumps({
            "video_id": str(db_video_id),
            "stage": stage,
            "percent": percent,
            "message": message
        })
        await redis_client.set(f"video_progress:{db_video_id}", data, ex=300)
        await redis_client.publish(f"channel_progress:{db_video_id}", data)
    except Exception as e:
        logger.debug(f"Redis progress update note: {e}")

class VideoIndexingService:
    def __init__(self, transcript_service=None, chunker_service=None, qdrant_service=None, video_repo=None):
        self.transcript_service = transcript_service or YoutubeTranscriptService()
        self.chunker = chunker_service or TranscriptChunkerService()
        self.qdrant_service = qdrant_service or QdrantService()
        self.video_repo = video_repo or VideoRepository()

    async def index_video(self, db_video_id: UUID, db: AsyncSession | None = None) -> IndexingResponse:
        youtube_video_id = ""
        try:
            # 1. Fetch video and set status to PROCESSING in an isolated short-lived session.
            async with sessionlocal() as init_db:
                video = await self.video_repo.get_by_video_id(db_video_id, init_db)
                if not video:
                    raise ValueError(f"Video with ID {db_video_id} not found in database.")
                youtube_video_id = str(video.youtube_video_id)
                logger.info(f"Starting indexing for video {youtube_video_id}")
                await self.video_repo.update_status(video, VideoStatus.PROCESSING, init_db)
                await _publish_progress(db_video_id, "capturing", 15, "Fetching YouTube transcript...")

            # 2. Get the transcript from the Youtube API (No DB connection held open)
            transcript = self.transcript_service.fetch_transcription(video_id=youtube_video_id)
            if not transcript or not transcript.segments:
                raise ValueError(
                    f"Could not retrieve transcript for video {youtube_video_id}. "
                    "YouTube blocked the request from this cloud server (IP ban), or the video has captions disabled."
                )
            await _publish_progress(db_video_id, "chunking", 40, f"Transcript fetched ({len(transcript.segments)} segments). Structuring chunks...")

            # 3. Chunking (No DB connection held open)
            chunks = self.chunker.chunk_transcript(transcript)
            await _publish_progress(db_video_id, "embedding", 70, f"Generating FastEmbed vectors for {len(chunks)} chunks...")

            # 4. Adding chunk to Vector Store (Generating embeddings via FastEmbed)
            self.qdrant_service.add_documents(documents=chunks)

            # 5. Update Metadata and Status to READY using a fresh DB session
            async with sessionlocal() as fresh_db:
                fresh_video = await self.video_repo.get_by_video_id(db_video_id, fresh_db)
                if fresh_video:
                    await self.video_repo.update_metadata(fresh_video, fresh_db, language=transcript.language_code)
                    await self.video_repo.update_status(fresh_video, VideoStatus.READY, fresh_db)
            
            await _publish_progress(db_video_id, "ready", 100, "Knowledge base ready!")

            logger.info(
                f"Video indexed successfully | db_id={db_video_id} | youtube_id={youtube_video_id} | chunks={len(chunks)}"
            )

            return IndexingResponse(
                success=True,
                message="Video indexed successfully.",
                video_id=youtube_video_id,
                language=transcript.language_code,
                segments=len(transcript.segments),
                chunks_indexed=len(chunks),
            )
        except Exception as e:
            logger.exception(f"Failed to index video {youtube_video_id or db_video_id}: {e}")
            await _publish_progress(db_video_id, "failed", 0, str(e))
            try:
                async with sessionlocal() as error_db:
                    err_video = await self.video_repo.get_by_video_id(db_video_id, error_db)
                    if err_video:
                        await self.video_repo.update_status(err_video, VideoStatus.FAILED, error_db, error_message=str(e))
            except Exception as inner_e:
                logger.error(f"Failed to record FAILED status for video {youtube_video_id or db_video_id}: {inner_e}")
            raise