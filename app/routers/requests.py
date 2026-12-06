from fastapi import APIRouter, Depends, Request, Header, Query, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import (
    get_current_user,
    require_requester,
    require_agent
)
from app.models import User
from app.enums import State, Priority
from app.schemas import (
    ServiceRequestCreate,
    ServiceRequestResponse,
    ServiceRequestStateUpdate,
    RequestHistoryResponse,
    RequestSuggestionInput,
    RequestSuggestionResponse,
)
from app.services.requests import (
    create_service_request,
    list_service_requests,
    get_service_request,
    update_request_state,
    get_request_history,
    assign_request_to_self
)
from app.security import validate_csrf_token
from app.services.request_assistant import (
    RequestAssistantUnavailable,
    make_suggestions,
)

router = APIRouter(
    prefix="/api/requests",
    tags=["Service Requests"]
)


@router.post(
    "/suggest",
    response_model=RequestSuggestionResponse
)
def suggest_request(
    request: Request,
    data: RequestSuggestionInput,
    _current_user: User = Depends(require_requester),
    csrf_token: str | None = Header(None, alias="X-CSRF-Token")
):
    validate_csrf_token(request, csrf_token)
    try:
        return make_suggestions(data.title, data.description)
    except RequestAssistantUnavailable as exc:
        raise HTTPException(
            status_code=503,
            detail="Smart suggestions are temporarily unavailable. You can still create your request manually.",
        ) from exc


@router.post(
    "",
    response_model=ServiceRequestResponse,
    status_code=201
)
def create_request(
    request: Request,
    data: ServiceRequestCreate,
    current_user: User = Depends(require_requester),
    db: Session = Depends(get_db),
    csrf_token: str | None = Header(
        None, alias="X-CSRF-Token"
    )
):
    validate_csrf_token(request, csrf_token)

    return create_service_request(
        db,
        data,
        current_user
    )

@router.get("", response_model=list[ServiceRequestResponse])
def list_requests(
    state: State | None = None,
    priority: Priority | None = None,
    search: str | None = Query(default=None, max_length=200),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return list_service_requests(
        db=db,
        current_user=current_user,
        state=state,
        priority=priority,
        search=search
    )

@router.get(
    "/{request_id}",
    response_model=ServiceRequestResponse
)
def view_request(
    request_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return get_service_request(
        db, request_id, current_user
    )

@router.patch(
    "/{request_id}/state",
    response_model=ServiceRequestResponse
)
def change_request_state(
    request_id: int,
    request: Request,
    data: ServiceRequestStateUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    csrf_token: str | None = Header(
        None,
        alias="X-CSRF-Token"
    )
):
    validate_csrf_token(request, csrf_token)

    return update_request_state(
        db,
        request_id,
        data,
        current_user
    )

@router.get(
    "/{request_id}/history",
    response_model=list[RequestHistoryResponse]
)
def view_request_history(
    request_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return get_request_history(
        db,
        request_id,
        current_user
    )

@router.patch(
    "/{request_id}/assign",
    response_model=ServiceRequestResponse
)
def assign_request(
    request_id: int,
    request: Request,
    current_user: User = Depends(require_agent),
    db: Session = Depends(get_db),
    csrf_token: str | None = Header(
        None,
        alias="X-CSRF-Token"
    )
):
    validate_csrf_token(request, csrf_token)

    return assign_request_to_self(
        db,
        request_id,
        current_user
    )