from fastapi import APIRouter, Depends
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies.auth import get_current_user
from app.models import (
    Change,
    ChangeStatus,
    Comparison,
    Document,
    Notification,
    Project,
    User,
    UserRole,
)
from app.schemas.dashboard import (
    DashboardActivityItem,
    DashboardDocumentItem,
    DashboardProjectItem,
    DashboardResponse,
)

dashboard_router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@dashboard_router.get(
    "",
    response_model=DashboardResponse,
    summary="Retrieve role-scoped dashboard statistics and activity",
)
def get_dashboard(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DashboardResponse:
    org_id = current_user.organisation_id
    is_marketing = current_user.role == UserRole.MARKETING.value
    is_designer = current_user.role == UserRole.DESIGNER.value
    is_reviewer = current_user.role == UserRole.REVIEWER.value

    projects = db.scalars(
        select(Project)
        .where(Project.organisation_id == org_id)
        .order_by(Project.created_at.desc())
        .limit(6)
    ).all()

    project_count = int(
        db.scalar(
            select(func.count(Project.id)).where(Project.organisation_id == org_id)
        )
        or 0
    )

    approved_count = int(
        db.scalar(
            select(func.count(Change.id)).where(
                Change.organisation_id == org_id,
                Change.status == ChangeStatus.APPROVED.value,
            )
        )
        or 0
    )

    notifications_count = int(
        db.scalar(
            select(func.count(Notification.id)).where(
                Notification.organisation_id == org_id
            )
        )
        or 0
    )

    pending_count: int | None = None
    rejected_count: int | None = None
    document_count: int | None = None
    comparison_count: int | None = None

    # Marketing must never receive unapproved counts or draft metadata.
    if not is_marketing:
        pending_count = int(
            db.scalar(
                select(func.count(Change.id)).where(
                    Change.organisation_id == org_id,
                    Change.status == ChangeStatus.PENDING.value,
                )
            )
            or 0
        )
        document_count = int(
            db.scalar(
                select(func.count(Document.id)).where(
                    Document.organisation_id == org_id
                )
            )
            or 0
        )
        comparison_count = int(
            db.scalar(
                select(func.count(Comparison.id)).where(
                    Comparison.organisation_id == org_id
                )
            )
            or 0
        )
        if is_reviewer:
            rejected_count = int(
                db.scalar(
                    select(func.count(Change.id)).where(
                        Change.organisation_id == org_id,
                        Change.status == ChangeStatus.REJECTED.value,
                    )
                )
                or 0
            )

    project_items: list[DashboardProjectItem] = []
    for project in projects:
        doc_count: int | None = None
        latest_ver: int | None = None
        if not is_marketing:
            row = db.execute(
                select(func.count(Document.id), func.max(Document.version_number)).where(
                    Document.project_id == project.id,
                    Document.organisation_id == org_id,
                )
            ).one()
            doc_count = int(row[0] or 0)
            latest_ver = row[1]

        project_items.append(
            DashboardProjectItem(
                id=project.id,
                name=project.name,
                description=project.description,
                document_count=doc_count,
                latest_version=latest_ver,
            )
        )

    activity_stmt = (
        select(Change, Project.id, Project.name)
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
        .where(Change.organisation_id == org_id)
    )
    if is_marketing:
        activity_stmt = activity_stmt.where(
            Change.status == ChangeStatus.APPROVED.value
        )

    activity_rows = db.execute(
        activity_stmt.order_by(Change.created_at.desc()).limit(8)
    ).all()

    recent_activity = [
        DashboardActivityItem(
            id=change.id,
            project_id=project_id,
            project_name=project_name,
            field_name=change.field_name,
            old_value=change.old_value,
            new_value=change.new_value,
            affected_departments=list(change.affected_departments or []),
            status=change.status,
            created_at=change.created_at,
        )
        for change, project_id, project_name in activity_rows
    ]

    recent_documents: list[DashboardDocumentItem] = []
    if is_designer:
        doc_rows = db.execute(
            select(Document, Project.name)
            .join(
                Project,
                (Project.id == Document.project_id)
                & (Project.organisation_id == Document.organisation_id),
            )
            .where(Document.organisation_id == org_id)
            .order_by(Document.created_at.desc())
            .limit(5)
        ).all()
        recent_documents = [
            DashboardDocumentItem(
                id=doc.id,
                project_id=doc.project_id,
                project_name=project_name,
                filename=doc.filename,
                version_number=doc.version_number,
                created_at=doc.created_at,
            )
            for doc, project_name in doc_rows
        ]

    return DashboardResponse(
        role=current_user.role,
        organisation_name=current_user.organisation.name,
        project_count=project_count,
        approved_changes_count=approved_count,
        notifications_count=notifications_count,
        pending_reviews_count=pending_count,
        rejected_changes_count=rejected_count,
        document_count=document_count,
        comparison_count=comparison_count,
        projects=project_items,
        recent_activity=recent_activity,
        recent_documents=recent_documents,
    )
