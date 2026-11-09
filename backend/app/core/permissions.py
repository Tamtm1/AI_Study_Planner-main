"""
Role-Based Access Control (RBAC) — Permissions
"""
from enum import Enum
from functools import wraps
from typing import Callable

from fastapi import HTTPException, status


class UserRole(str, Enum):
    STUDENT = "student"
    PARENT = "parent"
    ADMIN = "admin"


def require_roles(*roles: UserRole) -> Callable:
    """Decorator to restrict endpoint access to specific roles."""
    def decorator(func: Callable) -> Callable:
        @wraps(func)
        async def wrapper(*args, **kwargs):
            current_user = kwargs.get("current_user")
            if not current_user or current_user.role not in roles:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail="You do not have permission to access this resource.",
                )
            return await func(*args, **kwargs)
        return wrapper
    return decorator
