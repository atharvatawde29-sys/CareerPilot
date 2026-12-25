
from io import BytesIO

from fastapi import APIRouter, File, HTTPException, UploadFile, Depends
from pydantic import BaseModel
from pypdf import PdfReader

from app.services.resume_analysis_service import analyze_resume
from app.database.repository import (
    save_resume_analysis,
    get_resume_analyses
)
from app.auth.auth import get_current_user

router = APIRouter(
    prefix="/api/resume",
    tags=["Resume Analyzer"]
)

MAX_FILE_SIZE = 10 * 1024 * 1024
MAX_PAGES = 20
MAX_TEXT_LENGTH = 40000


class ResumeAnalysisResponse(BaseModel):
    filename: str
    total_pages: int
    candidate_summary: str
    education: list[str]
    technical_skills: list[str]
    soft_skills: list[str]
    experience: list[str]
    projects: list[str]
    strengths: list[str]
    improvements: list[str]
    recommended_actions: list[str]


def extract_resume_text(file_content: bytes) -> tuple[str, int]:

    if not file_content.startswith(b"%PDF-"):
        raise HTTPException(
            status_code=400,
            detail="The uploaded file is not a valid PDF."
        )

    try:
        pdf = PdfReader(BytesIO(file_content), strict=True)

        if pdf.is_encrypted:
            raise HTTPException(
                status_code=400,
                detail="Password-protected PDFs are not supported."
            )

        if len(pdf.pages) == 0:
            raise HTTPException(
                status_code=400,
                detail="The PDF contains no pages."
            )

        if len(pdf.pages) > MAX_PAGES:
            raise HTTPException(
                status_code=400,
                detail="Resume must not exceed 20 pages."
            )

        extracted_text = ""

        for page in pdf.pages:
            extracted_text += (page.extract_text() or "") + "\n"

        extracted_text = extracted_text.strip()

        if not extracted_text:
            raise HTTPException(
                status_code=422,
                detail="No readable text found in this PDF. OCR may be required."
            )

        if len(extracted_text) > MAX_TEXT_LENGTH:
            extracted_text = extracted_text[:MAX_TEXT_LENGTH]

        return extracted_text, len(pdf.pages)

    except HTTPException:
        raise

    except Exception:
        raise HTTPException(
            status_code=400,
            detail="Could not read this PDF."
        )


@router.post("/upload")
async def upload_resume(
    file: UploadFile = File(...),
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
            detail="File is too large. Maximum size is 10 MB."
        )

    extracted_text, total_pages = extract_resume_text(file_content)

    return {
        "filename": file.filename,
        "total_pages": total_pages,
        "character_count": len(extracted_text),
        "extracted_text": extracted_text
    }


@router.post(
    "/analyze",
    response_model=ResumeAnalysisResponse
)
async def analyze_uploaded_resume(
    file: UploadFile = File(...),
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
            detail="File is too large. Maximum size is 10 MB."
        )

    extracted_text, total_pages = extract_resume_text(file_content)

    try:
        analysis = analyze_resume(extracted_text)
        save_resume_analysis(current_user["id"], file.filename, analysis)

        return ResumeAnalysisResponse(
            filename=file.filename,
            total_pages=total_pages,
            **analysis
        )

    except RuntimeError:
        raise HTTPException(
            status_code=503,
            detail="AI service is not configured correctly."
        )

    except Exception as exc:
        print(f"Resume analysis error: {type(exc).__name__}")

        raise HTTPException(
            status_code=502,
            detail="Resume analysis failed. Please try again."
        )
@router.get("/history")
def resume_history(
    current_user: dict = Depends(get_current_user)
):
    try:
        analyses = get_resume_analyses(current_user["id"])

        return {
            "total": len(analyses),
            "analyses": analyses
        }

    except Exception as exc:
        print(f"Resume history error: {type(exc).__name__}")

        raise HTTPException(
            status_code=500,
            detail="Could not retrieve resume history."
        )
    try:
        return {
            "total": len(get_resume_analyses()),
            "analyses": get_resume_analyses()
        }
    except Exception as exc:
        print(f"Resume history error: {type(exc).__name__}")
        raise HTTPException(
            status_code=500,
            detail="Could not retrieve resume history."
        )