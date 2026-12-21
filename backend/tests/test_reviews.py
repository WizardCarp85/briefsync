import uuid

from fastapi.testclient import TestClient

from app.dependencies.auth import get_current_user
from app.main import app
from app.models import User, UserRole


def _fake_user(role: UserRole) -> User:
    return User(
        id=uuid.uuid4(),
        organisation_id=uuid.uuid4(),
        full_name=f"Test {role.value.title()}",
        email=f"test-{role.value}@alpha.test",
        password_hash="not-used",
        role=role.value,
        department="Design" if role != UserRole.MARKETING else "Marketing",
        is_active=True,
    )


def test_only_reviewer_can_review_changes() -> None:
    client = TestClient(app)
    change_id = uuid.uuid4()

    for role in (UserRole.DESIGNER, UserRole.MARKETING):
        app.dependency_overrides[get_current_user] = lambda r=role: _fake_user(r)
        response = client.post(
            f"/api/v1/changes/{change_id}/review",
            json={"decision": "approved", "comment": "Attempted override"},
        )
        assert response.status_code == 403

    app.dependency_overrides.clear()


def test_marketing_cannot_access_pending_changes() -> None:
    client = TestClient(app)
    app.dependency_overrides[get_current_user] = lambda: _fake_user(UserRole.MARKETING)

    response = client.get("/api/v1/changes/pending")
    assert response.status_code == 403

    app.dependency_overrides.clear()


def test_review_rejects_invalid_decision_value() -> None:
    client = TestClient(app)
    app.dependency_overrides[get_current_user] = lambda: _fake_user(UserRole.REVIEWER)

    response = client.post(
        f"/api/v1/changes/{uuid.uuid4()}/review",
        json={"decision": "maybe", "comment": "Unsure"},
    )
    assert response.status_code == 422

    app.dependency_overrides.clear()
