from fastapi import Request, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import User
from app.enums import Role

def get_current_user(
    request: Request,
    db: Session = Depends(get_db)
) -> User:
    user_id = request.session.get("user_id")
    if not user_id:
        raise HTTPException(status_code=401, detail="Not authenticated")
    user = db.get(User, user_id)
    if not user:
        request.session.clear()
        raise HTTPException(status_code=401, detail="Not authenticated")
    return user

def require_requester(
    current_user: User = Depends(get_current_user)
) -> User:
    if current_user.role != Role.REQUESTER:
        raise HTTPException(status_code=403, detail="Requester access required")
    return current_user

def require_agent(
    current_user: User = Depends(get_current_user)
) -> User:
    if current_user.role != Role.AGENT:
        raise HTTPException(status_code=403, detail="Agent access required")
    return current_user