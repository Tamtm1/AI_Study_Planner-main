"""Forward fixed, authenticated learning commands to the transactional D1 Worker."""

from app.core.config import settings
from app.core.d1_adapter import d1_adapter


async def learning_command(command: str, actor_id: str, **payload) -> dict:
    return await d1_adapter.call(f"/internal/learning/{command}", {
        **payload, "actor_id": actor_id,
        "content_preview": settings.LEARNING_CONTENT_PREVIEW
        and settings.ENVIRONMENT in {"development", "test"},
    })
