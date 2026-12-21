from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.routes.auth import router as auth_router
from app.api.routes.comparisons import comparisons_router
from app.api.routes.dashboard import dashboard_router
from app.api.routes.health import router as health_router
from app.api.routes.projects import documents_router, projects_router
from app.api.routes.reviews import changes_router, notifications_router
from app.core.config import get_settings

settings = get_settings()

app = FastAPI(
    title=settings.APP_NAME,
    description="Multi-tenant, AI-powered project change management platform for real estate design teams.",
    version="0.1.0",
    docs_url="/docs",
    redoc_url="/redoc",
    openapi_url=f"{settings.API_V1_PREFIX}/openapi.json",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health_router, prefix=settings.API_V1_PREFIX)
app.include_router(auth_router, prefix=settings.API_V1_PREFIX)
app.include_router(dashboard_router, prefix=settings.API_V1_PREFIX)
app.include_router(projects_router, prefix=settings.API_V1_PREFIX)
app.include_router(documents_router, prefix=settings.API_V1_PREFIX)
app.include_router(comparisons_router, prefix=settings.API_V1_PREFIX)
app.include_router(changes_router, prefix=settings.API_V1_PREFIX)
app.include_router(notifications_router, prefix=settings.API_V1_PREFIX)


@app.get("/", tags=["Root"], summary="Root status")
def root() -> dict[str, str]:
    return {
        "application": settings.APP_NAME,
        "status": "running",
        "docs": "/docs",
    }
