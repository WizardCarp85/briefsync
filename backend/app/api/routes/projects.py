import os
import uuid

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies.auth import get_current_user, require_roles
from app.models import Document, Project, User, UserRole
from app.schemas.project import (
    DocumentDetailResponse,
    DocumentListItem,
    ProjectResponse,
)

MAX_UPLOAD_BYTES = 1 * 1024 * 1024  # 1 MB
ALLOWED_EXTENSIONS = {".txt"}
ALLOWED_CONTENT_TYPES = {"text/plain", "application/octet-stream", ""}

projects_router = APIRouter(prefix="/projects", tags=["Projects"])
documents_router = APIRouter(prefix="/documents", tags=["Documents"])


def _get_org_project_or_404(
    db: Session,
    project_id: uuid.UUID,
    organisation_id: uuid.UUID,
    for_update: bool = False,
) -> Project:
    stmt = select(Project).where(
        Project.id == project_id,
        Project.organisation_id == organisation_id,
    )
    if for_update:
        stmt = stmt.with_for_update()

    project = db.scalar(stmt)
    if project is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Project not found.",
        )
    return project


def _project_stats(
    db: Session,
    project_id: uuid.UUID,
    organisation_id: uuid.UUID,
) -> tuple[int, int | None]:
    row = db.execute(
        select(
            func.count(Document.id),
            func.max(Document.version_number),
        ).where(
            Document.project_id == project_id,
            Document.organisation_id == organisation_id,
        )
    ).one()
    return int(row[0] or 0), row[1]


@projects_router.get("", response_model=list[ProjectResponse], summary="List organisation projects")
def list_projects(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[ProjectResponse]:
    projects = db.scalars(
        select(Project)
        .where(Project.organisation_id == current_user.organisation_id)
        .order_by(Project.created_at.desc())
    ).all()

    results: list[ProjectResponse] = []
    for project in projects:
        doc_count, latest_ver = _project_stats(
            db, project.id, current_user.organisation_id
        )
        results.append(
            ProjectResponse(
                id=project.id,
                organisation_id=project.organisation_id,
                name=project.name,
                description=project.description,
                document_count=doc_count,
                latest_version=latest_ver,
                created_at=project.created_at,
                updated_at=project.updated_at,
            )
        )
    return results


@projects_router.get(
    "/{project_id}",
    response_model=ProjectResponse,
    summary="Get project details",
)
def get_project(
    project_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ProjectResponse:
    project = _get_org_project_or_404(db, project_id, current_user.organisation_id)
    doc_count, latest_ver = _project_stats(
        db, project.id, current_user.organisation_id
    )
    return ProjectResponse(
        id=project.id,
        organisation_id=project.organisation_id,
        name=project.name,
        description=project.description,
        document_count=doc_count,
        latest_version=latest_ver,
        created_at=project.created_at,
        updated_at=project.updated_at,
    )


@projects_router.get(
    "/{project_id}/documents",
    response_model=list[DocumentListItem],
    summary="List document versions for a project",
)
def list_project_documents(
    project_id: uuid.UUID,
    current_user: User = Depends(
        require_roles(UserRole.DESIGNER, UserRole.REVIEWER)
    ),
    db: Session = Depends(get_db),
) -> list[DocumentListItem]:
    _get_org_project_or_404(db, project_id, current_user.organisation_id)

    rows = db.execute(
        select(Document, User.full_name)
        .join(
            User,
            (User.id == Document.uploaded_by)
            & (User.organisation_id == Document.organisation_id),
        )
        .where(
            Document.project_id == project_id,
            Document.organisation_id == current_user.organisation_id,
        )
        .order_by(Document.version_number.desc())
    ).all()

    return [
        DocumentListItem(
            id=doc.id,
            organisation_id=doc.organisation_id,
            project_id=doc.project_id,
            filename=doc.filename,
            version_number=doc.version_number,
            uploaded_by=doc.uploaded_by,
            uploaded_by_name=uploader_name,
            character_count=len(doc.content),
            created_at=doc.created_at,
        )
        for doc, uploader_name in rows
    ]


@projects_router.post(
    "/{project_id}/documents",
    response_model=DocumentDetailResponse,
    status_code=status.HTTP_201_CREATED,
    summary="Upload a new TXT document version",
)
async def upload_document(
    project_id: uuid.UUID,
    file: UploadFile = File(...),
    current_user: User = Depends(require_roles(UserRole.DESIGNER)),
    db: Session = Depends(get_db),
) -> DocumentDetailResponse:
    raw_filename = os.path.basename((file.filename or "").strip())
    if not raw_filename:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A filename is required.",
        )

    _, ext = os.path.splitext(raw_filename.lower())
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported file type. Only .txt files are allowed.",
        )

    content_type = (file.content_type or "").split(";")[0].strip().lower()
    if content_type not in ALLOWED_CONTENT_TYPES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported content type. Upload a plain text (.txt) file.",
        )

    raw_bytes = await file.read(MAX_UPLOAD_BYTES + 1)
    if len(raw_bytes) > MAX_UPLOAD_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_CONTENT_TOO_LARGE,
            detail="File size exceeds the 1 MB limit.",
        )

    if len(raw_bytes) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty.",
        )

    try:
        content = raw_bytes.decode("utf-8")
    except UnicodeDecodeError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="File must be valid UTF-8 encoded text.",
        ) from exc

    if not content.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file contains no readable text.",
        )

    # Lock the project row for update to serialize concurrent version increments.
    project = _get_org_project_or_404(
        db,
        project_id,
        current_user.organisation_id,
        for_update=True,
    )

    latest_version = db.scalar(
        select(func.max(Document.version_number)).where(
            Document.project_id == project.id,
            Document.organisation_id == current_user.organisation_id,
        )
    )
    next_version = int(latest_version or 0) + 1

    document = Document(
        organisation_id=current_user.organisation_id,
        project_id=project.id,
        filename=raw_filename[:255],
        version_number=next_version,
        content=content,
        uploaded_by=current_user.id,
    )
    db.add(document)

    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Concurrent upload conflict. Please retry.",
        ) from exc

    db.refresh(document)

    return DocumentDetailResponse(
        id=document.id,
        organisation_id=document.organisation_id,
        project_id=document.project_id,
        filename=document.filename,
        version_number=document.version_number,
        uploaded_by=document.uploaded_by,
        uploaded_by_name=current_user.full_name,
        character_count=len(document.content),
        content=document.content,
        created_at=document.created_at,
    )


@documents_router.get(
    "/{document_id}",
    response_model=DocumentDetailResponse,
    summary="Get document details and original content",
)
def get_document(
    document_id: uuid.UUID,
    current_user: User = Depends(
        require_roles(UserRole.DESIGNER, UserRole.REVIEWER)
    ),
    db: Session = Depends(get_db),
) -> DocumentDetailResponse:
    row = db.execute(
        select(Document, User.full_name)
        .join(
            User,
            (User.id == Document.uploaded_by)
            & (User.organisation_id == Document.organisation_id),
        )
        .where(
            Document.id == document_id,
            Document.organisation_id == current_user.organisation_id,
        )
    ).first()

    if row is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Document not found.",
        )

    document, uploader_name = row
    return DocumentDetailResponse(
        id=document.id,
        organisation_id=document.organisation_id,
        project_id=document.project_id,
        filename=document.filename,
        version_number=document.version_number,
        uploaded_by=document.uploaded_by,
        uploaded_by_name=uploader_name,
        character_count=len(document.content),
        content=document.content,
        created_at=document.created_at,
    )
