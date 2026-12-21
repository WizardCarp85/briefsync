import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class ReviewRequest(BaseModel):
    decision: Literal["approved", "rejected"]
    comment: str | None = Field(default=None, max_length=1000)


class ReviewDecisionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    organisation_id: uuid.UUID
    change_id: uuid.UUID
    reviewer_id: uuid.UUID
    reviewer_name: str
    decision: str
    comment: str | None
    created_at: datetime


class ChangeWithContextResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    organisation_id: uuid.UUID
    comparison_id: uuid.UUID
    project_id: uuid.UUID
    project_name: str
    old_version_number: int
    new_version_number: int
    field_name: str
    old_value: str
    new_value: str
    old_evidence: str
    new_evidence: str
    affected_departments: list[str]
    suggested_action: str
    is_inferred: bool
    status: str
    created_at: datetime
    latest_decision: ReviewDecisionResponse | None = None


class NotificationResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    organisation_id: uuid.UUID
    change_id: uuid.UUID
    project_id: uuid.UUID
    project_name: str
    department: str
    title: str
    message: str
    created_at: datetime
