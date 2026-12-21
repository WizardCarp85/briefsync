import uuid

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies.auth import get_current_user, require_roles
from app.models import (
    Change,
    ChangeStatus,
    Comparison,
    Department,
    Document,
    Notification,
    Project,
    ReviewDecision,
    ReviewDecisionType,
    User,
    UserRole,
)
from app.schemas.review import (
    ChangeWithContextResponse,
    NotificationResponse,
    ReviewDecisionResponse,
    ReviewRequest,
)

changes_router = APIRouter(prefix="/changes", tags=["Changes & Reviews"])
notifications_router = APIRouter(prefix="/notifications", tags=["Notifications"])

ALLOWED_DEPARTMENTS = {d.value for d in Department}


def _get_latest_decision(
    db: Session,
    change_id: uuid.UUID,
    organisation_id: uuid.UUID,
) -> ReviewDecisionResponse | None:
    row = db.execute(
        select(ReviewDecision, User.full_name)
        .join(
            User,
            (User.id == ReviewDecision.reviewer_id)
            & (User.organisation_id == ReviewDecision.organisation_id),
        )
        .where(
            ReviewDecision.change_id == change_id,
            ReviewDecision.organisation_id == organisation_id,
        )
        .order_by(ReviewDecision.created_at.desc())
        .limit(1)
    ).first()
    if row is None:
        return None
    decision, reviewer_name = row
    return ReviewDecisionResponse(
        id=decision.id,
        organisation_id=decision.organisation_id,
        change_id=decision.change_id,
        reviewer_id=decision.reviewer_id,
        reviewer_name=reviewer_name,
        decision=decision.decision,
        comment=decision.comment,
        created_at=decision.created_at,
    )


def _to_change_context(
    db: Session,
    change: Change,
    comparison: Comparison,
    project: Project,
) -> ChangeWithContextResponse:
    old_ver = db.scalar(
        select(Document.version_number).where(
            Document.id == comparison.old_document_id,
            Document.organisation_id == change.organisation_id,
        )
    )
    new_ver = db.scalar(
        select(Document.version_number).where(
            Document.id == comparison.new_document_id,
            Document.organisation_id == change.organisation_id,
        )
    )
    return ChangeWithContextResponse(
        id=change.id,
        organisation_id=change.organisation_id,
        comparison_id=change.comparison_id,
        project_id=project.id,
        project_name=project.name,
        old_version_number=int(old_ver or 0),
        new_version_number=int(new_ver or 0),
        field_name=change.field_name,
        old_value=change.old_value,
        new_value=change.new_value,
        old_evidence=change.old_evidence,
        new_evidence=change.new_evidence,
        affected_departments=list(change.affected_departments or []),
        suggested_action=change.suggested_action,
        is_inferred=change.is_inferred,
        status=change.status,
        created_at=change.created_at,
        latest_decision=_get_latest_decision(db, change.id, change.organisation_id),
    )


def _list_changes_by_status(
    db: Session,
    organisation_id: uuid.UUID,
    status_filter: str | None,
    project_id: uuid.UUID | None = None,
) -> list[ChangeWithContextResponse]:
    stmt = (
        select(Change, Comparison, Project)
        .join(
            Comparison,
            (Comparison.id == Change.comparison_id)
            & (Comparison.organisation_id == Change.organisation_id),
        )
        .join(
            Project,
            (Project.id == Comparison.project_id)
            & (Project.organisation_id == Comparison.organisation_id),
        )
        .where(Change.organisation_id == organisation_id)
    )
    if status_filter is not None:
        stmt = stmt.where(Change.status == status_filter)
    if project_id is not None:
        stmt = stmt.where(Project.id == project_id)

    rows = db.execute(stmt.order_by(Change.created_at.desc())).all()
    return [
        _to_change_context(db, change, comparison, project)
        for change, comparison, project in rows
    ]


@changes_router.get(
    "/pending",
    response_model=list[ChangeWithContextResponse],
    summary="List pending changes awaiting review",
)
def list_pending_changes(
    project_id: uuid.UUID | None = Query(default=None),
    current_user: User = Depends(
        require_roles(UserRole.DESIGNER, UserRole.REVIEWER)
    ),
    db: Session = Depends(get_db),
) -> list[ChangeWithContextResponse]:
    return _list_changes_by_status(
        db,
        current_user.organisation_id,
        ChangeStatus.PENDING.value,
        project_id=project_id,
    )


@changes_router.get(
    "/approved",
    response_model=list[ChangeWithContextResponse],
    summary="List approved and published changes",
)
def list_approved_changes(
    project_id: uuid.UUID | None = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[ChangeWithContextResponse]:
    return _list_changes_by_status(
        db,
        current_user.organisation_id,
        ChangeStatus.APPROVED.value,
        project_id=project_id,
    )


@changes_router.get(
    "/{change_id}",
    response_model=ChangeWithContextResponse,
    summary="Get a single change with context",
)
def get_change(
    change_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ChangeWithContextResponse:
    row = db.execute(
        select(Change, Comparison, Project)
        .join(
            Comparison,
            (Comparison.id == Change.comparison_id)
            & (Comparison.organisation_id == Change.organisation_id),
        )
        .join(
            Project,
            (Project.id == Comparison.project_id)
            & (Project.organisation_id == Comparison.organisation_id),
        )
        .where(
            Change.id == change_id,
            Change.organisation_id == current_user.organisation_id,
        )
    ).first()

    if row is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Change not found.",
        )

    change, comparison, project = row
    if (
        current_user.role == UserRole.MARKETING.value
        and change.status != ChangeStatus.APPROVED.value
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Marketing can only view approved changes.",
        )

    return _to_change_context(db, change, comparison, project)


@changes_router.post(
    "/{change_id}/review",
    response_model=ChangeWithContextResponse,
    summary="Approve or reject a pending change",
)
def review_change(
    change_id: uuid.UUID,
    payload: ReviewRequest,
    current_user: User = Depends(require_roles(UserRole.REVIEWER)),
    db: Session = Depends(get_db),
) -> ChangeWithContextResponse:
    # Lock the change row to prevent duplicate concurrent reviews.
    change = db.scalar(
        select(Change)
        .where(
            Change.id == change_id,
            Change.organisation_id == current_user.organisation_id,
        )
        .with_for_update()
    )
    if change is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Change not found.",
        )

    if change.status != ChangeStatus.PENDING.value:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="This change has already been reviewed.",
        )

    comparison = db.scalar(
        select(Comparison).where(
            Comparison.id == change.comparison_id,
            Comparison.organisation_id == current_user.organisation_id,
        )
    )
    project = (
        db.scalar(
            select(Project).where(
                Project.id == comparison.project_id,
                Project.organisation_id == current_user.organisation_id,
            )
        )
        if comparison is not None
        else None
    )
    if comparison is None or project is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Related project not found.",
        )

    decision_record = ReviewDecision(
        organisation_id=current_user.organisation_id,
        change_id=change.id,
        reviewer_id=current_user.id,
        decision=payload.decision,
        comment=(payload.comment or "").strip() or None,
    )
    db.add(decision_record)

    change.status = payload.decision

    if payload.decision == ReviewDecisionType.APPROVED.value:
        seen_departments: set[str] = set()
        for dept in change.affected_departments or []:
            if dept in ALLOWED_DEPARTMENTS and dept not in seen_departments:
                seen_departments.add(dept)
                db.add(
                    Notification(
                        organisation_id=current_user.organisation_id,
                        change_id=change.id,
                        department=dept,
                        title=f"{change.field_name} updated",
                        message=(
                            f"{project.name} {change.field_name.lower()} has changed "
                            f"from {change.old_value} to {change.new_value}."
                        ),
                    )
                )

    db.commit()
    db.refresh(change)
    return _to_change_context(db, change, comparison, project)


@changes_router.get(
    "/{change_id}/history",
    response_model=list[ReviewDecisionResponse],
    summary="Get review decision history for a change",
)
def get_change_history(
    change_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[ReviewDecisionResponse]:
    change = db.scalar(
        select(Change).where(
            Change.id == change_id,
            Change.organisation_id == current_user.organisation_id,
        )
    )
    if change is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Change not found.",
        )

    if (
        current_user.role == UserRole.MARKETING.value
        and change.status != ChangeStatus.APPROVED.value
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Marketing can only view history for approved changes.",
        )

    rows = db.execute(
        select(ReviewDecision, User.full_name)
        .join(
            User,
            (User.id == ReviewDecision.reviewer_id)
            & (User.organisation_id == ReviewDecision.organisation_id),
        )
        .where(
            ReviewDecision.change_id == change.id,
            ReviewDecision.organisation_id == current_user.organisation_id,
        )
        .order_by(ReviewDecision.created_at.desc())
    ).all()

    return [
        ReviewDecisionResponse(
            id=decision.id,
            organisation_id=decision.organisation_id,
            change_id=decision.change_id,
            reviewer_id=decision.reviewer_id,
            reviewer_name=reviewer_name,
            decision=decision.decision,
            comment=decision.comment,
            created_at=decision.created_at,
        )
        for decision, reviewer_name in rows
    ]


@notifications_router.get(
    "",
    response_model=list[NotificationResponse],
    summary="List department notifications for the organisation",
)
def list_notifications(
    department: str | None = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[NotificationResponse]:
    stmt = (
        select(Notification, Project.id, Project.name)
        .join(
            Change,
            (Change.id == Notification.change_id)
            & (Change.organisation_id == Notification.organisation_id),
        )
        .join(
            Comparison,
            (Comparison.id == Change.comparison_id)
            & (Comparison.organisation_id == Change.organisation_id),
        )
        .join(
            Project,
            (Project.id == Comparison.project_id)
            & (Project.organisation_id == Comparison.organisation_id),
        )
        .where(Notification.organisation_id == current_user.organisation_id)
    )

    if department:
        if department not in ALLOWED_DEPARTMENTS:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid department filter.",
            )
        stmt = stmt.where(Notification.department == department)

    rows = db.execute(stmt.order_by(Notification.created_at.desc())).all()
    return [
        NotificationResponse(
            id=notification.id,
            organisation_id=notification.organisation_id,
            change_id=notification.change_id,
            project_id=project_id,
            project_name=project_name,
            department=notification.department,
            title=notification.title,
            message=notification.message,
            created_at=notification.created_at,
        )
        for notification, project_id, project_name in rows
    ]
