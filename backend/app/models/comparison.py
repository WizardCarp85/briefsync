import uuid
from datetime import datetime

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    ForeignKeyConstraint,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base
from app.models.organisation import utcnow


class Comparison(Base):
    __tablename__ = "comparisons"
    __table_args__ = (
        UniqueConstraint("id", "organisation_id", name="uq_comparisons_id_org"),
        CheckConstraint(
            "status IN ('pending', 'processing', 'completed', 'failed')",
            name="ck_comparisons_status",
        ),
        ForeignKeyConstraint(
            ["project_id", "organisation_id"],
            ["projects.id", "projects.organisation_id"],
            ondelete="CASCADE",
            name="fk_comparisons_project_org",
        ),
        ForeignKeyConstraint(
            ["old_document_id", "organisation_id"],
            ["documents.id", "documents.organisation_id"],
            ondelete="RESTRICT",
            name="fk_comparisons_old_doc_org",
        ),
        ForeignKeyConstraint(
            ["new_document_id", "organisation_id"],
            ["documents.id", "documents.organisation_id"],
            ondelete="RESTRICT",
            name="fk_comparisons_new_doc_org",
        ),
        ForeignKeyConstraint(
            ["created_by", "organisation_id"],
            ["users.id", "users.organisation_id"],
            ondelete="RESTRICT",
            name="fk_comparisons_creator_org",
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
    old_document_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), nullable=False, index=True
    )
    new_document_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), nullable=False, index=True
    )
    status: Mapped[str] = mapped_column(
        String(32), nullable=False, default="pending", index=True
    )
    error_message: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_by: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), nullable=False, index=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow
    )
    completed_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )

    project: Mapped["Project"] = relationship(
        back_populates="comparisons",
        foreign_keys=[project_id],
        overlaps="organisation",
    )
    changes: Mapped[list["Change"]] = relationship(
        back_populates="comparison",
        cascade="all, delete-orphan",
        foreign_keys="[Change.comparison_id]",
    )
