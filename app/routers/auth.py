from fastapi import APIRouter, Request, Depends, Form, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.services.auth import authenticate_user
from app.dependencies import get_current_user
from app.models import User
from app.security import generate_csrf_token, validate_csrf_token

router = APIRouter()

@router.post("/login")
def login(
    request: Request,
    email: str = Form(...),
    password: str = Form(...),
    csrf_token: str | None = Form(None),
    db: Session = Depends(get_db)
):
    validate_csrf_token(request, csrf_token)

    user = authenticate_user(db, email, password)

    if not user:
        raise HTTPException(
            status_code=401,
            detail="Invalid email or password"
        )

    request.session.clear()
    request.session["user_id"] = user.id

    generate_csrf_token(request)

    return {"message": "Login successful"}

@router.get("/me")
def get_me(
    current_user: User = Depends(get_current_user)
):
    return {
        "id": current_user.id,
        "name": current_user.name,
        "email": current_user.email,
        "role": current_user.role.value
    }

@router.post("/logout")
def logout(
    request: Request,
    csrf_token: str | None = Form(None)
):
    validate_csrf_token(request, csrf_token)

    request.session.clear()

    return {"message": "Logout successful"}

@router.get("/csrf-token")
def get_csrf_token(request: Request):
    token = request.session.get("csrf_token")

    if not token:
        token = generate_csrf_token(request)

    return {"csrf_token": token}