"""Authentication via the D1 adapter; no local database writes."""
import uuid

from fastapi import HTTPException
from jose import JWTError

from app.core.d1_adapter import d1_adapter
from app.core.security import (
    create_access_token,
    create_refresh_token,
    decode_token,
    hash_password,
    hash_refresh_token,
    verify_password,
)
from app.schemas.auth import LoginRequest, RegisterRequest, TokenResponse


class D1AuthService:
    async def _issue_tokens(self, user_id: str, expected_version: int | None = None) -> TokenResponse:
        user = await d1_adapter.call("/internal/users/by-id", {"id": user_id})
        version = user["auth_version"]
        if expected_version is not None and version != expected_version:
            raise HTTPException(status_code=401, detail="Credentials changed; sign in again")
        refresh = create_refresh_token(user_id, auth_version=version)
        claims = decode_token(refresh)
        await d1_adapter.call("/internal/auth/session/create", {
            "id": claims["jti"],
            "user_id": user_id,
            "token_hash": hash_refresh_token(refresh),
            "expires_at": claims["exp"],
            "auth_version": version,
        })
        return TokenResponse(access_token=create_access_token(user_id, auth_version=version), refresh_token=refresh)

    @staticmethod
    def _refresh_claims(token: str) -> dict:
        try:
            claims = decode_token(token)
            if claims.get("type") != "refresh" or not claims.get("jti") or not claims.get("sub"):
                raise ValueError("Wrong token type")
            uuid.UUID(claims["sub"])
            uuid.UUID(claims["jti"])
            return claims
        except (JWTError, ValueError, KeyError) as exc:
            raise HTTPException(status_code=401, detail="Invalid or expired refresh token") from exc

    async def register(self, payload: RegisterRequest) -> TokenResponse:
        if payload.role != "parent":
            raise HTTPException(status_code=400, detail="Register a parent account; student accounts are created by a parent")
        user_id = str(uuid.uuid4())
        await d1_adapter.call("/internal/users/register", {
            "id": user_id,
            "profile_id": str(uuid.uuid4()),
            "email": str(payload.email).strip().lower(),
            "hashed_password": hash_password(payload.password),
            "full_name": payload.full_name.strip(),
            "role": payload.role,
        })
        return await self._issue_tokens(user_id)

    async def login(self, payload: LoginRequest) -> TokenResponse:
        try:
            user = await d1_adapter.call("/internal/users/by-email", {"email": str(payload.email).strip().lower()})
        except HTTPException as exc:
            if exc.status_code == 404:
                raise HTTPException(status_code=401, detail="Incorrect email or password") from exc
            raise
        if not verify_password(payload.password, user["hashed_password"]):
            raise HTTPException(status_code=401, detail="Incorrect email or password")
        if not user["is_active"]:
            raise HTTPException(status_code=403, detail="Account is deactivated")
        return await self._issue_tokens(user["id"], expected_version=user["auth_version"])

    async def refresh(self, refresh_token: str) -> TokenResponse:
        old = self._refresh_claims(refresh_token)
        version = old.get("ver", 0)
        new_refresh = create_refresh_token(old["sub"], auth_version=version)
        new = decode_token(new_refresh)
        await d1_adapter.call("/internal/auth/session/rotate", {
            "old_id": old["jti"],
            "old_hash": hash_refresh_token(refresh_token),
            "new_id": new["jti"],
            "new_hash": hash_refresh_token(new_refresh),
            "user_id": old["sub"],
            "expires_at": new["exp"],
            "auth_version": version,
        })
        return TokenResponse(access_token=create_access_token(old["sub"], auth_version=version), refresh_token=new_refresh)

    async def logout(self, refresh_token: str) -> None:
        claims = self._refresh_claims(refresh_token)
        await d1_adapter.call("/internal/auth/session/revoke", {
            "id": claims["jti"],
            "user_id": claims["sub"],
            "token_hash": hash_refresh_token(refresh_token),
        })
