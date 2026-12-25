from fastapi import APIRouter, HTTPException, UploadFile, File, Depends
from pydantic import BaseModel, Field

from app.services.skill_gap_service import analyze_skill_gap
from app.services.resume_analysis_service import analyze_resume
from app.routes.resume import extract_resume_text, MAX_FILE_SIZE

from app.database.repository import (
    save_skill_analysis,
    get_skill_analyses
)
from app.auth.auth import get_current_user

router = APIRouter(
    prefix="/api/skills",
    tags=["Skill Gap Analysis"]
)


class SkillGapRequest(BaseModel):
    candidate_skills: list[str] = Field(min_length=1)
    target_role: str


class SkillGapResponse(BaseModel):
    target_role: str
    total_required_skills: int
    matched_skills: list[str]
    missing_skills: list[str]
    match_percentage: int


@router.post("/analyze", response_model=SkillGapResponse)
def analyze_skills(
    request: SkillGapRequest,
    current_user: dict = Depends(get_current_user)
):
    try:
        result = analyze_skill_gap(
            request.candidate_skills,
            request.target_role
        )
        return SkillGapResponse(**result)

    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    except Exception as exc:
        print(f"Skill gap analysis error: {type(exc).__name__}")
        raise HTTPException(
            status_code=500,
            detail="Skill gap analysis failed."
        )


@router.post("/analyze-resume")
async def analyze_resume_skills(
    file: UploadFile = File(...),
    target_role: str = "Python Developer",
    current_user: dict = Depends(get_current_user)
):
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(
            status_code=400,
            detail="Please upload a PDF file."
        )

    file_content = await file.read(MAX_FILE_SIZE + 1)
    await file.close()

    if len(file_content) > MAX_FILE_SIZE:
        raise HTTPException(
            status_code=413,
            detail="File size must not exceed 10 MB."
        )

    extracted_text, _ = extract_resume_text(file_content)

    try:
        resume_data = analyze_resume(extracted_text)

        candidate_skills = (
            resume_data.get("technical_skills", [])
            + resume_data.get("soft_skills", [])
        )

        result = analyze_skill_gap(
            candidate_skills,
            target_role
        )

        save_skill_analysis(current_user["id"], result)
        return {
            "candidate_summary": resume_data.get("candidate_summary", ""),
            **result
        }

    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))

    except RuntimeError:
        raise HTTPException(
            status_code=503,
            detail="AI service is not configured correctly."
        )

    except Exception as exc:
        print(f"Resume skill analysis error: {type(exc).__name__}")
        raise HTTPException(
            status_code=502,
            detail="Resume skill analysis failed."
        )
@router.get("/history")
def skill_analysis_history(
    current_user: dict = Depends(get_current_user)
):
    try:
        analyses = get_skill_analyses(current_user["id"])

        return {
            "total": len(analyses),
            "analyses": analyses
        }

    except Exception as exc:
        print(f"Skill history error: {type(exc).__name__}")

        raise HTTPException(
            status_code=500,
            detail="Could not retrieve skill analysis history."
        )