from pathlib import Path

import pytest
from sqlalchemy import func, select

from app.enums import Category, Priority
from app.models import ServiceRequest
from app.services.request_assistant import (
    RequestAssistantUnavailable,
    make_suggestions,
    recommend_priority,
)
from tests.conftest import login_client


@pytest.mark.parametrize(
    ("title", "description", "expected_category"),
    [
        (
            "Laptop battery will not charge",
            "My computer only works when connected to the power adapter.",
            Category.HARDWARE,
        ),
        (
            "Spreadsheet keeps closing",
            "The application exits whenever I open a large workbook.",
            Category.SOFTWARE,
        ),
        (
            "Sign-in code is rejected",
            "The multi-factor verification code does not let me log in to campus email.",
            Category.ACCOUNT_ACCESS,
        ),
        (
            "Campus wireless drops",
            "The Wi-Fi connection on my tablet disconnects repeatedly in the library.",
            Category.NETWORK,
        ),
        (
            "Question about campus IT support",
            "Where can I get general guidance about requesting technology support for an event?",
            Category.OTHER,
        ),
    ],
)
def test_clear_requests_receive_expected_category(
    title,
    description,
    expected_category,
):
    suggestions = make_suggestions(title, description)

    assert suggestions["suggested_category"] == expected_category
    assert suggestions["category_similarity"] is not None
    assert "reference examples" in suggestions["category_explanation"]


def test_unrelated_and_ambiguous_requests_abstain_from_category():
    unrelated = make_suggestions(
        "A recipe question",
        "How much cardamom should I add to coconut milk and rice?",
    )
    ambiguous = make_suggestions(
        "Several computer problems",
        "I have an issue involving my computer, account, application, and connection.",
    )

    assert unrelated["suggested_category"] is None
    assert unrelated["category_similarity"] is None
    assert ambiguous["suggested_category"] is None


def test_frontend_uses_inline_suggestions_without_scores_or_apply_step():
    template = Path("app/templates/create_request.html").read_text(encoding="utf-8")
    script = Path("app/static/js/create_request.js").read_text(encoding="utf-8")

    assert "category_similarity" not in template
    assert "category_similarity" not in script
    assert "Get smart suggestions" not in template
    assert "Apply suggestions" not in template
    assert "Smart Request Assistant" in template
    assert "Smart suggestion" in template
    assert "Enable automatic suggestions" in template
    assert "checked aria-describedby=\"assistant-disclosure\"" in template
    assert "No reliable suggestions are available" in template
    assert "1 second" not in template
    assert "30 description characters" not in template
    assert "assistant-suggested" in script


@pytest.mark.parametrize(
    ("description", "expected_priority"),
    [
        (
            "Several students cannot access the course materials.",
            Priority.HIGH,
        ),
        (
            "I cannot submit my assignment because the course site is unavailable.",
            Priority.HIGH,
        ),
        (
            "The issue is disrupting my studies.",
            Priority.MEDIUM,
        ),
        (
            "This is a minor inconvenience while I set up the application.",
            Priority.LOW,
        ),
        (
            "This is urgent and needs attention ASAP.",
            None,
        ),
        (
            "I cannot submit the assignment, but it is not affecting my studies.",
            None,
        ),
        (
            "A minor inconvenience is preventing me from studying.",
            None,
        ),
    ],
)
def test_priority_guidance_uses_impact_and_abstains_when_unclear(
    description,
    expected_priority,
):
    priority, explanation = recommend_priority("", description)

    assert priority == expected_priority
    assert explanation
    if expected_priority is None:
        assert "impact" in explanation or "conflicting" in explanation


@pytest.mark.parametrize(
    "description",
    [
        "The issue is affecting my ability to study.",
        "I am unable to complete my work normally because the application keeps closing.",
        "Repeated outages are interrupting my daily work.",
        "The portal is making it difficult to access course materials.",
        "The unstable connection is disrupting my ability to attend online classes.",
    ],
)
def test_natural_individual_impact_phrases_suggest_medium_priority(description):
    priority, explanation = recommend_priority("", description)

    assert priority == Priority.MEDIUM
    assert "individual" in explanation


def test_reported_wifi_example_recommends_network_and_medium_priority():
    suggestions = make_suggestions(
        "Unable to connect to campus Wi-Fi",
        "My laptop keeps disconnecting from the campus wireless network, preventing me from accessing my coursework.",
    )

    assert suggestions["suggested_category"] == Category.NETWORK
    assert suggestions["suggested_priority"] == Priority.MEDIUM


def test_suggestion_input_validation_rejects_empty_and_overlong_fields(test_environment):
    client = test_environment["client"]
    seed = test_environment["seed"]
    csrf_token = login_client(
        client,
        seed["requester_one"].email,
        "RequesterPassword1!",
    )
    headers = {"X-CSRF-Token": csrf_token}

    empty_response = client.post(
        "/api/requests/suggest",
        headers=headers,
        json={"title": "   ", "description": "A valid description"},
    )
    long_response = client.post(
        "/api/requests/suggest",
        headers=headers,
        json={"title": "A" * 201, "description": "A valid description"},
    )

    assert empty_response.status_code == 422
    assert long_response.status_code == 422


def test_suggestion_endpoint_requires_authentication(test_environment):
    response = test_environment["client"].post(
        "/api/requests/suggest",
        json={"title": "Cannot connect to Wi-Fi", "description": "Campus wireless disconnects."},
    )

    assert response.status_code == 401


def test_suggestion_endpoint_rejects_agents(test_environment):
    client = test_environment["client"]
    seed = test_environment["seed"]
    csrf_token = login_client(
        client,
        seed["agent"].email,
        "AgentPassword1!",
    )

    response = client.post(
        "/api/requests/suggest",
        headers={"X-CSRF-Token": csrf_token},
        json={"title": "Cannot connect to Wi-Fi", "description": "Campus wireless disconnects."},
    )

    assert response.status_code == 403


@pytest.mark.parametrize("csrf_token", [None, "invalid-token"])
def test_suggestion_endpoint_requires_valid_csrf(test_environment, csrf_token):
    client = test_environment["client"]
    seed = test_environment["seed"]
    login_client(
        client,
        seed["requester_one"].email,
        "RequesterPassword1!",
    )
    headers = {} if csrf_token is None else {"X-CSRF-Token": csrf_token}

    response = client.post(
        "/api/requests/suggest",
        headers=headers,
        json={"title": "Cannot connect to Wi-Fi", "description": "Campus wireless disconnects."},
    )

    assert response.status_code == 403


def test_successful_suggestions_do_not_create_database_records(test_environment):
    client = test_environment["client"]
    seed = test_environment["seed"]
    csrf_token = login_client(
        client,
        seed["requester_one"].email,
        "RequesterPassword1!",
    )
    with test_environment["session"]() as db:
        request_count_before = db.scalar(select(func.count()).select_from(ServiceRequest))

    response = client.post(
        "/api/requests/suggest",
        headers={"X-CSRF-Token": csrf_token},
        json={
            "title": "Cannot access campus Wi-Fi",
            "description": "The wireless network disconnects and is disrupting my studies.",
        },
    )

    assert response.status_code == 200
    assert response.json()["suggested_category"] == Category.NETWORK.value
    assert response.json()["suggested_priority"] == Priority.MEDIUM.value
    assert response.json()["category_similarity"] is not None
    with test_environment["session"]() as db:
        request_count_after = db.scalar(select(func.count()).select_from(ServiceRequest))
    assert request_count_after == request_count_before


def test_assistant_failure_is_reported_without_affecting_application(
    test_environment,
    monkeypatch,
):
    import app.services.request_assistant as assistant

    def fail_recommendation():
        raise RequestAssistantUnavailable

    monkeypatch.setattr(assistant, "_load_category_model", fail_recommendation)
    client = test_environment["client"]
    seed = test_environment["seed"]
    csrf_token = login_client(
        client,
        seed["requester_one"].email,
        "RequesterPassword1!",
    )

    response = client.post(
        "/api/requests/suggest",
        headers={"X-CSRF-Token": csrf_token},
        json={"title": "Printer issue", "description": "I need general assistance."},
    )

    assert response.status_code == 503
    assert "manually" in response.json()["detail"]
    assert client.get("/health").status_code == 200
