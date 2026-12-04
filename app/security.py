from pwdlib import PasswordHash
import secrets
from fastapi import Request, HTTPException

password_hasher = PasswordHash.recommended()


def hash_password(password: str) -> str:
    return password_hasher.hash(password)


def verify_password(password: str, hashed_password: str) -> bool:
    return password_hasher.verify(password, hashed_password)

def generate_csrf_token(request: Request) -> str:
    token = secrets.token_urlsafe(32)
    request.session["csrf_token"] = token
    return token

def validate_csrf_token(
    request: Request,
    submitted_token: str | None
) -> None:

    session_token = request.session.get("csrf_token")

    if not session_token or not submitted_token:
        raise HTTPException(
            status_code=403,
            detail="Invalid CSRF token"
        )

    if not submitted_token.isascii() or not secrets.compare_digest(
        session_token, submitted_token
    ):
        raise HTTPException(
            status_code=403,
            detail="Invalid CSRF token"
        )