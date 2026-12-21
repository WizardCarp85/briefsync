import uuid
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field, field_validator

AllowedDepartment = Literal["Design", "Marketing", "Sales"]


class ComparisonCreateRequest(BaseModel):
    old_document_id: uuid.UUID
    new_document_id: uuid.UUID


class AIChangeItem(BaseModel):
    field_name: str = Field(min_length=1, max_length=160)
    old_value: str = Field(min_length=1)
    new_value: str = Field(min_length=1)
    old_evidence: str = Field(min_length=1)
    new_evidence: str = Field(min_length=1)
    affected_departments: list[AllowedDepartment] = Field(min_length=1)
    suggested_action: str = Field(min_length=1)
    is_inferred: bool = False

    @field_validator("affected_departments")
    @classmethod
    def deduplicate_departments(
        cls, value: list[AllowedDepartment]
    ) -> list[AllowedDepartment]:
        seen: set[str] = set()
        result: list[AllowedDepartment] = []
        for dept in value:
            if dept not in seen:
                seen.add(dept)
                result.append(dept)
        return result


class AIComparisonOutput(BaseModel):
    changes: list[AIChangeItem] = Field(default_factory=list)


class ComparisonDocumentSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    filename: str
    version_number: int
    content: str
    created_at: datetime


class ChangeResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    organisation_id: uuid.UUID
    comparison_id: uuid.UUID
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


class ComparisonListItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    organisation_id: uuid.UUID
    project_id: uuid.UUID
    old_document_id: uuid.UUID
    new_document_id: uuid.UUID
    old_version_number: int
    new_version_number: int
    old_filename: str
    new_filename: str
    status: str
    error_message: str | None
    change_count: int
    created_by: uuid.UUID
    created_at: datetime
    completed_at: datetime | None


class ComparisonDetailResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    organisation_id: uuid.UUID
    project_id: uuid.UUID
    status: str
    error_message: str | None
    created_by: uuid.UUID
    created_at: datetime
    completed_at: datetime | None
    old_document: ComparisonDocumentSummary
    new_document: ComparisonDocumentSummary
    changes: list[ChangeResponse]
