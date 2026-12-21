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


def test_upload_rejects_non_designer_roles() -> None:
    project_id = uuid.uuid4()
    client = TestClient(app)

    for role in (UserRole.REVIEWER, UserRole.MARKETING):
        app.dependency_overrides[get_current_user] = lambda r=role: _fake_user(r)
        response = client.post(
            f"/api/v1/projects/{project_id}/documents",
            files={"file": ("brief.txt", b"Sample brief text.", "text/plain")},
        )
        assert response.status_code == 403

    app.dependency_overrides.clear()


def test_documents_endpoint_rejects_marketing() -> None:
    project_id = uuid.uuid4()
    client = TestClient(app)

    app.dependency_overrides[get_current_user] = lambda: _fake_user(UserRole.MARKETING)
    assert client.get(f"/api/v1/projects/{project_id}/documents").status_code == 403
    assert client.get(f"/api/v1/documents/{uuid.uuid4()}").status_code == 403
    app.dependency_overrides.clear()


def test_upload_rejects_invalid_files() -> None:
    project_id = uuid.uuid4()
    client = TestClient(app)
    app.dependency_overrides[get_current_user] = lambda: _fake_user(UserRole.DESIGNER)

    # Unsupported extension
    res_ext = client.post(
        f"/api/v1/projects/{project_id}/documents",
        files={"file": ("brief.pdf", b"%PDF-1.4", "application/pdf")},
    )
    assert res_ext.status_code == 400

    # Empty file
    res_empty = client.post(
        f"/api/v1/projects/{project_id}/documents",
        files={"file": ("empty.txt", b"", "text/plain")},
    )
    assert res_empty.status_code == 400

    # Invalid UTF-8 encoding
    res_enc = client.post(
        f"/api/v1/projects/{project_id}/documents",
        files={"file": ("bad.txt", b"\xff\xfe\x00\x00", "text/plain")},
    )
    assert res_enc.status_code == 400

    # Oversized file (> 1 MB)
    res_size = client.post(
        f"/api/v1/projects/{project_id}/documents",
        files={"file": ("large.txt", b"a" * (1024 * 1024 + 1), "text/plain")},
    )
    assert res_size.status_code == 413

    app.dependency_overrides.clear()
