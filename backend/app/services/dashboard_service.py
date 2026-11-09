"""Read parent and student dashboards through consolidated D1 commands."""

from datetime import date

from app.core.d1_adapter import d1_adapter
from app.schemas.dashboard import ParentDashboardRead, StudentDashboardRead


class DashboardService:
    @staticmethod
    async def student(student_id: str, actor_id: str, week_start: date | None = None) -> dict:
        result = await d1_adapter.call("/internal/dashboard/student", {
            "student_id": student_id,
            "actor_id": actor_id,
            "week_start": week_start.isoformat() if week_start else None,
        })
        return StudentDashboardRead.model_validate(result).model_dump(mode="json")

    @staticmethod
    async def parent(actor_id: str) -> dict:
        result = await d1_adapter.call("/internal/dashboard/parent", {"actor_id": actor_id})
        return ParentDashboardRead.model_validate(result).model_dump(mode="json")
