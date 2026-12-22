
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.services.ai_service import generate_career_response

router = APIRouter(
    prefix="/api/ai",
    tags=["AI"]
)


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=4000)


class ChatResponse(BaseModel):
    response: str


@router.post("/chat", response_model=ChatResponse)
def chat(request: ChatRequest):

    try:
        answer = generate_career_response(request.message)

        return ChatResponse(response=answer)

    except RuntimeError as exc:
        raise HTTPException(
            status_code=503,
            detail=str(exc)
        )

    except Exception as exc:
        print(f"AI service error: {type(exc).__name__}")

        raise HTTPException(
            status_code=502,
            detail="AI service request failed. Check your Groq configuration."
        )
