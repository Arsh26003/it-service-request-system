from fastapi import FastAPI
from starlette.middleware.sessions import SessionMiddleware
from app.config import settings
from app.routers import auth

app = FastAPI()
app.add_middleware(
    SessionMiddleware,
    secret_key=settings.secret_key,
    session_cookie="session",
    max_age=3600,
    same_site="lax",
    https_only=False
)
app.include_router(auth.router)

@app.get("/")
def home():
    return {"message": "IT Service Request System is running"}

@app.get("/health")
def health_check():
    return {"status":"healthy"}