import json
import uuid

import pytest
from fastapi.testclient import TestClient

from app.dependencies.auth import get_current_user
from app.main import app
from app.models import User, UserRole
from app.services.gemini_comparison import (
    GeminiComparisonError,
    evidence_matches,
    validate_and_verify_changes,
)

OLD_TEXT = (
    "Project: Cedar Heights (fictional). Entrance facade: limestone. "
    "Clubhouse area: 1,200 sqm. Sales gallery opening: 15 March 2027. "
    "Apartment mix: 2 and 3 BHK."
)
NEW_TEXT = (
    "Project: Cedar Heights (fictional). Entrance facade: terracotta. "
    "Clubhouse area: 1,350 sqm. Sales gallery opening: 22 March 2027. "
    "Apartment mix: 2 and 3 BHK."
)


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


def test_evidence_matches_normalizes_whitespace_and_case() -> None:
    assert evidence_matches("entrance facade:   limestone.", OLD_TEXT)
    assert not evidence_matches("swimming pool: 500 sqm", OLD_TEXT)


def test_validate_and_verify_rejects_invalid_json() -> None:
    with pytest.raises(GeminiComparisonError, match="invalid JSON"):
        validate_and_verify_changes("{not json", OLD_TEXT, NEW_TEXT)


def test_validate_and_verify_rejects_bad_department() -> None:
    payload = json.dumps(
        {
            "changes": [
                {
                    "field_name": "Entrance facade",
                    "old_value": "limestone",
                    "new_value": "terracotta",
                    "old_evidence": "Entrance facade: limestone.",
                    "new_evidence": "Entrance facade: terracotta.",
                    "affected_departments": ["Finance"],
                    "suggested_action": "Update specs.",
                    "is_inferred": False,
                }
            ]
        }
    )
    with pytest.raises(GeminiComparisonError, match="schema validation"):
        validate_and_verify_changes(payload, OLD_TEXT, NEW_TEXT)


def test_validate_and_verify_filters_unchanged_and_fabricated_items() -> None:
    payload = json.dumps(
        {
            "changes": [
                {
                    "field_name": "Entrance facade",
                    "old_value": "limestone",
                    "new_value": "terracotta",
                    "old_evidence": "Entrance facade: limestone.",
                    "new_evidence": "Entrance facade: terracotta.",
                    "affected_departments": ["Design", "Marketing", "Design"],
                    "suggested_action": "Update facade renders.",
                    "is_inferred": False,
                },
                {
                    "field_name": "Apartment mix",
                    "old_value": "2 and 3 BHK",
                    "new_value": "2 and 3 BHK",
                    "old_evidence": "Apartment mix: 2 and 3 BHK.",
                    "new_evidence": "Apartment mix: 2 and 3 BHK.",
                    "affected_departments": ["Sales"],
                    "suggested_action": "No action.",
                    "is_inferred": False,
                },
                {
                    "field_name": "Invented item",
                    "old_value": "foo",
                    "new_value": "bar",
                    "old_evidence": "Nonexistent old quote",
                    "new_evidence": "Nonexistent new quote",
                    "affected_departments": ["Sales"],
                    "suggested_action": "None.",
                    "is_inferred": False,
                },
            ]
        }
    )
    changes = validate_and_verify_changes(payload, OLD_TEXT, NEW_TEXT)
    assert len(changes) == 1
    assert changes[0].field_name == "Entrance facade"
    assert changes[0].affected_departments == ["Design", "Marketing"]


def test_validate_and_verify_flags_partial_evidence_as_inferred() -> None:
    payload = json.dumps(
        {
            "changes": [
                {
                    "field_name": "Entrance facade",
                    "old_value": "limestone",
                    "new_value": "terracotta",
                    "old_evidence": "Entrance facade: limestone.",
                    "new_evidence": "paraphrased quote not verbatim",
                    "affected_departments": ["Design"],
                    "suggested_action": "Verify brief text.",
                    "is_inferred": False,
                }
            ]
        }
    )
    changes = validate_and_verify_changes(payload, OLD_TEXT, NEW_TEXT)
    assert len(changes) == 1
    assert changes[0].is_inferred is True


def test_comparison_endpoints_enforce_roles() -> None:
    client = TestClient(app)
    project_id = uuid.uuid4()
    comp_id = uuid.uuid4()

    app.dependency_overrides[get_current_user] = lambda: _fake_user(UserRole.REVIEWER)
    assert (
        client.post(
            f"/api/v1/projects/{project_id}/comparisons",
            json={
                "old_document_id": str(uuid.uuid4()),
                "new_document_id": str(uuid.uuid4()),
            },
        ).status_code
        == 403
    )
    assert client.post(f"/api/v1/comparisons/{comp_id}/retry").status_code == 403

    app.dependency_overrides[get_current_user] = lambda: _fake_user(UserRole.MARKETING)
    assert client.get(f"/api/v1/projects/{project_id}/comparisons").status_code == 403
    assert client.get(f"/api/v1/comparisons/{comp_id}").status_code == 403

    app.dependency_overrides.clear()
