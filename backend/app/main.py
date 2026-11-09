"""
FastAPI Application Factory — AI-driven Personalization System
C2SE.20 — Duy Tan University
"""
import logging
import time
import uuid
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text

from app.api.v1.router import api_router
from app.core.config import settings
from app.core.d1_adapter import d1_adapter
from app.core.database import AsyncSessionLocal, engine
from app.models import Base

logger = logging.getLogger(__name__)


def configure_application_logging() -> None:
    app_logger = logging.getLogger("app")
    if not app_logger.handlers:
        handler = logging.StreamHandler()
        handler.setFormatter(logging.Formatter("%(levelname)s %(name)s %(message)s"))
        app_logger.addHandler(handler)
    app_logger.setLevel(logging.INFO)
    app_logger.propagate = settings.ENVIRONMENT == "test"


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Lifecycle event: auto-create database tables on startup."""
    if settings.DATA_BACKEND == "sqlite":
        try:
            if engine is None:
                raise RuntimeError("SQLite engine is not configured")
            async with engine.begin() as conn:
                await conn.run_sync(Base.metadata.create_all)
        except Exception as e:
            print(f"[Warning] Could not initialize DB tables on startup: {e}")
    yield
    if engine is not None:
        await engine.dispose()


def create_application() -> FastAPI:
    configure_application_logging()
    application = FastAPI(
        title=settings.APP_NAME,
        description="AI-driven Personalization System for Out-of-Class Study Planning for Middle School Students",
        version="1.0.0",
        docs_url="/docs",
        redoc_url="/redoc",
        openapi_url="/openapi.json",
        lifespan=lifespan,
    )

    # CORS — allow Cloudflare Pages + local dev
    application.add_middleware(
        CORSMiddleware,
        allow_origins=settings.CORS_ORIGINS,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @application.exception_handler(RequestValidationError)
    async def invalid_request(_: Request, exc: RequestValidationError):
        # Pydantic includes raw input in errors, including passwords and personal data.
        return JSONResponse(status_code=422, content={"detail": [
            {"loc": list(error["loc"]), "type": error["type"], "msg": error["msg"]}
            for error in exc.errors()
        ]})

    @application.middleware("http")
    async def request_tracking(request: Request, call_next):
        request_id = str(uuid.uuid4())
        request.state.request_id = request_id
        started = time.perf_counter()
        response = await call_next(request)
        response.headers["X-Request-ID"] = request_id
        route = request.scope.get("route")
        if route is not None and route.name in {"generate_plan", "regenerate_plan", "complete_task", "refresh"}:
            logger.info("user_action request_id=%s route=%s status=%s elapsed_ms=%.1f",
                        request_id, route.name, response.status_code,
                        (time.perf_counter() - started) * 1000)
        return response

    # Include API router
    application.include_router(api_router, prefix="/api/v1")

    @application.get("/health", tags=["Health"])
    @application.get("/api/v1/health", tags=["Health"])
    async def health_check():
        return {
            "status": "ok",
            "app": settings.APP_NAME,
            "environment": settings.ENVIRONMENT,
        }

    @application.get("/ready", tags=["Health"])
    @application.get("/api/v1/ready", tags=["Health"])
    async def readiness_check():
        try:
            if settings.DATA_BACKEND == "d1":
                await d1_adapter.call("/health", method="GET")
            else:
                if AsyncSessionLocal is None:
                    raise RuntimeError("SQLite session factory is not configured")
                async with AsyncSessionLocal() as session:
                    await session.execute(text("SELECT 1"))
        except Exception as exc:
            raise HTTPException(
                status_code=503,
                detail={"code": "DATA_UNAVAILABLE", "message": "Data backend unavailable"},
            ) from exc

        return {
            "status": "ready",
            "app": settings.APP_NAME,
            "database": "connected",
            "environment": settings.ENVIRONMENT,
        }

    return application


app = create_application()
