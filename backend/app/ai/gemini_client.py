"""Small async wrapper for Gemini's current Python SDK."""

import asyncio
import json
import logging
import time
from contextlib import suppress
from typing import Any

from app.core.config import settings

logger = logging.getLogger(__name__)

try:
    from google import genai
    from google.genai import types

    HAS_GENAI = True
except ImportError:
    genai = None  # type: ignore[assignment]
    types = None  # type: ignore[assignment]
    HAS_GENAI = False


class GeminiClient:
    """Call Gemini with a bounded timeout and JSON response schema."""

    _PLACEHOLDER_KEYS = {
        "your-gemini-api-key-here",
        "your-gemini-api-key",
        "test-gemini-key",
    }

    @staticmethod
    def configured() -> bool:
        api_key = settings.GEMINI_API_KEY.strip()
        return bool(
            HAS_GENAI
            and api_key
            and api_key.casefold() not in GeminiClient._PLACEHOLDER_KEYS
            and settings.GEMINI_MODEL.strip()
        )

    async def generate_json(
        self,
        prompt: str,
        response_schema: dict[str, Any],
        max_output_tokens: int = 8192,
        *,
        json_schema: bool = False,
        image_bytes: bytes | None = None,
        mime_type: str = "image/png",
        thinking_level: str | None = None,
        stream: bool = False,
    ) -> dict[str, Any]:
        if not self.configured() or genai is None or types is None:
            raise RuntimeError("Gemini is not configured")

        timeout = settings.GEMINI_TIMEOUT_SECONDS
        started = time.perf_counter()
        client = genai.Client(
            api_key=settings.GEMINI_API_KEY.strip(),
            http_options=types.HttpOptions(
                timeout=timeout * 1000,
                retry_options=types.HttpRetryOptions(
                    attempts=2,
                    initial_delay=0.25,
                    max_delay=0.5,
                    http_status_codes=[500, 502, 503, 504],
                ),
            ),
        ).aio
        try:
            request_args = {
                "model": settings.GEMINI_MODEL.strip(),
                "contents": ([types.Part.from_bytes(data=image_bytes, mime_type=mime_type), prompt]
                             if image_bytes is not None else prompt),
                "config": types.GenerateContentConfig(
                    response_mime_type="application/json",
                    **({"response_json_schema": response_schema} if json_schema
                       else {"response_schema": response_schema}),
                    automatic_function_calling=types.AutomaticFunctionCallingConfig(disable=True),
                    temperature=0.2,
                    max_output_tokens=max_output_tokens,
                    **({"thinking_config": types.ThinkingConfig(thinking_level=thinking_level)}
                       if thinking_level is not None else {}),
                ),
            }

            async def read_response():
                if not stream:
                    response = await client.models.generate_content(**request_args)
                    return response.text, getattr(response, "usage_metadata", None), None
                chunks, usage, first_text_ms = [], None, None
                responses = await client.models.generate_content_stream(**request_args)
                try:
                    async for response in responses:
                        text = response.text
                        if text:
                            if first_text_ms is None:
                                first_text_ms = (time.perf_counter() - started) * 1000
                            chunks.append(text)
                        if getattr(response, "usage_metadata", None) is not None:
                            usage = response.usage_metadata
                finally:
                    with suppress(Exception):
                        await responses.aclose()
                return "".join(chunks), usage, first_text_ms

            response_text, usage, first_text_ms = await asyncio.wait_for(read_response(), timeout=timeout)
            if not response_text:
                raise ValueError("Gemini returned an empty response")
            parsed = json.loads(response_text)
            if not isinstance(parsed, dict):
                raise ValueError("Gemini response must be a JSON object")
            logger.info("gemini_request model=%s elapsed_ms=%.1f first_text_ms=%s input_tokens=%s output_tokens=%s thought_tokens=%s",
                        settings.GEMINI_MODEL, (time.perf_counter() - started) * 1000, first_text_ms,
                        getattr(usage, "prompt_token_count", None),
                        getattr(usage, "candidates_token_count", None),
                        getattr(usage, "thoughts_token_count", None))
            return parsed
        finally:
            # A transport cleanup error must not hide the model result/error.
            with suppress(Exception):
                await client.aclose()


gemini_client = GeminiClient()
