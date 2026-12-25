
import re
import sqlite3

from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel, Field

from app.auth.auth import (
    hash_password,
    verify_password,
    create_access_token,
    get_current_user
)
from app.database.repository import (
    save_user,
    get_user_by_email
)

router = APIRouter(
    prefix="/api/auth",
    tags=["Authentication"]
)


class RegisterRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=100)
    email: str = Field(min_length=5, max_length=254)
    password: str = Field(min_length=8, max_length=128)

class LoginRequest(BaseModel):
    email: str = Field(min_length=5, max_length=254)
    password: str = Field(min_length=1, max_length=128)

@router.post("/register", status_code=201)
def register_user(request: RegisterRequest):

    full_name = request.full_name.strip()
    email = request.email.strip().lower()

    if len(full_name) < 2:
        raise HTTPException(
            status_code=400,
            detail="Please enter a valid full name."
        )

    if not re.fullmatch(r"[^@\s]+@[^@\s]+\.[^@\s]+", email):
        raise HTTPException(
            status_code=400,
            detail="Please enter a valid email address."
        )

    if get_user_by_email(email):
        raise HTTPException(
            status_code=409,
            detail="An account with this email already exists."
        )

    hashed_password = hash_password(request.password)

    try:
        user_id = save_user(
            full_name,
            email,
            hashed_password
        )
    except sqlite3.IntegrityError:
        raise HTTPException(
            status_code=409,
            detail="An account with this email already exists."
        )

    return {
        "message": "Account created successfully!",
        "user": {
            "id": user_id,
            "full_name": full_name,
            "email": email
        }
    }

@router.post("/login")
def login_user(request: LoginRequest):

    email = request.email.strip().lower()

    user = get_user_by_email(email)

    if not user or not verify_password(
        request.password,
        user["password_hash"]
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password."
        )

    access_token = create_access_token(user["id"])

    return {
        "message": "Login successful!",
        "access_token": access_token,
        "token_type": "bearer",
        "user": {
            "id": user["id"],
            "full_name": user["full_name"],
            "email": user["email"]
        }
    }

@router.get("/me")
def get_my_profile(
    current_user: dict = Depends(get_current_user)
):
    return {
        "message": "Authenticated successfully!",
        "user": current_user
    }
