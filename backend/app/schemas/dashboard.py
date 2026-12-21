import uuid
from datetime import datetime

from pydantic import BaseModel


class DashboardProjectItem(BaseModel):
    id: uuid.UUID
    name: str
    description: str | None
    document_count: int | None = None
    latest_version: int | None = None


class DashboardActivityItem(BaseModel):
    id: uuid.UUID
    project_id: uuid.UUID
    project_name: str
    field_name: str
    old_value: str
    new_value: str
    affected_departments: list[str]
    status: str
    created_at: datetime


class DashboardDocumentItem(BaseModel):
    id: uuid.UUID
    project_id: uuid.UUID
    project_name: str
    filename: str
    version_number: int
    created_at: datetime


class DashboardResponse(BaseModel):
    role: str
    organisation_name: str
    project_count: int
    approved_changes_count: int
    notifications_count: int
    pending_reviews_count: int | None = None
    rejected_changes_count: int | None = None
    document_count: int | None = None
    comparison_count: int | None = None
    projects: list[DashboardProjectItem]
    recent_activity: list[DashboardActivityItem]
    recent_documents: list[DashboardDocumentItem] = []
