from fastapi import APIRouter, Depends, status, HTTPException
from fastapi.responses import StreamingResponse
from sqlalchemy.ext.asyncio import AsyncSession
from uuid import UUID

from app.core.database import get_db
from app.auth.dependencies import RoleChecker
from app.models.models import User, UserRole
from app.services.rag_service import RagService
from functools import lru_cache
from typing import List
from app.rag_pipeline.rag_schema import (
    AskQuestionResponse, 
    CreateConversationRequest, 
    AskQuestionRequest,
    MessageResponse,
    ConversationResponse,
    CreateConversationResponse,
    VideoPrimerResponse
)
from app.rag_pipeline.primer import VideoPrimerAgent

router = APIRouter(
    prefix="/chat",
    tags=["Chat & RAG"]
)

# Dependency injection for RagService (singleton pattern)
@lru_cache(maxsize=1)
def get_rag_service() -> RagService:
    return RagService()

any_user = RoleChecker(allowed_roles=[UserRole.USER, UserRole.ADMIN])

@router.post("/conversations", status_code=status.HTTP_201_CREATED, response_model=CreateConversationResponse)
async def create_conversation(
    request: CreateConversationRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(any_user),
    rag_service: RagService = Depends(get_rag_service)
):
    """
    Initialize a new conversation.
    If the video is not indexed, it will start the indexing process via Celery.
    """
    conversation = await rag_service.create_conversation(
        user_id=current_user.id,
        youtube_url=str(request.youtube_url),
        db=db
    )
    return {
        "message": "Conversation created",
        "conversation_id": conversation.id,
        "video_id": conversation.video_id
    }

@router.get("/conversations", status_code=status.HTTP_200_OK, response_model=List[ConversationResponse])
async def get_user_conversations(
    video_id: UUID | None = None,
    page: int = 1,
    limit: int = 20,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(any_user),
    rag_service: RagService = Depends(get_rag_service)
):
    """
    Get conversations for the current user, optionally filtered by video and paginated.
    """
    skip = max(0, (page - 1) * limit)
    conversations = await rag_service.get_user_conversations(
        user_id=current_user.id,
        db=db,
        video_id=video_id,
        skip=skip,
        limit=limit
    )
    return conversations

@router.get("/videos/{video_id}/primer", status_code=status.HTTP_200_OK, response_model=VideoPrimerResponse)
async def get_video_primer(
    video_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(any_user),
    rag_service: RagService = Depends(get_rag_service)
):
    """
    Fast Primer Agent: Instant zero-shot cheat sheet & starter questions via Groq.
    Available before full transcript indexing completes.
    """
    video = await rag_service.video_repo.get_by_video_id(video_id, db)
    if not video:
        raise HTTPException(status_code=404, detail="Video not found")
    primer = await VideoPrimerAgent.generate_primer(
        video_title=video.title or video.youtube_video_id,
        language=video.language or "en"
    )
    return primer

from app.schemas.video_schema import VideoResponse
@router.get("/videos", status_code=status.HTTP_200_OK, response_model=List[VideoResponse])
async def get_user_videos(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(any_user),
    rag_service: RagService = Depends(get_rag_service)
):
    """
    Get all unique videos processed/chatted by the current user.
    """
    videos = await rag_service.get_user_videos(
        user_id=current_user.id,
        db=db
    )
    return videos

@router.get("/conversations/{conversation_id}/messages", status_code=status.HTTP_200_OK, response_model=List[MessageResponse])
async def get_chat_history(
    conversation_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(any_user),
    rag_service: RagService = Depends(get_rag_service)
):
    """
    Get all messages for a specific conversation in strict chronological order.
    """
    return await rag_service.conversation_repo.get_chat_history(
        conversation_id=conversation_id,
        user_id=current_user.id,
        db=db
    )

@router.post("/conversations/{conversation_id}/ask", response_model=AskQuestionResponse)
async def ask_question(
    conversation_id: UUID,
    request: AskQuestionRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(any_user),
    rag_service: RagService = Depends(get_rag_service)
):
    """
    Ask a question and wait for the full response (No Streaming).
    """
    return await rag_service.ask_question(
        conversation_id=conversation_id,
        user_id=current_user.id,
        question=request.question,
        db=db
    )

@router.post("/conversations/{conversation_id}/stream")
async def ask_question_stream(
    conversation_id: UUID,
    request: AskQuestionRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(any_user),
    rag_service: RagService = Depends(get_rag_service)
):
    """
    Ask a question and receive a Server-Sent Events (SSE) stream for typing effect.
    Performs pre-stream validation so that any 404, 400, or 403 errors are returned
    as proper HTTP responses before streaming response headers are committed.
    """
    _, youtube_video_id, video_title, chat_history = await rag_service.prepare_streaming_context(
        conversation_id=conversation_id,
        user_id=current_user.id,
        question=request.question,
        db=db
    )

    return StreamingResponse(
        rag_service.stream_rag_response(
            conversation_id=conversation_id,
            question=request.question,
            youtube_video_id=youtube_video_id,
            video_title=video_title,
            chat_history=chat_history
        ),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache, no-transform",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no"
        }
    )

@router.delete("/conversations/{conversation_id}", status_code=status.HTTP_200_OK)
async def delete_conversation(
    conversation_id: UUID,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(any_user),
    rag_service: RagService = Depends(get_rag_service)
):
    """
    Delete a conversation.
    """
    return await rag_service.delete_conversation(
        conversation_id=conversation_id,
        user_id=current_user.id,
        db=db
    )
