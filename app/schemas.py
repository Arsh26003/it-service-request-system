from pydantic import BaseModel, Field, ConfigDict
from app.enums import Category, Priority
from datetime import datetime
from app.enums import State

class ServiceRequestCreate(BaseModel):
    model_config = ConfigDict(
        extra="forbid",
        str_strip_whitespace=True
    )

    title: str = Field(min_length=1, max_length=200)
    description: str = Field(min_length=1, max_length=5000)
    category: Category
    priority: Priority


class RequestSuggestionInput(BaseModel):
    model_config = ConfigDict(
        extra="forbid",
        str_strip_whitespace=True
    )

    title: str = Field(min_length=1, max_length=200)
    description: str = Field(min_length=1, max_length=5000)


class RequestSuggestionResponse(BaseModel):
    suggested_category: Category | None
    category_similarity: float | None = Field(default=None, ge=0, le=1)
    category_explanation: str
    suggested_priority: Priority | None
    priority_explanation: str


class UserSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str

class ServiceRequestResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    request_number: str
    title: str
    description: str
    category: Category
    priority: Priority
    state: State
    requester_id: int
    assigned_agent_id: int | None
    created_at: datetime
    updated_at: datetime
    requester: UserSummary
    assigned_agent: UserSummary | None

class ServiceRequestStateUpdate(BaseModel):
    model_config = ConfigDict(
        extra="forbid",
        str_strip_whitespace=True
    )

    state: State

    note: str | None = Field(
        default=None,
        max_length=2000
    )

class RequestHistoryResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    request_id: int
    changed_by_id: int
    previous_state: State
    new_state: State
    note: str | None
    created_at: datetime
    changed_by: UserSummary