from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.services.job_matching_service import calculate_job_match

router = APIRouter(
    prefix="/api/jobs",
    tags=["Job Matching"]
)


class JobMatchRequest(BaseModel):
    candidate_skills: list[str] = Field(
        min_length=1,
        max_length=50
    )


@router.post("/match")
def match_jobs(request: JobMatchRequest):

    try:
        results = calculate_job_match(
            request.candidate_skills
        )

        return {
            "total_jobs": len(results),
            "jobs": results
        }

    except Exception as exc:
        print(f"Job matching error: {type(exc).__name__}")

        raise HTTPException(
            status_code=500,
            detail="Job matching failed."
        )