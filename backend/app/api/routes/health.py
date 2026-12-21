from fastapi import APIRouter

from app.core.config import get_settings

router = APIRouter(tags=["Health"])


@router.get("/health", summary="Service health check")
def health_check() -> dict[str, str]:
    settings = get_settings()
    return {
        "status": "healthy",
        "application": settings.APP_NAME,
    }
