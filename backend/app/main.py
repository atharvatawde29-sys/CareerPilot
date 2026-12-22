
from fastapi import FastAPI
from app.routes.ai import router as ai_router

app = FastAPI(
    title="CareerPilot API",
    description="AI-powered career intelligence platform",
    version="1.0.0"
)

# Register AI routes
app.include_router(ai_router)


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
