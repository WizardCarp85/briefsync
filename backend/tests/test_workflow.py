import uuid
from datetime import datetime, timezone
from unittest.mock import MagicMock

from fastapi.testclient import TestClient

from app.database import get_db
from app.dependencies.auth import get_current_user
from app.main import app
from app.models import (
    Change,
    ChangeStatus,
    Comparison,
    Notification,
    Project,
    ReviewDecision,
    User,
    UserRole,
)


def _now() -> datetime:
    return datetime.now(timezone.utc)


def _make_user(org_id: uuid.UUID, role: UserRole, name: str) -> User:
    return User(
        id=uuid.uuid4(),
        organisation_id=org_id,
        full_name=name,
        email=f"{name.lower().replace(' ', '.')}@test.local",
        password_hash="not-used",
        role=role.value,
        department="Design" if role != UserRole.MARKETING else "Marketing",
        is_active=True,
    )


def test_cross_organisation_project_access_is_denied() -> None:
    beta_org_id = uuid.uuid4()
    beta_reviewer = _make_user(beta_org_id, UserRole.REVIEWER, "Beta Reviewer")

    mock_db = MagicMock()
    # Scoped query filtered by Beta's organisation_id finds no Alpha project.
    mock_db.scalar.return_value = None

    app.dependency_overrides[get_current_user] = lambda: beta_reviewer
    app.dependency_overrides[get_db] = lambda: mock_db

    try:
        client = TestClient(app)
        alpha_project_id = uuid.uuid4()
        response = client.get(f"/api/v1/projects/{alpha_project_id}")
        assert response.status_code == 404
        assert response.json()["detail"] == "Project not found."
    finally:
        app.dependency_overrides.clear()


def test_successful_approval_creates_decision_and_notifications() -> None:
    org_id = uuid.uuid4()
    reviewer = _make_user(org_id, UserRole.REVIEWER, "Alpha Reviewer")
    project_id = uuid.uuid4()
    comparison_id = uuid.uuid4()
    change_id = uuid.uuid4()

    change = Change(
        id=change_id,
        organisation_id=org_id,
        comparison_id=comparison_id,
        field_name="Clubhouse area",
        old_value="1,200 sqm",
        new_value="1,350 sqm",
        old_evidence="Clubhouse area: 1,200 sqm.",
        new_evidence="Clubhouse area: 1,350 sqm.",
        affected_departments=["Design", "Marketing"],
        suggested_action="Update floor plans and brochures.",
        is_inferred=True,
        status=ChangeStatus.PENDING.value,
        created_at=_now(),
    )
    comparison = Comparison(
        id=comparison_id,
        organisation_id=org_id,
        project_id=project_id,
        old_document_id=uuid.uuid4(),
        new_document_id=uuid.uuid4(),
        status="completed",
        created_by=uuid.uuid4(),
        created_at=_now(),
    )
    project = Project(
        id=project_id,
        organisation_id=org_id,
        name="Cedar Heights",
        description="Fictional residential project.",
        created_at=_now(),
        updated_at=_now(),
    )

    added_objects: list[object] = []
    mock_db = MagicMock()
    mock_db.add.side_effect = added_objects.append
    # Sequential scalar calls: change, comparison, project, old_ver, new_ver
    mock_db.scalar.side_effect = [change, comparison, project, 1, 2]
    mock_db.execute.return_value.first.return_value = None

    app.dependency_overrides[get_current_user] = lambda: reviewer
    app.dependency_overrides[get_db] = lambda: mock_db

    try:
        client = TestClient(app)
        response = client.post(
            f"/api/v1/changes/{change_id}/review",
            json={"decision": "approved", "comment": "Confirmed with design team."},
        )
        assert response.status_code == 200
        body = response.json()
        assert body["status"] == "approved"
        assert change.status == "approved"

        decisions = [obj for obj in added_objects if isinstance(obj, ReviewDecision)]
        notifications = [obj for obj in added_objects if isinstance(obj, Notification)]
        assert len(decisions) == 1
        assert decisions[0].decision == "approved"
        assert decisions[0].comment == "Confirmed with design team."
        assert len(notifications) == 2
        assert {n.department for n in notifications} == {"Design", "Marketing"}
        mock_db.commit.assert_called_once()
    finally:
        app.dependency_overrides.clear()


def test_repeated_approval_is_prevented() -> None:
    org_id = uuid.uuid4()
    reviewer = _make_user(org_id, UserRole.REVIEWER, "Alpha Reviewer")
    change_id = uuid.uuid4()

    already_approved = Change(
        id=change_id,
        organisation_id=org_id,
        comparison_id=uuid.uuid4(),
        field_name="Clubhouse area",
        old_value="1,200 sqm",
        new_value="1,350 sqm",
        old_evidence="Clubhouse area: 1,200 sqm.",
        new_evidence="Clubhouse area: 1,350 sqm.",
        affected_departments=["Design"],
        suggested_action="Update floor plans.",
        is_inferred=True,
        status=ChangeStatus.APPROVED.value,
        created_at=_now(),
    )

    mock_db = MagicMock()
    mock_db.scalar.return_value = already_approved

    app.dependency_overrides[get_current_user] = lambda: reviewer
    app.dependency_overrides[get_db] = lambda: mock_db

    try:
        client = TestClient(app)
        response = client.post(
            f"/api/v1/changes/{change_id}/review",
            json={"decision": "approved", "comment": "Duplicate attempt."},
        )
        assert response.status_code == 409
        assert "already been reviewed" in response.json()["detail"].lower()
        mock_db.commit.assert_not_called()
    finally:
        app.dependency_overrides.clear()
