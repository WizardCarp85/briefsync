from datetime import timedelta
import uuid

from fastapi import Depends, FastAPI
from fastapi.testclient import TestClient

from app.core.config import get_settings
from app.core.security import create_access_token, hash_password
from app.dependencies.auth import get_current_user, require_roles
from app.main import app
from app.models import User, UserRole

client = TestClient(app)


def test_me_requires_authentication() -> None:
    response = client.get("/api/v1/auth/me")
    assert response.status_code == 401


def test_me_rejects_invalid_token() -> None:
    response = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": "Bearer not-a-valid-jwt"},
    )
    assert response.status_code == 401


def test_me_rejects_expired_token() -> None:
    settings = get_settings()
    if not settings.JWT_SECRET_KEY:
        return
    expired = create_access_token(
        subject=str(uuid.uuid4()),
        expires_delta=timedelta(seconds=-10),
    )
    response = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {expired}"},
    )
    assert response.status_code == 401
    assert "expired" in response.json()["detail"].lower()


def test_require_roles_enforces_forbidden() -> None:
    test_app = FastAPI()

    fake_designer = User(
        id=uuid.uuid4(),
        organisation_id=uuid.uuid4(),
        full_name="Test Designer",
        email="test-designer@alpha.test",
        password_hash=hash_password("test-password"),
        role=UserRole.DESIGNER.value,
        department="Design",
        is_active=True,
    )

    test_app.dependency_overrides[get_current_user] = lambda: fake_designer

    @test_app.get("/reviewer-only")
    def reviewer_only(
        user: User = Depends(require_roles(UserRole.REVIEWER)),
    ) -> dict[str, str]:
        return {"role": user.role}

    @test_app.get("/designer-only")
    def designer_only(
        user: User = Depends(require_roles(UserRole.DESIGNER)),
    ) -> dict[str, str]:
        return {"role": user.role}

    test_client = TestClient(test_app)
    assert test_client.get("/reviewer-only").status_code == 403
    assert test_client.get("/designer-only").status_code == 200
