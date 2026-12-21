import uuid

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies.auth import require_roles
from app.models import (
    Change,
    ChangeStatus,
    Comparison,
    ComparisonStatus,
    Document,
    Project,
    User,
    UserRole,
)
from app.models.organisation import utcnow
from app.schemas.comparison import (
    ChangeResponse,
    ComparisonCreateRequest,
    ComparisonDetailResponse,
    ComparisonDocumentSummary,
    ComparisonListItem,
)
from app.services.gemini_comparison import (
    GeminiComparisonError,
    compare_documents_with_gemini,
)

comparisons_router = APIRouter(tags=["Comparisons"])


def _get_org_project_or_404(
    db: Session,
    project_id: uuid.UUID,
    organisation_id: uuid.UUID,
) -> Project:
    project = db.scalar(
        select(Project).where(
            Project.id == project_id,
            Project.organisation_id == organisation_id,
        )
    )
    if project is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found.",
        )
    return project


def _get_org_comparison_or_404(
    db: Session,
    comparison_id: uuid.UUID,
    organisation_id: uuid.UUID,
) -> Comparison:
    comparison = db.scalar(
        select(Comparison).where(
            Comparison.id == comparison_id,
            Comparison.organisation_id == organisation_id,
        )
    )
    if comparison is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Comparison not found.",
        )
    return comparison


def _build_detail_response(
    db: Session,
    comparison: Comparison,
) -> ComparisonDetailResponse:
    old_doc = db.scalar(
        select(Document).where(
            Document.id == comparison.old_document_id,
            Document.organisation_id == comparison.organisation_id,
        )
    )
    new_doc = db.scalar(
        select(Document).where(
            Document.id == comparison.new_document_id,
            Document.organisation_id == comparison.organisation_id,
        )
    )
    if old_doc is None or new_doc is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Referenced documents not found.",
        )

    changes = db.scalars(
        select(Change)
        .where(
            Change.comparison_id == comparison.id,
            Change.organisation_id == comparison.organisation_id,
        )
        .order_by(Change.created_at.asc())
    ).all()

    return ComparisonDetailResponse(
        id=comparison.id,
        organisation_id=comparison.organisation_id,
        project_id=comparison.project_id,
        status=comparison.status,
        error_message=comparison.error_message,
        created_by=comparison.created_by,
        created_at=comparison.created_at,
        completed_at=comparison.completed_at,
        old_document=ComparisonDocumentSummary.model_validate(old_doc),
        new_document=ComparisonDocumentSummary.model_validate(new_doc),
        changes=[ChangeResponse.model_validate(change) for change in changes],
    )


def _execute_comparison(
    db: Session,
    comparison: Comparison,
    old_doc: Document,
    new_doc: Document,
) -> None:
    try:
        detected = compare_documents_with_gemini(old_doc.content, new_doc.content)
        # Ensure retries never duplicate saved changes.
        db.execute(
            delete(Change).where(
                Change.comparison_id == comparison.id,
                Change.organisation_id == comparison.organisation_id,
            )
        )
        for item in detected:
            db.add(
                Change(
                    organisation_id=comparison.organisation_id,
                    comparison_id=comparison.id,
                    field_name=item.field_name,
                    old_value=item.old_value,
                    new_value=item.new_value,
                    old_evidence=item.old_evidence,
                    new_evidence=item.new_evidence,
                    affected_departments=list(item.affected_departments),
                    suggested_action=item.suggested_action,
                    is_inferred=item.is_inferred,
                    status=ChangeStatus.PENDING.value,
                )
            )
        comparison.status = ComparisonStatus.COMPLETED.value
        comparison.error_message = None
        comparison.completed_at = utcnow()
        db.commit()
    except GeminiComparisonError as exc:
        db.rollback()
        failed_comp = db.scalar(
            select(Comparison).where(
                Comparison.id == comparison.id,
                Comparison.organisation_id == comparison.organisation_id,
            )
        )
        if failed_comp is not None:
            failed_comp.status = ComparisonStatus.FAILED.value
            failed_comp.error_message = str(exc)[:2000]
            failed_comp.completed_at = utcnow()
            db.commit()
    db.refresh(comparison)


@comparisons_router.post(
    "/projects/{project_id}/comparisons",
    response_model=ComparisonDetailResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Compare two document versions with Gemini AI",
)
def create_comparison(
    project_id: uuid.UUID,
    payload: ComparisonCreateRequest,
    current_user: User = Depends(require_roles(UserRole.DESIGNER)),
    db: Session = Depends(get_db),
) -> ComparisonDetailResponse:
    project = _get_org_project_or_404(db, project_id, current_user.organisation_id)

    if payload.old_document_id == payload.new_document_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Select two different document versions to compare.",
        )

    old_doc = db.scalar(
        select(Document).where(
            Document.id == payload.old_document_id,
            Document.project_id == project.id,
            Document.organisation_id == current_user.organisation_id,
        )
    )
    new_doc = db.scalar(
        select(Document).where(
            Document.id == payload.new_document_id,
            Document.project_id == project.id,
            Document.organisation_id == current_user.organisation_id,
        )
    )

    if old_doc is None or new_doc is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="One or both documents were not found in this project.",
        )

    if old_doc.version_number >= new_doc.version_number:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Previous version must be older than the revised version.",
        )

    comparison = Comparison(
        organisation_id=current_user.organisation_id,
        project_id=project.id,
        old_document_id=old_doc.id,
        new_document_id=new_doc.id,
        status=ComparisonStatus.PROCESSING.value,
        created_by=current_user.id,
    )
    db.add(comparison)
    db.commit()
    db.refresh(comparison)

    _execute_comparison(db, comparison, old_doc, new_doc)
    return _build_detail_response(db, comparison)


@comparisons_router.get(
    "/projects/{project_id}/comparisons",
    response_model=list[ComparisonListItem],
    summary="List comparisons for a project",
)
def list_project_comparisons(
    project_id: uuid.UUID,
    current_user: User = Depends(
        require_roles(UserRole.DESIGNER, UserRole.REVIEWER)
    ),
    db: Session = Depends(get_db),
) -> list[ComparisonListItem]:
    _get_org_project_or_404(db, project_id, current_user.organisation_id)

    comparisons = db.scalars(
        select(Comparison)
        .where(
            Comparison.project_id == project_id,
            Comparison.organisation_id == current_user.organisation_id,
        )
        .order_by(Comparison.created_at.desc())
    ).all()

    results: list[ComparisonListItem] = []
    for comp in comparisons:
        old_doc = db.scalar(
            select(Document).where(
                Document.id == comp.old_document_id,
                Document.organisation_id == current_user.organisation_id,
            )
        )
        new_doc = db.scalar(
            select(Document).where(
                Document.id == comp.new_document_id,
                Document.organisation_id == current_user.organisation_id,
            )
        )
        change_count = db.scalar(
            select(func.count(Change.id)).where(
                Change.comparison_id == comp.id,
                Change.organisation_id == current_user.organisation_id,
            )
        )
        if old_doc is None or new_doc is None:
            continue

        results.append(
            ComparisonListItem(
                id=comp.id,
                organisation_id=comp.organisation_id,
                project_id=comp.project_id,
                old_document_id=comp.old_document_id,
                new_document_id=comp.new_document_id,
                old_version_number=old_doc.version_number,
                new_version_number=new_doc.version_number,
                old_filename=old_doc.filename,
                new_filename=new_doc.filename,
                status=comp.status,
                error_message=comp.error_message,
                change_count=int(change_count or 0),
                created_by=comp.created_by,
                created_at=comp.created_at,
                completed_at=comp.completed_at,
            )
        )
    return results


@comparisons_router.get(
    "/comparisons/{comparison_id}",
    response_model=ComparisonDetailResponse,
    summary="Get comparison details and detected changes",
)
def get_comparison(
    comparison_id: uuid.UUID,
    current_user: User = Depends(
        require_roles(UserRole.DESIGNER, UserRole.REVIEWER)
    ),
    db: Session = Depends(get_db),
) -> ComparisonDetailResponse:
    comparison = _get_org_comparison_or_404(
        db, comparison_id, current_user.organisation_id
    )
    return _build_detail_response(db, comparison)


@comparisons_router.post(
    "/comparisons/{comparison_id}/retry",
    response_model=ComparisonDetailResponse,
    summary="Retry a failed AI comparison",
)
def retry_comparison(
    comparison_id: uuid.UUID,
    current_user: User = Depends(require_roles(UserRole.DESIGNER)),
    db: Session = Depends(get_db),
) -> ComparisonDetailResponse:
    comparison = _get_org_comparison_or_404(
        db, comparison_id, current_user.organisation_id
    )

    if comparison.status != ComparisonStatus.FAILED.value:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Only failed comparisons can be retried.",
        )

    old_doc = db.scalar(
        select(Document).where(
            Document.id == comparison.old_document_id,
            Document.organisation_id == current_user.organisation_id,
        )
    )
    new_doc = db.scalar(
        select(Document).where(
            Document.id == comparison.new_document_id,
            Document.organisation_id == current_user.organisation_id,
        )
    )
    if old_doc is None or new_doc is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Referenced documents not found.",
        )

    comparison.status = ComparisonStatus.PROCESSING.value
    comparison.error_message = None
    comparison.completed_at = None
    db.commit()
    db.refresh(comparison)

    _execute_comparison(db, comparison, old_doc, new_doc)
    return _build_detail_response(db, comparison)
