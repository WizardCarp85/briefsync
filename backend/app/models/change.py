import uuid
from datetime import datetime

from sqlalchemy import (
    Boolean,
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
from app.models.organisation import JSONType, utcnow


class Change(Base):
    __tablename__ = "changes"
    __table_args__ = (
        UniqueConstraint("id", "organisation_id", name="uq_changes_id_org"),
        CheckConstraint(
            "status IN ('pending', 'approved', 'rejected')",
            name="ck_changes_status",
        ),
        ForeignKeyConstraint(
            ["comparison_id", "organisation_id"],
            ["comparisons.id", "comparisons.organisation_id"],
            ondelete="CASCADE",
            name="fk_changes_comparison_org",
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
    comparison_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True), nullable=False, index=True
    )
    field_name: Mapped[str] = mapped_column(String(160), nullable=False)
    old_value: Mapped[str] = mapped_column(Text, nullable=False)
    new_value: Mapped[str] = mapped_column(Text, nullable=False)
    old_evidence: Mapped[str] = mapped_column(Text, nullable=False)
    new_evidence: Mapped[str] = mapped_column(Text, nullable=False)
    affected_departments: Mapped[list[str]] = mapped_column(
        JSONType, nullable=False, default=list
    )
    suggested_action: Mapped[str] = mapped_column(Text, nullable=False)
    is_inferred: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    status: Mapped[str] = mapped_column(
        String(32), nullable=False, default="pending", index=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utcnow
    )

    comparison: Mapped["Comparison"] = relationship(
        back_populates="changes",
        foreign_keys=[comparison_id],
    )
    review_decisions: Mapped[list["ReviewDecision"]] = relationship(
        back_populates="change",
        cascade="all, delete-orphan",
        foreign_keys="[ReviewDecision.change_id]",
    )
    notifications: Mapped[list["Notification"]] = relationship(
        back_populates="change",
        cascade="all, delete-orphan",
        foreign_keys="[Notification.change_id]",
    )
