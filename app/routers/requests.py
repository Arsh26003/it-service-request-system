from fastapi import APIRouter, Depends, Request, Header
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import require_requester
from app.models import User
from app.schemas import ServiceRequestCreate, ServiceRequestResponse
from app.services.requests import create_service_request
from app.security import validate_csrf_token
from app.dependencies import get_current_user
from app.enums import State
from app.services.requests import (
    list_service_requests,
    get_service_request
)
from app.schemas import ServiceRequestStateUpdate
from app.services.requests import update_request_state
from app.schemas import RequestHistoryResponse
from app.services.requests import get_request_history
from app.dependencies import require_agent
from app.services.requests import assign_request_to_self

router = APIRouter(
    prefix="/api/requests",
    tags=["Service Requests"]
)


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

@router.get(
    "",
    response_model=list[ServiceRequestResponse]
)
def list_requests(
    state: State | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return list_service_requests(
        db, current_user, state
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