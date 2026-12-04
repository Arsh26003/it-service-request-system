from fastapi import HTTPException

from app.models import User, ServiceRequest
from app.enums import Role


def ensure_request_access(
    current_user: User,
    service_request: ServiceRequest
) -> None:

    if current_user.role == Role.AGENT:
        return

    if (
        current_user.role == Role.REQUESTER
        and current_user.id == service_request.requester_id
    ):
        return

    raise HTTPException(
        status_code=403,
        detail="Access denied"
    )