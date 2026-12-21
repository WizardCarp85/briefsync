import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict


class UploaderSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    full_name: str
    email: str


class ProjectResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    organisation_id: uuid.UUID
    name: str
    description: str | None
    document_count: int = 0
    latest_version: int | None = None
    created_at: datetime
    updated_at: datetime


class DocumentListItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    organisation_id: uuid.UUID
    project_id: uuid.UUID
    filename: str
    version_number: int
    uploaded_by: uuid.UUID
    uploaded_by_name: str
    character_count: int
    created_at: datetime


class DocumentDetailResponse(DocumentListItem):
    content: str
