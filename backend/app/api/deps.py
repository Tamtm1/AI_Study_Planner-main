"""
FastAPI Dependencies — reusable across all routes
"""
import uuid
from types import SimpleNamespace
from typing import Annotated

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.d1_adapter import d1_adapter
from app.core.database import get_db
from app.core.security import decode_token
from app.models.user import User
from app.repositories.user_repo import UserRepository

bearer_scheme = HTTPBearer()


async def get_current_user(
    credentials: Annotated[HTTPAuthorizationCredentials, Depends(bearer_scheme)],
    db: AsyncSession = Depends(get_db),
) -> User:
    """Decode JWT and return current authenticated user."""
    credentials_exception = HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Could not validate credentials",
        headers={"WWW-Authenticate": "Bearer"},
    )
    try:
        payload = decode_token(credentials.credentials)
        user_id: str = payload.get("sub")
        if user_id is None or payload.get("type") != "access":
            raise credentials_exception
        uuid.UUID(user_id)
    except (JWTError, ValueError):
        raise credentials_exception

    if settings.DATA_BACKEND == "d1":
        try:
            user_data = await d1_adapter.call("/internal/users/by-id", {"id": user_id})
        except HTTPException as exc:
            if exc.status_code == 404:
                raise credentials_exception from exc
            raise
        if not user_data["is_active"] or payload.get("ver", 0) != user_data.get("auth_version", 0):
            raise credentials_exception
        return SimpleNamespace(**user_data)

    user_repo = UserRepository(db)
    user = await user_repo.get_by_id(uuid.UUID(user_id))
    if user is None or not user.is_active:
        raise credentials_exception
    return user


async def get_current_student(
    current_user: Annotated[User, Depends(get_current_user)],
) -> User:
    if current_user.role != "student":
        raise HTTPException(status_code=403, detail="Student access required")
    return current_user


async def get_current_parent(
    current_user: Annotated[User, Depends(get_current_user)],
) -> User:
    if current_user.role != "parent":
        raise HTTPException(status_code=403, detail="Parent access required")
    return current_user


async def get_current_admin(
    current_user: Annotated[User, Depends(get_current_user)],
) -> User:
    if current_user.role != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return current_user
