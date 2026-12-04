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