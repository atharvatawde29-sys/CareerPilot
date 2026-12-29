
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routes.skills import router as skills_router
from app.routes.ai import router as ai_router
from app.routes.resume import router as resume_router
from app.routes.roadmap import router as roadmap_router
from app.routes.jobs import router as jobs_router
from app.routes.interview import router as interview_router
from app.routes.auth import router as auth_router
from app.database.database import create_tables



app = FastAPI(
    title="CareerPilot API",
    description="AI-powered career intelligence platform",
    version="1.0.0"
)

@app.on_event("startup")
def startup_event():
    create_tables()
    print("CareerPilot database initialized successfully!")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
    "http://127.0.0.1:5500",
    "http://localhost:5500",
    "https://careerpilot-1.netlify.app",
    "https://atharvatawde29-sys.github.io",
    "https://atharvatawde29-sys.github.io",
],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"]
)

# Register application routes
app.include_router(ai_router)
app.include_router(resume_router)
app.include_router(skills_router)
app.include_router(roadmap_router)
app.include_router(jobs_router)
app.include_router(interview_router)
app.include_router(auth_router)


@app.get("/")
def home():
    return {
        "message": "Welcome to CareerPilot!",
        "status": "Backend is running"
    }


@app.get("/health")
def health_check():
    return {
        "status": "healthy",
        "application": "CareerPilot"
    }
