from fastapi import HTTPException

from app.enums import State, Role
from app.models import ServiceRequest, User


ALLOWED_TRANSITIONS = {
    (State.NEW, State.IN_PROGRESS): {Role.AGENT},

    (State.IN_PROGRESS, State.ON_HOLD): {Role.AGENT},

    (State.ON_HOLD, State.IN_PROGRESS): {Role.AGENT},

    (State.IN_PROGRESS, State.RESOLVED): {Role.AGENT},

    (State.RESOLVED, State.CLOSED): {
        Role.REQUESTER,
        Role.AGENT
    },

    (State.RESOLVED, State.IN_PROGRESS): {
        Role.REQUESTER
    }
}


REQUIRED_NOTES = {
    (State.IN_PROGRESS, State.ON_HOLD):
        "A hold reason is required",

    (State.IN_PROGRESS, State.RESOLVED):
        "Resolution notes are required",

    (State.RESOLVED, State.IN_PROGRESS):
        "A reopen reason is required"
}


def validate_transition(
    service_request: ServiceRequest,
    new_state: State,
    current_user: User,
    note: str | None = None
) -> None:

    transition = (service_request.state, new_state)

    if transition not in ALLOWED_TRANSITIONS:
        raise HTTPException(
            status_code=400,
            detail=(
                f"Invalid state transition from "
                f"{service_request.state.value} "
                f"to {new_state.value}"
            )
        )

    if current_user.role not in ALLOWED_TRANSITIONS[transition]:
        raise HTTPException(
            status_code=403,
            detail="You are not authorized to perform this transition"
        )

    if current_user.role == Role.REQUESTER:
        if service_request.requester_id != current_user.id:
            raise HTTPException(
                status_code=403,
                detail="Access denied"
            )

    if transition in REQUIRED_NOTES:
        if not note or not note.strip():
            raise HTTPException(
                status_code=400,
                detail=REQUIRED_NOTES[transition]
            )