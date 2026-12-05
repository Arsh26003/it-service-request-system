from tests.conftest import login_client


def test_valid_login_succeeds(test_environment):
    client = test_environment["client"]
    seed = test_environment["seed"]

    csrf_token = login_client(
        client,
        seed["requester_one"].email,
        "RequesterPassword1!",
    )

    me_response = client.get("/me")
    assert me_response.status_code == 200
    assert me_response.json()["name"] == "Test Requester One"
    assert me_response.json()["role"] == "Requester"
    assert csrf_token


def test_invalid_credentials_return_401(test_environment):
    client = test_environment["client"]

    csrf_response = client.get("/csrf-token")
    csrf_token = csrf_response.json()["csrf_token"]
    response = client.post(
        "/login",
        data={
            "email": "requester1@test.local",
            "password": "WrongPassword!",
            "csrf_token": csrf_token,
        },
    )

    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid email or password"


def test_unauthenticated_request_access_returns_401(test_environment):
    client = test_environment["client"]
    seed = test_environment["seed"]

    response = client.get(f"/api/requests/{seed['new_request'].id}")

    assert response.status_code == 401
