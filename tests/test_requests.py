from tests.conftest import login_client
from app.enums import State
from app.models import ServiceRequest


def test_agent_starts_new_request_and_assigns_self(test_environment):
    client = test_environment["client"]
    seed = test_environment["seed"]
    csrf_token = login_client(
        client,
        seed["agent"].email,
        "AgentPassword1!",
    )

    response = client.patch(
        f"/api/requests/{seed['new_request'].id}/state",
        headers={"X-CSRF-Token": csrf_token},
        json={"state": "In Progress"},
    )

    assert response.status_code == 200
    assert response.json()["state"] == "In Progress"
    assert response.json()["assigned_agent_id"] == seed["agent"].id


def test_agent_cannot_transition_new_request_directly_to_resolved(test_environment):
    client = test_environment["client"]
    seed = test_environment["seed"]
    csrf_token = login_client(
        client,
        seed["agent"].email,
        "AgentPassword1!",
    )

    response = client.patch(
        f"/api/requests/{seed['new_request'].id}/state",
        headers={"X-CSRF-Token": csrf_token},
        json={"state": "Resolved", "note": "Not applicable"},
    )

    assert response.status_code == 400
    with test_environment["session"]() as db:
        stored_request = db.get(ServiceRequest, seed["new_request"].id)
        assert stored_request.state == State.NEW


def test_requester_cannot_view_another_requesters_request(test_environment):
    client = test_environment["client"]
    seed = test_environment["seed"]
    login_client(
        client,
        seed["requester_two"].email,
        "RequesterPassword2!",
    )

    response = client.get(f"/api/requests/{seed['new_request'].id}")

    assert response.status_code == 403


def test_valid_request_creation_returns_201(test_environment):
    client = test_environment["client"]
    seed = test_environment["seed"]
    csrf_token = login_client(
        client,
        seed["requester_one"].email,
        "RequesterPassword1!",
    )

    response = client.post(
        "/api/requests",
        headers={"X-CSRF-Token": csrf_token},
        json={
            "title": "Monitor flickering",
            "description": "The external monitor flickers intermittently.",
            "category": "Hardware",
            "priority": "Medium",
        },
    )

    assert response.status_code == 201
    assert response.json()["request_number"].startswith("REQ-")
    assert response.json()["state"] == "New"


def test_invalid_request_creation_returns_422(test_environment):
    client = test_environment["client"]
    seed = test_environment["seed"]
    csrf_token = login_client(
        client,
        seed["requester_one"].email,
        "RequesterPassword1!",
    )

    response = client.post(
        "/api/requests",
        headers={"X-CSRF-Token": csrf_token},
        json={
            "title": "   ",
            "description": "Valid description",
            "category": "Software",
            "priority": "Low",
        },
    )

    assert response.status_code == 422


def test_resolution_without_notes_returns_400(test_environment):
    client = test_environment["client"]
    seed = test_environment["seed"]
    csrf_token = login_client(
        client,
        seed["agent"].email,
        "AgentPassword1!",
    )

    response = client.patch(
        f"/api/requests/{seed['in_progress_request'].id}/state",
        headers={"X-CSRF-Token": csrf_token},
        json={"state": "Resolved"},
    )

    assert response.status_code == 400
    assert response.json()["detail"] == "Resolution notes are required"


def test_putting_request_on_hold_without_reason_returns_400(test_environment):
    client = test_environment["client"]
    seed = test_environment["seed"]
    csrf_token = login_client(
        client,
        seed["agent"].email,
        "AgentPassword1!",
    )

    response = client.patch(
        f"/api/requests/{seed['in_progress_request'].id}/state",
        headers={"X-CSRF-Token": csrf_token},
        json={"state": "On Hold", "note": "   "},
    )

    assert response.status_code == 400
    assert response.json()["detail"] == "A hold reason is required"


def test_mutation_without_valid_csrf_token_returns_403(test_environment):
    client = test_environment["client"]
    seed = test_environment["seed"]
    login_client(
        client,
        seed["agent"].email,
        "AgentPassword1!",
    )

    response = client.patch(
        f"/api/requests/{seed['new_request'].id}/state",
        headers={"X-CSRF-Token": "invalid-token"},
        json={"state": "In Progress"},
    )

    assert response.status_code == 403
    assert response.json()["detail"] == "Invalid CSRF token"


def test_successful_transition_creates_complete_history_record(test_environment):
    client = test_environment["client"]
    seed = test_environment["seed"]
    csrf_token = login_client(
        client,
        seed["agent"].email,
        "AgentPassword1!",
    )

    response = client.patch(
        f"/api/requests/{seed['in_progress_request'].id}/state",
        headers={"X-CSRF-Token": csrf_token},
        json={"state": "Resolved", "note": "Account access restored"},
    )

    assert response.status_code == 200

    history_response = client.get(
        f"/api/requests/{seed['in_progress_request'].id}/history"
    )
    assert history_response.status_code == 200
    history = history_response.json()
    assert len(history) == 1
    assert history[0]["changed_by_id"] == seed["agent"].id
    assert history[0]["changed_by"]["name"] == "Test Agent"
    assert history[0]["previous_state"] == "In Progress"
    assert history[0]["new_state"] == "Resolved"
    assert history[0]["note"] == "Account access restored"
    assert history[0]["created_at"]
