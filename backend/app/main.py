from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from app.core.config import settings
from app.core.exceptions import AppException, app_exception_handler
from app.modules.admin.router import router as admin_router
from app.modules.auth.router import router as auth_router
from app.modules.categories.router import router as categories_router
from app.modules.collections.router import router as collections_router
from app.modules.community.router import router as community_router
from app.modules.districts.router import router as districts_router
from app.modules.favorites.router import router as favorites_router
from app.modules.places.router import router as places_router
from app.modules.reports.router import router as reports_router
from app.modules.reviews.router import router as reviews_router
from app.modules.routes.router import router as routes_router
from app.modules.users.router import router as users_router


def create_app() -> FastAPI:
    app = FastAPI(
        title=settings.APP_NAME,
        description="API REST para HiddenLima — Descubre lo que Lima esconde.",
        version="0.1.0",
        openapi_url=f"{settings.API_V1_PREFIX}/openapi.json",
        docs_url=f"{settings.API_V1_PREFIX}/docs",
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.add_exception_handler(AppException, app_exception_handler)

    @app.get("/health", tags=["Health"])
    def health_check():
        return {"status": "ok", "app": settings.APP_NAME}

    app.include_router(auth_router, prefix=settings.API_V1_PREFIX)
    app.include_router(users_router, prefix=settings.API_V1_PREFIX)
    app.include_router(categories_router, prefix=settings.API_V1_PREFIX)
    app.include_router(districts_router, prefix=settings.API_V1_PREFIX)
    app.include_router(places_router, prefix=settings.API_V1_PREFIX)
    app.include_router(favorites_router, prefix=settings.API_V1_PREFIX)
    app.include_router(collections_router, prefix=settings.API_V1_PREFIX)
    app.include_router(routes_router, prefix=settings.API_V1_PREFIX)
    app.include_router(reviews_router, prefix=settings.API_V1_PREFIX)
    app.include_router(community_router, prefix=settings.API_V1_PREFIX)
    app.include_router(reports_router, prefix=settings.API_V1_PREFIX)
    app.include_router(admin_router, prefix=settings.API_V1_PREFIX)

    base_dir = Path(__file__).resolve().parents[1]
    uploads_dir = base_dir / "uploads"
    uploads_dir.mkdir(parents=True, exist_ok=True)
    app.mount("/uploads", StaticFiles(directory=str(uploads_dir)), name="uploads")

    admin_ui_dir = base_dir / "static" / "admin"
    admin_ui_dir.mkdir(parents=True, exist_ok=True)
    app.mount("/admin-ui", StaticFiles(directory=str(admin_ui_dir), html=True), name="admin-ui")

    return app


app = create_app()
