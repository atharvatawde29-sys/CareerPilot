from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel, Field
from app.auth.auth import get_current_user

from app.services.roadmap_service import generate_learning_roadmap
from app.database.repository import (
    save_learning_roadmap,
    get_learning_roadmaps
)

router = APIRouter(
    prefix="/api/roadmap",
    tags=["Learning Roadmap"]
)


class RoadmapRequest(BaseModel):
    target_role: str = Field(min_length=1, max_length=100)
    missing_skills: list[str] = Field(min_length=1, max_length=30)


class RoadmapWeek(BaseModel):
    week: int
    title: str
    focus: str
    topics: list[str]
    practical_task: str


class RoadmapResponse(BaseModel):
    target_role: str
    overview: str
    estimated_duration: str
    roadmap: list[RoadmapWeek]


@router.post("/generate", response_model=RoadmapResponse)
def create_roadmap(
    request: RoadmapRequest,
    current_user: dict = Depends(get_current_user)
):

    try:
        result = generate_learning_roadmap(
            request.target_role,
            request.missing_skills
        )
        save_learning_roadmap(current_user["id"], request.target_role, result)

        return RoadmapResponse(**result)

    except RuntimeError:
        raise HTTPException(
            status_code=503,
            detail="AI service is not configured correctly."
        )

    except Exception as exc:
        print(f"Roadmap generation error: {type(exc).__name__}")

        raise HTTPException(
            status_code=502,
            detail="Could not generate the learning roadmap."
        )
    
@router.get("/history")
def roadmap_history(
    current_user: dict = Depends(get_current_user)
):
    try:
        roadmaps = get_learning_roadmaps(current_user["id"])

        return {
            "total": len(roadmaps),
            "roadmaps": roadmaps
        }

    except Exception as exc:
        print(f"Roadmap history error: {type(exc).__name__}")

        raise HTTPException(
            status_code=500,
            detail="Could not retrieve roadmap history."
        )