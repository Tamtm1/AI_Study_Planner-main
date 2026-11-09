"""Student profile operations backed by the private D1 adapter."""
import secrets
import uuid

from app.core.d1_adapter import d1_adapter
from app.core.security import hash_password
from app.schemas.student import (
    StudentAccountCreate,
    StudentAccountRead,
    StudentAccountReset,
    StudentCreate,
    StudentRead,
    StudentUpdate,
)


class StudentService:
    @staticmethod
    def _read(data: dict) -> dict:
        return StudentRead.model_validate(data).model_dump(mode="json")

    async def create(self, parent_id: str, payload: StudentCreate) -> dict:
        student_id = str(uuid.uuid4())
        await d1_adapter.call("/internal/students/create", {
            "id": student_id,
            "user_id": str(uuid.uuid4()),
            "link_id": str(uuid.uuid4()),
            "actor_id": parent_id,
            "hashed_password": hash_password(secrets.token_urlsafe(48)),
            **payload.model_dump(mode="json"),
        })
        return await self.get(student_id, parent_id)

    async def list(self, parent_id: str) -> list[dict]:
        data = await d1_adapter.call("/internal/students/list", {"actor_id": parent_id})
        return [self._read(row) for row in data["students"]]

    async def get(self, student_id: str, actor_id: str) -> dict:
        return self._read(await d1_adapter.call("/internal/students/get", {"id": student_id, "actor_id": actor_id}))

    async def get_own(self, user_id: str) -> dict:
        return self._read(await d1_adapter.call("/internal/students/get-by-user", {"actor_id": user_id}))

    async def update(self, student_id: str, parent_id: str, payload: StudentUpdate) -> dict:
        current = await self.get(student_id, parent_id)
        merged = {key: current[key] for key in ("full_name", "grade", "timezone", "school_name")}
        merged.update(payload.model_dump(exclude_unset=True))
        normalized = StudentCreate.model_validate(merged)
        await d1_adapter.call("/internal/students/update", {
            "id": student_id, "actor_id": parent_id, **normalized.model_dump(mode="json"),
        })
        return await self.get(student_id, parent_id)

    async def archive(self, student_id: str, parent_id: str) -> None:
        await d1_adapter.call("/internal/students/archive", {"id": student_id, "actor_id": parent_id})

    async def provision_account(self, student_id: str, parent_id: str, payload: StudentAccountCreate) -> None:
        await d1_adapter.call("/internal/students/provision-account", {
            "id": student_id,
            "actor_id": parent_id,
            "email": str(payload.email).strip().lower(),
            "hashed_password": hash_password(payload.password),
        })

    async def account(self, student_id: str, parent_id: str) -> dict:
        data = await d1_adapter.call("/internal/students/account", {
            "id": student_id, "actor_id": parent_id,
        })
        return StudentAccountRead.model_validate(data).model_dump(mode="json")

    async def reset_password(self, student_id: str, parent_id: str, payload: StudentAccountReset) -> None:
        await d1_adapter.call("/internal/students/reset-password", {
            "id": student_id, "actor_id": parent_id,
            "hashed_password": hash_password(payload.password),
        })
