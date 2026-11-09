import asyncio
from types import SimpleNamespace
from unittest.mock import AsyncMock, patch

import pytest

from app.ai.gemini_client import gemini_client


@pytest.mark.asyncio
async def test_stream_reassembles_json_and_keeps_usage_and_minimal_thinking(caplog):
    usage = SimpleNamespace(prompt_token_count=1243, candidates_token_count=556, thoughts_token_count=None)

    async def chunks():
        yield SimpleNamespace(text='{"class_name":"3', usage_metadata=None)
        yield SimpleNamespace(text='A3","days":[]}', usage_metadata=None)
        yield SimpleNamespace(text=None, usage_metadata=usage)

    transport = SimpleNamespace(models=SimpleNamespace(generate_content_stream=AsyncMock(return_value=chunks())),
                                aclose=AsyncMock())
    with (
        patch.object(gemini_client, "configured", return_value=True),
        patch("app.ai.gemini_client.genai.Client", return_value=SimpleNamespace(aio=transport)),
        caplog.at_level("INFO", logger="app.ai.gemini_client"),
    ):
        result = await gemini_client.generate_json("read image", {"type": "OBJECT"},
                                                  image_bytes=b"image", stream=True, thinking_level="minimal")
    assert result == {"class_name": "3A3", "days": []}
    config = transport.models.generate_content_stream.call_args.kwargs["config"]
    assert config.thinking_config.thinking_level.value == "MINIMAL"
    assert "first_text_ms=None" not in caplog.text
    assert "output_tokens=556" in caplog.text
    transport.aclose.assert_awaited_once()


@pytest.mark.asyncio
@pytest.mark.parametrize("output", ["", '{"days":', "[]"])
async def test_stream_rejects_empty_truncated_or_non_object_json(output):
    async def chunks():
        yield SimpleNamespace(text=output, usage_metadata=None)

    transport = SimpleNamespace(models=SimpleNamespace(generate_content_stream=AsyncMock(return_value=chunks())),
                                aclose=AsyncMock())
    with (
        patch.object(gemini_client, "configured", return_value=True),
        patch("app.ai.gemini_client.genai.Client", return_value=SimpleNamespace(aio=transport)),
    ):
        with pytest.raises(ValueError):
            await gemini_client.generate_json("read image", {"type": "OBJECT"}, stream=True)
    transport.aclose.assert_awaited_once()


@pytest.mark.asyncio
async def test_cancelled_stream_closes_iterator_and_transport():
    started, closed = asyncio.Event(), asyncio.Event()

    async def chunks():
        try:
            yield SimpleNamespace(text='{"days":', usage_metadata=None)
            started.set()
            await asyncio.Event().wait()
        finally:
            closed.set()

    transport = SimpleNamespace(models=SimpleNamespace(generate_content_stream=AsyncMock(return_value=chunks())),
                                aclose=AsyncMock())
    with (
        patch.object(gemini_client, "configured", return_value=True),
        patch("app.ai.gemini_client.genai.Client", return_value=SimpleNamespace(aio=transport)),
    ):
        request = asyncio.create_task(gemini_client.generate_json("read", {"type": "OBJECT"}, stream=True))
        await asyncio.wait_for(started.wait(), timeout=2)
        request.cancel()
        with pytest.raises(asyncio.CancelledError):
            await request
    assert closed.is_set()
    transport.aclose.assert_awaited_once()
