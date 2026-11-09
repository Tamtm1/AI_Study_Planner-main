"""Share authentication request budgets through D1 across FastAPI instances."""

import hashlib
import hmac
import json
from typing import Literal

from fastapi import Request

from app.core.config import settings
from app.core.d1_adapter import d1_adapter


async def limit_auth_attempt(request: Request, kind: Literal["login", "register", "forgot", "reset", "change"], email: str) -> None:
    if settings.DATA_BACKEND != "d1":
        return
    # Use only the server-observed peer; arbitrary forwarded headers are not trusted.
    peer = request.client.host if request.client else "unknown"
    values = [kind, peer, email.strip().lower() if kind == "login" else ""]
    key = hmac.new(settings.SECRET_KEY.encode(), json.dumps(values).encode(), hashlib.sha256).hexdigest()
    await d1_adapter.call("/internal/auth/attempt", {"kind": kind, "bucket_key": key})
