import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker

from app.database import Base, get_db
from app.enums import Category, Priority, Role, State
from app.main import app
from app.models import ServiceRequest, User
from app.security import hash_password


@pytest.fixture
def test_environment(tmp_path):
    database_path = tmp_path / "test_service_requests.db"
    engine = create_engine(
        f"sqlite+pysqlite:///{database_path}",
        connect_args={"check_same_thread": False},
    )

    @event.listens_for(engine, "connect")
    def enable_foreign_keys(dbapi_connection, connection_record):
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

    Base.metadata.create_all(bind=engine)
    testing_session = sessionmaker(bind=engine, expire_on_commit=False)

    with testing_session() as db:
        requester_one = User(
            name="Test Requester One",
            email="requester1@test.local",
            password_hash=hash_password("RequesterPassword1!"),
            role=Role.REQUESTER,
        )
        requester_two = User(
            name="Test Requester Two",
            email="requester2@test.local",
            password_hash=hash_password("RequesterPassword2!"),
            role=Role.REQUESTER,
        )
        agent = User(
            name="Test Agent",
            email="agent@test.local",
            password_hash=hash_password("AgentPassword1!"),
            role=Role.AGENT,
        )
        db.add_all([requester_one, requester_two, agent])
        db.flush()

        new_request = ServiceRequest(
            request_number="REQ-TEST-NEW",
            title="Laptop will not start",
            description="The laptop shows no sign of power.",
            category=Category.HARDWARE,
            priority=Priority.HIGH,
            state=State.NEW,
            requester_id=requester_one.id,
            assigned_agent_id=None,
        )
        in_progress_request = ServiceRequest(
            request_number="REQ-TEST-PROGRESS",
            title="Email account issue",
            description="The account is missing several messages.",
            category=Category.ACCOUNT_ACCESS,
            priority=Priority.MEDIUM,
            state=State.IN_PROGRESS,
            requester_id=requester_one.id,
            assigned_agent_id=None,
        )
        db.add_all([new_request, in_progress_request])
        db.commit()

        seed = {
            "requester_one": requester_one,
            "requester_two": requester_two,
            "agent": agent,
            "new_request": new_request,
            "in_progress_request": in_progress_request,
        }

    def override_get_db():
        db = testing_session()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db

    with TestClient(app) as client:
        yield {
            "client": client,
            "session": testing_session,
            "seed": seed,
        }

    app.dependency_overrides.clear()
    Base.metadata.drop_all(bind=engine)
    engine.dispose()


def login_client(client, email, password):
    csrf_response = client.get("/csrf-token")
    assert csrf_response.status_code == 200
    initial_csrf = csrf_response.json()["csrf_token"]

    login_response = client.post(
        "/login",
        data={
            "email": email,
            "password": password,
            "csrf_token": initial_csrf,
        },
    )
    assert login_response.status_code == 200

    csrf_response = client.get("/csrf-token")
    assert csrf_response.status_code == 200
    return csrf_response.json()["csrf_token"]
