from fastapi import APIRouter, Request
from fastapi.responses import RedirectResponse
from fastapi.templating import Jinja2Templates


router = APIRouter()
templates = Jinja2Templates(directory="app/templates")


def login_redirect() -> RedirectResponse:
    return RedirectResponse(url="/login", status_code=302)


@router.get("/", include_in_schema=False)
def root(request: Request):
    return login_redirect()


@router.get("/login", include_in_schema=False)
def login_page(request: Request):
    return templates.TemplateResponse(
        request,
        "login.html",
        {"active_page": "login"},
    )


@router.get("/dashboard", include_in_schema=False)
def dashboard_page(request: Request):
    return templates.TemplateResponse(
        request,
        "dashboard.html",
        {"active_page": "dashboard"},
    )


@router.get("/requests/new", include_in_schema=False)
def create_request_page(request: Request):
    return templates.TemplateResponse(
        request,
        "create_request.html",
        {"active_page": "dashboard"},
    )


@router.get("/requests/{request_id}", include_in_schema=False)
def request_detail_page(request: Request, request_id: int):
    return templates.TemplateResponse(
        request,
        "request_detail.html",
        {
            "active_page": "dashboard",
            "request_id": request_id,
        },
    )
