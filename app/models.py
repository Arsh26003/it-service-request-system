from datetime import datetime, timezone

from sqlalchemy import String, Text, ForeignKey, DateTime, Enum as SAEnum
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base
from app.enums import Role, Category, Priority, State


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    email: Mapped[str] = mapped_column(String(254), unique=True, nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[Role] = mapped_column(
    SAEnum(
        Role,
        native_enum=False,
        create_constraint=True,
        validate_strings=True
    ),
    nullable=False
)

class ServiceRequest(Base):
    __tablename__ = "service_requests"

    id: Mapped[int] = mapped_column(primary_key=True)

    request_number: Mapped[str] = mapped_column(
        String(30), unique=True, nullable=False
    )

    title: Mapped[str] = mapped_column(
        String(200), nullable=False
    )

    description: Mapped[str] = mapped_column(
        Text, nullable=False
    )

    category: Mapped[Category] = mapped_column(
        SAEnum(
            Category,
            native_enum=False,
            create_constraint=True,
            validate_strings=True
        ),
        nullable=False
    )

    priority: Mapped[Priority] = mapped_column(
        SAEnum(
            Priority,
            native_enum=False,
            create_constraint=True,
            validate_strings=True
        ),
        nullable=False
    )

    state: Mapped[State] = mapped_column(
        SAEnum(
            State,
            native_enum=False,
            create_constraint=True,
            validate_strings=True
        ),
        default=State.NEW,
        nullable=False
    )

    requester_id: Mapped[int] = mapped_column(
        ForeignKey("users.id"),
        nullable=False
    )

    assigned_agent_id: Mapped[int | None] = mapped_column(
        ForeignKey("users.id"),
        nullable=True
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False
    )

    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        onupdate=lambda: datetime.now(timezone.utc),
        nullable=False
    )
    requester: Mapped[User] = relationship(
    foreign_keys=[requester_id]
   )
    assigned_agent: Mapped[User | None] = relationship(
    foreign_keys=[assigned_agent_id]
)





class RequestHistory(Base):
    __tablename__ = "request_history"

    id: Mapped[int] = mapped_column(primary_key=True)

    request_id: Mapped[int] = mapped_column(
        ForeignKey("service_requests.id"),
        nullable=False
    )

    changed_by_id: Mapped[int] = mapped_column(
        ForeignKey("users.id"),
        nullable=False
    )

    previous_state: Mapped[State] = mapped_column(
        SAEnum(
            State,
            native_enum=False,
            create_constraint=True,
            validate_strings=True,
            name="previous_state_enum"
        ),
        nullable=False
    )

    new_state: Mapped[State] = mapped_column(
        SAEnum(
            State,
            native_enum=False,
            create_constraint=True,
            validate_strings=True,
            name="new_state_enum"
        ),
        nullable=False
    )

    note: Mapped[str | None] = mapped_column(
        Text,
        nullable=True
    )

    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=lambda: datetime.now(timezone.utc),
        nullable=False
    )
    changed_by: Mapped[User] = relationship(
    foreign_keys=[changed_by_id]
    )