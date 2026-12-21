from fastapi.testclient import TestClient

from app.main import app


def test_dashboard_requires_authentication() -> None:
    client = TestClient(app)
    response = client.get("/api/v1/dashboard")
    assert response.status_code == 401
