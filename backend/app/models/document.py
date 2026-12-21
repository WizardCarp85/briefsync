import uuid
from datetime import datetime

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    ForeignKeyConstraint,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base
from app.models.organisation import utcnow


class Document(Base):
    __tablename__ = "documents"
    __table_args__ = (
        UniqueConstraint("id", "organisation_id", name="uq_documents_id_org"),
        UniqueConstraint("project_id", "version_number", name="uq_documents_project_version"),
        CheckConstraint("version_number >= 1", name="ck_documents_version_positive"),
        ForeignKeyConstraint(
            ["project_id", "organisation_id"],
            ["projects.id", "projects.organisation_id"],
            ondelete="CASCADE",
            name="fk_documents_project_org",
        ),
        ForeignKeyConstraint(
            ["uploaded_by", "organisation_id"],
            ["users.id", "users.organisation_id"],
            ondelete="RESTRICT",
            name="fk_documents_uploader_org",
        ),
    )

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), primary_key=True, default=uuid.uuid4
    )
    organisation_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("organisations.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    project_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), nullable=False, index=True
    )
    filename: Mapped[str] = mapped_column(String(255), nullable=False)
    version_number: Mapped[int] = mapped_column(Integer, nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    uploaded_by: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), nullable=False, index=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow
    )

    project: Mapped["Project"] = relationship(
        back_populates="documents",
        foreign_keys=[project_id],
        overlaps="organisation",
    )
