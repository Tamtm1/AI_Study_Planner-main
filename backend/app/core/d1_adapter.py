"""HTTP client for the private, fixed-command D1 Worker adapter."""
import logging
import time

import httpx
from fastapi import HTTPException

from app.core.config import settings

logger = logging.getLogger(__name__)
OBSERVED_COMMANDS = frozenset({
    "/internal/schedules/school/import",
    "/internal/plans/create", "/internal/plans/regenerate",
    "/internal/tasks/complete", "/internal/auth/session/rotate",
})


class D1Adapter:
    async def call(self, path: str, payload: dict | None = None, method: str = "POST") -> dict:
        if not settings.D1_ADAPTER_URL or not settings.D1_ADAPTER_SECRET:
            raise HTTPException(status_code=503, detail="D1 adapter is not configured")
        started = time.perf_counter()
        try:
            async with httpx.AsyncClient(timeout=8.0) as client:
                response = await client.request(
                    method,
                    settings.D1_ADAPTER_URL.rstrip("/") + path,
                    json=payload,
                    headers={"x-gateway-secret": settings.D1_ADAPTER_SECRET},
                )
        except httpx.HTTPError as exc:
            logger.warning("d1_adapter command=%s outcome=transport_error elapsed_ms=%.1f",
                           path, (time.perf_counter() - started) * 1000)
            raise HTTPException(status_code=503, detail="D1 adapter unavailable") from exc
        elapsed_ms = (time.perf_counter() - started) * 1000
        if response.status_code >= 500:
            logger.warning("d1_adapter command=%s status=%s elapsed_ms=%.1f", path, response.status_code, elapsed_ms)
        elif path in OBSERVED_COMMANDS:
            logger.info("d1_adapter command=%s status=%s elapsed_ms=%.1f", path, response.status_code, elapsed_ms)
        try:
            data = response.json()
        except ValueError as exc:
            logger.warning("d1_adapter command=%s outcome=invalid_json elapsed_ms=%.1f", path, elapsed_ms)
            raise HTTPException(status_code=503, detail="Invalid D1 adapter response") from exc
        if not isinstance(data, dict):
            logger.warning("d1_adapter command=%s outcome=invalid_shape elapsed_ms=%.1f", path, elapsed_ms)
            raise HTTPException(status_code=503, detail="Invalid D1 adapter response")
        if response.status_code >= 400:
            if response.status_code in (400, 422):
                raise HTTPException(status_code=response.status_code, detail=data.get("error", "Invalid input"))
            if response.status_code == 401:
                if data.get("error") == "unauthorized":
                    logger.error("d1_adapter command=%s outcome=gateway_auth_rejected elapsed_ms=%.1f",
                                 path, elapsed_ms)
                    raise HTTPException(status_code=503, detail="D1 adapter authentication failed")
                raise HTTPException(status_code=401, detail="Invalid or expired session")
            if response.status_code == 404:
                raise HTTPException(status_code=404, detail="Not found")
            if response.status_code == 403:
                raise HTTPException(status_code=403, detail="Access denied")
            if response.status_code == 409:
                raise HTTPException(status_code=409, detail=data.get("error", "Conflict"))
            if response.status_code == 429:
                delay = data.get("retry_after", 900)
                delay = delay if isinstance(delay, int) and 1 <= delay <= 900 else 900
                raise HTTPException(status_code=429, detail="AUTH_RATE_LIMITED", headers={"Retry-After": str(delay)})
            raise HTTPException(status_code=503, detail="D1 adapter error")
        return data


d1_adapter = D1Adapter()
