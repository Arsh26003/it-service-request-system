from uuid import uuid4

from fastapi import HTTPException
from sqlalchemy import select, or_
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session, joinedload

from app.models import ServiceRequest, User, RequestHistory
from app.schemas import (
    ServiceRequestCreate,
    ServiceRequestStateUpdate
)
from app.enums import State, Role, Priority
from app.services.lifecycle import validate_transition
from app.services.permissions import ensure_request_access

def generate_request_number() -> str:
    return f"REQ-{uuid4().hex[:12].upper()}"

def create_service_request(
    db: Session,
    data: ServiceRequestCreate,
    current_user: User
) -> ServiceRequest:

    service_request = ServiceRequest(
        request_number=generate_request_number(),
        title=data.title,
        description=data.description,
        category=data.category,
        priority=data.priority,
        state=State.NEW,
        requester_id=current_user.id,
        assigned_agent_id=None
    )

    try:
        db.add(service_request)
        db.commit()
    except SQLAlchemyError:
        db.rollback()
        raise

    db.refresh(service_request)

    return service_request

def list_service_requests(
    db: Session,
    current_user: User,
    state: State | None = None,
    priority: Priority | None = None,
    search: str | None = None
) -> list[ServiceRequest]:

    query = select(ServiceRequest).options(
    joinedload(ServiceRequest.requester),
    joinedload(ServiceRequest.assigned_agent)
)

    # Record-level authorization
    if current_user.role == Role.REQUESTER:
        query = query.where(
            ServiceRequest.requester_id == current_user.id
        )

        if state is not None:
            raise HTTPException(
                status_code=403,
                detail="State filtering requires agent access"
            )

    elif current_user.role == Role.AGENT:
        if state is not None:
            query = query.where(
                ServiceRequest.state == state
            )

    else:
        raise HTTPException(
            status_code=403,
            detail="Access denied"
        )

    # Priority filtering
    if priority is not None:
        query = query.where(
            ServiceRequest.priority == priority
        )

    # Search by title or request number
    if search and search.strip():
        search_term = search.strip()

        query = query.where(
            or_(
                ServiceRequest.title.icontains(
                    search_term, autoescape=True
                ),
                ServiceRequest.request_number.icontains(
                    search_term, autoescape=True
                )
            )
        )

    query = query.order_by(
        ServiceRequest.created_at.desc()
    )

    return list(db.scalars(query).all())

def get_service_request(
    db: Session,
    request_id: int,
    current_user: User
) -> ServiceRequest:

    service_request = db.get(
    ServiceRequest,
    request_id,
    options=[
        joinedload(ServiceRequest.requester),
        joinedload(ServiceRequest.assigned_agent)
    ]
)

    if not service_request:
        raise HTTPException(
            status_code=404,
            detail="Service request not found"
        )

    ensure_request_access(
        current_user, service_request
    )

    return service_request

def update_request_state(
    db: Session,
    request_id: int,
    data: ServiceRequestStateUpdate,
    current_user: User
) -> ServiceRequest:

    service_request = get_service_request(
        db, request_id, current_user
    )

    previous_state = service_request.state

    validate_transition(
        service_request,
        data.state,
        current_user,
        data.note
    )

    # Automatically assign the agent when work begins
    if (
        previous_state == State.NEW
        and data.state == State.IN_PROGRESS
        and service_request.assigned_agent_id is None
    ):
        service_request.assigned_agent_id = current_user.id

    # Update the request state
    service_request.state = data.state

    # Record the state change
    history = RequestHistory(
        request_id=service_request.id,
        changed_by_id=current_user.id,
        previous_state=previous_state,
        new_state=data.state,
        note=data.note
    )

    try:
        db.add(history)
        db.commit()

    except SQLAlchemyError:
        db.rollback()
        raise

    db.refresh(service_request)

    return service_request

def get_request_history(
    db: Session,
    request_id: int,
    current_user: User
) -> list[RequestHistory]:

    # Verify that the user can access this request
    get_service_request(
        db, request_id, current_user
    )

    query = (
        select(RequestHistory)
        .options(joinedload(RequestHistory.changed_by))
        .where(RequestHistory.request_id == request_id)
        .order_by(
            RequestHistory.created_at.asc(),
            RequestHistory.id.asc()
        )
    )

    return list(db.scalars(query).all())

def assign_request_to_self(
    db: Session,
    request_id: int,
    current_user: User
) -> ServiceRequest:

    if current_user.role != Role.AGENT:
        raise HTTPException(
            status_code=403,
            detail="Agent access required"
        )

    service_request = get_service_request(
        db, request_id, current_user
    )

    if service_request.state == State.CLOSED:
        raise HTTPException(
            status_code=400,
            detail="Closed requests cannot be modified"
        )

    if service_request.assigned_agent_id == current_user.id:
        return service_request

    if service_request.assigned_agent_id is not None:
        raise HTTPException(
            status_code=409,
            detail="Request is already assigned to another agent"
        )

    service_request.assigned_agent_id = current_user.id

    try:
        db.commit()

    except SQLAlchemyError:
        db.rollback()
        raise

    db.refresh(service_request)

    return service_request