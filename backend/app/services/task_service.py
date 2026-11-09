"""Task reads and state transitions backed by fixed D1 commands."""

from __future__ import annotations

from datetime import datetime, timezone

from app.core.d1_adapter import d1_adapter
from app.schemas.progress import SubjectProgressRead, TopicProgressRead
from app.schemas.tasks import (
    TaskActionRead,
    TaskCompleteRequest,
    TaskRead,
    TaskSkipRequest,
    TaskStartRequest,
)


class TaskService:
    @staticmethod
    def _tasks(rows: list[dict]) -> list[dict]:
        return [TaskRead.model_validate(row).model_dump(mode="json") for row in rows]

    async def list(self, student_id: str, actor_id: str, from_date: str, to_date: str) -> list[dict]:
        result = await d1_adapter.call("/internal/tasks/list", {
            "student_id": student_id, "actor_id": actor_id,
            "from_date": from_date, "to_date": to_date,
        })
        return self._tasks(result["tasks"])

    async def today(self, student_id: str, actor_id: str) -> list[dict]:
        result = await d1_adapter.call("/internal/tasks/today", {
            "student_id": student_id, "actor_id": actor_id,
        })
        return self._tasks(result["tasks"])

    @staticmethod
    def _action(result: dict) -> dict:
        return TaskActionRead.model_validate(result).model_dump(mode="json")

    async def start(self, task_id: str, actor_id: str, payload: TaskStartRequest) -> dict:
        result = await d1_adapter.call("/internal/tasks/start", {
            "task_id": task_id, "actor_id": actor_id, "event_id": str(payload.event_id),
            "event_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        })
        return self._action(result)

    async def complete(self, task_id: str, actor_id: str, payload: TaskCompleteRequest) -> dict:
        result = await d1_adapter.call("/internal/tasks/complete", {
            "task_id": task_id, "actor_id": actor_id, "event_id": str(payload.event_id),
            "completed_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
            **payload.model_dump(exclude={"event_id"}),
        })
        return self._action(result)

    async def skip(self, task_id: str, actor_id: str, payload: TaskSkipRequest) -> dict:
        result = await d1_adapter.call("/internal/tasks/skip", {
            "task_id": task_id, "actor_id": actor_id, "event_id": str(payload.event_id),
            "event_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
            **payload.model_dump(exclude={"event_id"}),
        })
        return self._action(result)

    async def topic_progress(self, student_id: str, actor_id: str) -> list[dict]:
        result = await d1_adapter.call("/internal/progress/topics", {
            "student_id": student_id, "actor_id": actor_id,
        })
        return [TopicProgressRead.model_validate(row).model_dump(mode="json") for row in result["topics"]]

    async def subject_progress(self, student_id: str, actor_id: str) -> list[dict]:
        result = await d1_adapter.call("/internal/progress/subjects", {
            "student_id": student_id, "actor_id": actor_id,
        })
        return [SubjectProgressRead.model_validate(row).model_dump(mode="json") for row in result["subjects"]]
