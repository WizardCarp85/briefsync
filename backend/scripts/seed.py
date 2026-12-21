"""Idempotent database seed script for BriefSync assessment data.

Run from backend/:
    python -m scripts.seed
"""

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.security import hash_password
from app.database import SessionLocal, get_engine
from app.models import Department, Organisation, Project, User, UserRole

ORGANISATIONS_SEED = [
    {
        "name": "Alpha",
        "slug": "alpha",
        "branding_config": {
            "primary_color": "#3B82F6",
            "display_name": "Alpha Developments",
        },
        "approval_settings": {
            "require_reviewer_approval": True,
            "auto_notify_departments": True,
        },
        "project": {
            "name": "Cedar Heights",
            "description": "Fictional residential project brief workspace for Alpha.",
        },
    },
    {
        "name": "Beta",
        "slug": "beta",
        "branding_config": {
            "primary_color": "#3B82F6",
            "display_name": "Beta Estates",
        },
        "approval_settings": {
            "require_reviewer_approval": True,
            "auto_notify_departments": True,
        },
        "project": {
            "name": "Maple Court",
            "description": "Fictional residential project brief workspace for Beta.",
        },
    },
]

USERS_SEED = [
    {
        "org_slug": "alpha",
        "full_name": "Alpha Designer",
        "email": "designer@alpha.test",
        "role": UserRole.DESIGNER.value,
        "department": Department.DESIGN.value,
    },
    {
        "org_slug": "alpha",
        "full_name": "Alpha Reviewer",
        "email": "reviewer@alpha.test",
        "role": UserRole.REVIEWER.value,
        "department": Department.DESIGN.value,
    },
    {
        "org_slug": "alpha",
        "full_name": "Alpha Marketing",
        "email": "marketing@alpha.test",
        "role": UserRole.MARKETING.value,
        "department": Department.MARKETING.value,
    },
    {
        "org_slug": "beta",
        "full_name": "Beta Reviewer",
        "email": "reviewer@beta.test",
        "role": UserRole.REVIEWER.value,
        "department": Department.DESIGN.value,
    },
]


def seed_database(db: Session, seed_password: str) -> None:
    if not seed_password:
        raise RuntimeError(
            "SEED_USER_PASSWORD is empty. Configure it in backend/.env before seeding."
        )

    org_map: dict[str, Organisation] = {}

    for org_data in ORGANISATIONS_SEED:
        org = db.scalar(
            select(Organisation).where(Organisation.slug == org_data["slug"])
        )
        if org is None:
            org = Organisation(
                name=org_data["name"],
                slug=org_data["slug"],
                branding_config=org_data["branding_config"],
                approval_settings=org_data["approval_settings"],
            )
            db.add(org)
            db.flush()
            print(f"Created organisation: {org.name} ({org.slug})")
        else:
            print(f"Organisation already exists: {org.name} ({org.slug})")

        org_map[org.slug] = org

        proj_data = org_data["project"]
        project = db.scalar(
            select(Project).where(
                Project.organisation_id == org.id,
                Project.name == proj_data["name"],
            )
        )
        if project is None:
            project = Project(
                organisation_id=org.id,
                name=proj_data["name"],
                description=proj_data["description"],
            )
            db.add(project)
            db.flush()
            print(f"Created project: {project.name} ({org.name})")
        else:
            print(f"Project already exists: {project.name} ({org.name})")

    for user_data in USERS_SEED:
        email = user_data["email"].lower()
        existing_user = db.scalar(select(User).where(User.email == email))
        if existing_user is None:
            org = org_map[user_data["org_slug"]]
            user = User(
                organisation_id=org.id,
                full_name=user_data["full_name"],
                email=email,
                password_hash=hash_password(seed_password),
                role=user_data["role"],
                department=user_data["department"],
                is_active=True,
            )
            db.add(user)
            print(f"Created user: {user.email} ({user.role}, {org.name})")
        else:
            print(f"User already exists: {existing_user.email}")

    db.commit()


def main() -> None:
    settings = get_settings()
    get_engine()
    with SessionLocal() as db:
        seed_database(db, settings.SEED_USER_PASSWORD)
    print("Seeding completed successfully.")


if __name__ == "__main__":
    main()
