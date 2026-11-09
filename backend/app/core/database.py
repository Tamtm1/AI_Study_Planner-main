"""
Database — SQLAlchemy Async Engine + Session Factory
Used only by the legacy SQLite backend. D1 uses its HTTP adapter.
"""
from typing import AsyncGenerator

from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from app.core.config import settings

engine = None
AsyncSessionLocal = None

# A leftover DATABASE_URL on Render must not load a SQL dialect/driver when
# the application actually uses D1 through the Worker adapter.
if settings.DATA_BACKEND == "sqlite":
    engine_kwargs = {"echo": settings.APP_DEBUG}
    if settings.DATABASE_URL.startswith("sqlite"):
        engine_kwargs["connect_args"] = {"check_same_thread": False}
    else:
        engine_kwargs.update(pool_pre_ping=True, pool_size=10, max_overflow=20)
    engine = create_async_engine(settings.DATABASE_URL, **engine_kwargs)
    AsyncSessionLocal = async_sessionmaker(
        bind=engine,
        class_=AsyncSession,
        expire_on_commit=False,
        autoflush=False,
        autocommit=False,
    )


async def get_db() -> AsyncGenerator[AsyncSession | None, None]:
    """FastAPI dependency — yields async DB session."""
    if settings.DATA_BACKEND == "d1":
        yield None
        return
    if AsyncSessionLocal is None:
        raise RuntimeError("SQLite session factory is not configured")
    async with AsyncSessionLocal() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
        finally:
            await session.close()
