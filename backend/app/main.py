
from fastapi import FastAPI

app = FastAPI(
    title="CareerPilot API",
    description="AI-powered career intelligence platform",
    version="1.0.0"
)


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
