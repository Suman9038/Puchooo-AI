from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import JsonOutputParser
from app.rag_pipeline.rag_schema import VideoPrimerResponse
from app.rag_pipeline.llm import LLMModels
from app.core.logger import logger

class VideoPrimerAgent:
    """
    Zero-shot LangChain agent powered by Groq (or fallback LLM).
    Generates an instant 2-sentence executive summary, top 3 concepts, and 3 starter questions
    directly from video metadata while Qdrant vector indexing runs in the background.
    """
    
    @staticmethod
    def get_chain():
        llm = LLMModels.get_groq_llm() or LLMModels.get_fallback_router_llm()
        parser = JsonOutputParser(pydantic_object=VideoPrimerResponse)
        
        prompt = ChatPromptTemplate.from_messages([
            (
                "system",
                """You are Puchooo AI's Video Primer Agent.
Analyze the YouTube video title and return an instant learning preview for a student.
Be concise, educational, and engaging.

{format_instructions}"""
            ),
            (
                "human",
                "Video Title: {video_title}\nLanguage: {language}"
            )
        ]).partial(format_instructions=parser.get_format_instructions())

        return prompt | llm | parser

    @classmethod
    async def generate_primer(cls, video_title: str, language: str = "en") -> dict:
        try:
            chain = cls.get_chain()
            return await chain.ainvoke({
                "video_title": video_title,
                "language": language
            })
        except Exception as e:
            logger.warning(f"Failed to generate AI primer: {e}")
            # Resilient fallback so the UI never crashes
            return {
                "summary": f"Learn key concepts and insights from '{video_title}'.",
                "key_takeaways": [
                    "Core definitions and real-world context",
                    "Practical walk-through and implementation steps",
                    "Summary and best practices"
                ],
                "starter_questions": [
                    f"What is the main topic covered in {video_title}?",
                    "Can you explain the most important concept in simple words?",
                    "What are the key steps or takeaways?"
                ]
            }
