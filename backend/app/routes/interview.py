
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.services.interview_service import (
    generate_interview_question,
    evaluate_interview_answer
)

from app.database.repository import (
    save_interview_session,
    get_interview_sessions
)

router = APIRouter(
    prefix="/api/interview",
    tags=["AI Mock Interview"]
)


class InterviewQuestionRequest(BaseModel):
    target_role: str = Field(min_length=1, max_length=100)
    difficulty: str = Field(min_length=1, max_length=20)


class InterviewAnswerRequest(BaseModel):
    target_role: str = Field(min_length=1, max_length=100)
    difficulty: str = Field(default="Easy", max_length=20)
    question: str = Field(min_length=1, max_length=2000)
    answer: str = Field(min_length=1, max_length=4000)


@router.post("/question")
def create_question(request: InterviewQuestionRequest):
    if request.difficulty not in ["Easy", "Medium", "Hard"]:
        raise HTTPException(
            status_code=400,
            detail="Difficulty must be Easy, Medium, or Hard."
        )

    try:
        return generate_interview_question(
            request.target_role,
            request.difficulty
        )

    except RuntimeError:
        raise HTTPException(
            status_code=503,
            detail="AI service is not configured correctly."
        )

    except Exception as exc:
        print(f"Interview question error: {type(exc).__name__}")
        raise HTTPException(
            status_code=502,
            detail="Could not generate an interview question."
        )


@router.post("/evaluate")
def evaluate_answer(request: InterviewAnswerRequest):
    if request.difficulty not in ["Easy", "Medium", "Hard"]:
        raise HTTPException(
            status_code=400,
            detail="Difficulty must be Easy, Medium, or Hard."
        )

    try:
        evaluation = evaluate_interview_answer(
            request.target_role,
            request.question,
            request.answer
        )

        save_interview_session(
            request.target_role,
            request.difficulty,
            request.question,
            request.answer,
            evaluation
        )

        return evaluation

    except RuntimeError:
        raise HTTPException(
            status_code=503,
            detail="AI service is not configured correctly."
        )

    except Exception as exc:
        print(f"Interview evaluation error: {type(exc).__name__}")
        raise HTTPException(
            status_code=502,
            detail="Could not evaluate the interview answer."
        )


@router.get("/history")
def interview_history():
    try:
        sessions = get_interview_sessions()

        return {
            "total": len(sessions),
            "sessions": sessions
        }

    except Exception as exc:
        print(f"Interview history error: {type(exc).__name__}")
        raise HTTPException(
            status_code=500,
            detail="Could not retrieve interview history."
        )
