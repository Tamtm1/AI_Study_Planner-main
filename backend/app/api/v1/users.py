"""
Users API Router — /api/v1/users
"""
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user, get_db
from app.core.config import settings
from app.core.d1_adapter import d1_adapter
from app.models.user import User
from app.schemas.user import UserRead, UserUpdate
from app.utils.response import ok

router = APIRouter(prefix="/users", tags=["Users"])


@router.get("/me", response_model=dict)
async def get_me(current_user: Annotated[User, Depends(get_current_user)]):
    """Get current authenticated user's profile."""
    return ok(data=UserRead.model_validate(current_user).model_dump())


@router.put("/me", response_model=dict)
async def update_me(
    payload: UserUpdate,
    current_user: Annotated[User, Depends(get_current_user)],
    db: AsyncSession = Depends(get_db),
):
    """Update current user's profile."""
    if settings.DATA_BACKEND == "d1":
        if payload.full_name is None and "full_name" in payload.model_fields_set:
            raise HTTPException(status_code=422, detail="full_name cannot be null")
        updated = await d1_adapter.call("/internal/users/update-profile", {
            "actor_id": str(current_user.id),
            "update_full_name": "full_name" in payload.model_fields_set,
            "full_name": payload.full_name,
            "update_phone": "phone" in payload.model_fields_set,
            "phone": payload.phone,
        })
        return ok(data=UserRead.model_validate(updated).model_dump(mode="json"), message="Profile updated")
    if payload.full_name:
        current_user.full_name = payload.full_name
    if payload.phone is not None:
        current_user.phone = payload.phone
    await db.flush()
    await db.refresh(current_user)
    return ok(data=UserRead.model_validate(current_user).model_dump(), message="Profile updated")
