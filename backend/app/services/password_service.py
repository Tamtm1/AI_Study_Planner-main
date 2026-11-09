"""Single-use password recovery and authenticated changes on D1."""

import asyncio
import hashlib
import logging
import os
import secrets
import smtplib
import ssl
import time
import uuid
from email.message import EmailMessage
from pathlib import Path

from fastapi import HTTPException

from app.core.config import settings
from app.core.d1_adapter import d1_adapter
from app.core.security import hash_password, verify_password

logger = logging.getLogger(__name__)


def _deliver(email: str, link: str) -> None:
    if settings.MAIL_BACKEND == "disabled":
        raise RuntimeError("Email delivery is disabled")
    message = EmailMessage()
    message["From"] = settings.MAIL_FROM
    message["To"] = email
    message["Subject"] = "Đặt lại mật khẩu StudyPlanner"
    message.set_content(
        f"Mở liên kết sau để đặt lại mật khẩu tài khoản phụ huynh:\n\n{link}\n\n"
        f"Liên kết chỉ dùng một lần và hết hạn sau {settings.PASSWORD_RESET_MINUTES} phút. "
        "Nếu bạn không yêu cầu, hãy bỏ qua email này."
    )
    if settings.MAIL_BACKEND == "file":
        if settings.ENVIRONMENT not in {"development", "test"}:
            raise RuntimeError("File email delivery is only available locally")
        folder = Path(settings.MAIL_OUTBOX_DIR)
        if not folder.is_absolute():
            folder = Path(__file__).resolve().parents[2] / folder
        folder.mkdir(mode=0o700, parents=True, exist_ok=True)
        path = folder / f"{uuid.uuid4()}.eml"
        descriptor = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
        with os.fdopen(descriptor, "wb") as file:
            file.write(message.as_bytes())
        return
    with smtplib.SMTP(settings.SMTP_HOST, settings.SMTP_PORT, timeout=10) as smtp:
        smtp.ehlo()
        if settings.SMTP_STARTTLS:
            smtp.starttls(context=ssl.create_default_context())
            smtp.ehlo()
        if settings.SMTP_USERNAME:
            smtp.login(settings.SMTP_USERNAME, settings.SMTP_PASSWORD)
        smtp.send_message(message)


class PasswordService:
    async def forgot(self, email: str) -> None:
        if settings.MAIL_BACKEND == "disabled":
            raise HTTPException(status_code=503, detail="Password recovery by email is disabled")
        try:
            user = await d1_adapter.call("/internal/users/by-email", {"email": email.strip().lower()})
        except HTTPException as exc:
            if exc.status_code == 404:
                return
            raise
        if user["role"] != "parent" or not user["is_active"]:
            return
        token = secrets.token_urlsafe(32)
        await d1_adapter.call("/internal/auth/password/create-reset", {
            "id": str(uuid.uuid4()), "user_id": user["id"],
            "token_hash": hashlib.sha256(token.encode()).hexdigest(),
            "expires_at": int(time.time()) + settings.PASSWORD_RESET_MINUTES * 60,
        })
        link = f"{settings.FRONTEND_URL.rstrip('/')}/reset-password#token={token}"
        try:
            await asyncio.to_thread(_deliver, user["email"], link)
        except Exception:
            # Keep the public response identical; logs never contain recipient/link/token.
            logger.error("password_recovery delivery=failed backend=%s", settings.MAIL_BACKEND)

    async def reset(self, token: str, new_password: str) -> None:
        await d1_adapter.call("/internal/auth/password/reset", {
            "token_hash": hashlib.sha256(token.encode()).hexdigest(), "hashed_password": hash_password(new_password),
        })

    async def change(self, user_id: str, email: str, current_password: str, new_password: str) -> None:
        user = await d1_adapter.call("/internal/users/by-email", {"email": email})
        if user["id"] != user_id or not verify_password(current_password, user["hashed_password"]):
            raise HTTPException(status_code=400, detail="Incorrect current password")
        if verify_password(new_password, user["hashed_password"]):
            raise HTTPException(status_code=422, detail="New password must differ from the current password")
        await d1_adapter.call("/internal/auth/password/change", {
            "actor_id": user_id, "expected_hash": user["hashed_password"], "hashed_password": hash_password(new_password),
        })
