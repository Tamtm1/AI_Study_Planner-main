"""
Auth API Router — /api/v1/auth
"""
from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, Request, Response
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_current_user
from app.core.config import settings
from app.core.database import get_db
from app.models.user import User
from app.schemas.auth import (
    ChangePasswordRequest,
    ForgotPasswordRequest,
    LoginRequest,
    RegisterRequest,
    ResetPasswordRequest,
    TokenResponse,
)
from app.schemas.user import UserRead
from app.services.auth_limits import limit_auth_attempt
from app.services.auth_service import AuthService
from app.services.d1_auth_service import D1AuthService
from app.services.password_service import PasswordService
from app.utils.response import ok

router = APIRouter(prefix="/auth", tags=["Authentication"])
REFRESH_COOKIE = "study_planner_refresh"


def set_refresh_cookie(response: Response, token: str) -> None:
    secure = settings.ENVIRONMENT not in ("development", "test")
    response.set_cookie(
        REFRESH_COOKIE,
        token,
        max_age=settings.REFRESH_TOKEN_EXPIRE_DAYS * 86400,
        path="/api/v1/auth",
        httponly=True,
        secure=secure,
        samesite="none" if secure else "lax",
    )


def refresh_from_request(request: Request) -> str:
    if request.headers.get("origin") not in settings.CORS_ORIGINS:
        raise HTTPException(status_code=403, detail="Origin not allowed")
    token = request.cookies.get(REFRESH_COOKIE)
    if not token:
        raise HTTPException(status_code=401, detail="Refresh token required")
    return token


def public_tokens(tokens: TokenResponse) -> dict[str, str]:
    return {
        "access_token": tokens.access_token,
        "token_type": tokens.token_type,
    }


@router.post("/register", response_model=dict, status_code=201)
async def register(payload: RegisterRequest, request: Request, response: Response, db: AsyncSession = Depends(get_db)):
    """Register new student or parent account."""
    await limit_auth_attempt(request, "register", str(payload.email))
    service = D1AuthService() if settings.DATA_BACKEND == "d1" else AuthService(db)
    tokens = await service.register(payload)
    set_refresh_cookie(response, tokens.refresh_token)
    data = public_tokens(tokens) if settings.DATA_BACKEND == "d1" else tokens.model_dump()
    return ok(data=data, message="Registration successful")


@router.post("/login", response_model=dict)
async def login(payload: LoginRequest, request: Request, response: Response, db: AsyncSession = Depends(get_db)):
    """Login and get JWT tokens."""
    await limit_auth_attempt(request, "login", str(payload.email))
    service = D1AuthService() if settings.DATA_BACKEND == "d1" else AuthService(db)
    tokens = await service.login(payload)
    set_refresh_cookie(response, tokens.refresh_token)
    data = public_tokens(tokens) if settings.DATA_BACKEND == "d1" else tokens.model_dump()
    return ok(data=data, message="Login successful")


@router.post("/refresh", response_model=dict)
async def refresh(request: Request, response: Response):
    if settings.DATA_BACKEND == "d1":
        tokens = await D1AuthService().refresh(refresh_from_request(request))
        set_refresh_cookie(response, tokens.refresh_token)
        return ok(data=public_tokens(tokens), message="Session refreshed")

    # 1. Try reading token from cookie
    token = request.cookies.get(REFRESH_COOKIE)
    # 2. If no cookie, try reading from JSON body
    if not token:
        try:
            body = await request.json()
            if isinstance(body, dict):
                token = body.get("refresh_token")
        except Exception:
            pass
    # 3. If still no token, try reading from Authorization header
    if not token:
        auth_header = request.headers.get("authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header[7:].strip()

    if not token:
        raise HTTPException(status_code=401, detail="Refresh token required")

    from app.core.security import (
        create_access_token,
        create_refresh_token,
        decode_token,
    )
    payload = decode_token(token)
    if not payload or payload.get("type") != "refresh":
        raise HTTPException(status_code=401, detail="Invalid refresh token")
    user_id = payload.get("sub")
    role = payload.get("role", "parent")
    new_access = create_access_token({"sub": user_id, "role": role})
    new_refresh = create_refresh_token({"sub": user_id, "role": role})
    set_refresh_cookie(response, new_refresh)
    return ok(data={"access_token": new_access, "refresh_token": new_refresh, "token_type": "bearer"}, message="Session refreshed")


@router.post("/logout", response_model=dict)
async def logout(request: Request, response: Response):
    response.delete_cookie(REFRESH_COOKIE, path="/")
    response.delete_cookie(REFRESH_COOKIE, path="/api/v1/auth")
    if settings.DATA_BACKEND != "d1":
        return ok(message="Session ended")
    await D1AuthService().logout(refresh_from_request(request))
    return ok(message="Session ended")


@router.get("/me", response_model=dict)
async def me(user: Annotated[User, Depends(get_current_user)]):
    return ok(data=UserRead.model_validate(user).model_dump(mode="json"))


def require_d1_passwords() -> None:
    if settings.DATA_BACKEND != "d1":
        raise HTTPException(status_code=501, detail="Password management requires D1")


@router.post("/forgot-password", status_code=202)
async def forgot_password(payload: ForgotPasswordRequest, request: Request):
    require_d1_passwords()
    await limit_auth_attempt(request, "forgot", str(payload.email))
    await PasswordService().forgot(str(payload.email))
    return ok(message="Nếu email thuộc tài khoản phụ huynh đang hoạt động, liên kết đặt lại mật khẩu sẽ được gửi.")


@router.post("/reset-password")
async def reset_password(payload: ResetPasswordRequest, request: Request, response: Response):
    require_d1_passwords()
    await limit_auth_attempt(request, "reset", "")
    await PasswordService().reset(payload.token, payload.new_password)
    response.delete_cookie(REFRESH_COOKIE, path="/api/v1/auth")
    return ok(message="Đã đặt lại mật khẩu. Vui lòng đăng nhập lại.")


@router.post("/change-password")
async def change_password(payload: ChangePasswordRequest, request: Request, response: Response,
                          user: Annotated[User, Depends(get_current_user)], db: AsyncSession = Depends(get_db)):
    if settings.DATA_BACKEND != "d1":
        from sqlalchemy import select

        from app.core.security import hash_password, verify_password
        from app.models.user import User as UserModel
        stmt = select(UserModel).where(UserModel.id == user.id)
        res = await db.execute(stmt)
        u = res.scalar_one_or_none()
        if not u or not verify_password(payload.current_password, u.hashed_password):
            raise HTTPException(status_code=400, detail="Mật khẩu hiện tại không đúng")
        u.hashed_password = hash_password(payload.new_password)
        await db.commit()
        response.delete_cookie(REFRESH_COOKIE, path="/api/v1/auth")
        return ok(message="Đã đổi mật khẩu. Vui lòng đăng nhập lại trên các thiết bị.")

    await limit_auth_attempt(request, "change", user.email)
    await PasswordService().change(str(user.id), user.email, payload.current_password, payload.new_password)
    response.delete_cookie(REFRESH_COOKIE, path="/api/v1/auth")
    return ok(message="Đã đổi mật khẩu. Vui lòng đăng nhập lại trên các thiết bị.")
