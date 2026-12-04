from uuid import uuid4
from sqlalchemy.orm import Session
from sqlalchemy.exc import SQLAlchemyError
from app.models import ServiceRequest, User
from app.schemas import ServiceRequestCreate
from app.enums import State
from sqlalchemy import select
from fastapi import HTTPException

from app.enums import Role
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
    state: State | None = None
) -> list[ServiceRequest]:

    query = select(ServiceRequest)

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
        ServiceRequest, request_id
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