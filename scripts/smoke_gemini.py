"""Opt-in live Gemini smoke test using synthetic curriculum data only."""

import argparse
import asyncio
import logging
import sys
import uuid
from pathlib import Path

BACKEND = Path(__file__).resolve().parents[1] / "backend"
sys.path.insert(0, str(BACKEND))

from dotenv import load_dotenv  # noqa: E402

# Settings uses a cwd-relative `.env`; make this CLI work when launched from
# either the repository root or the backend directory, like the local runner.
load_dotenv(BACKEND / ".env")

from app.ai.gemini_client import gemini_client  # noqa: E402
from app.core.config import settings  # noqa: E402
from app.services.planner.enrichment import enrich_tasks  # noqa: E402


async def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--live", action="store_true", help="Send one real Gemini request")
    args = parser.parse_args()
    print(f"SDK/key/model configured: {gemini_client.configured()}")
    if not args.live:
        print("No request sent. Pass --live to test the Gemini API.")
        return 0
    if not gemini_client.configured():
        print("Gemini is unavailable. Install requirements and set a valid key/model.")
        return 1

    task = {
        "id": str(uuid.uuid4()),
        "subject_name": "Toán",
        "topic_title": "Phân số",
        "learning_objective": "Cộng hai phân số có cùng mẫu số",
        "planned_minutes": 20,
        "reason_code": "CURRICULUM_ORDER",
        "start": "2026-09-28T19:00:00+07:00",
        "end": "2026-09-28T19:20:00+07:00",
    }
    result = (await enrich_tasks([task]))[0]
    immutable = all(result[key] == value for key, value in task.items())
    print(f"Model: {settings.GEMINI_MODEL}; status: {result['ai_status']}; fixed fields preserved: {immutable}")
    return 0 if result["ai_status"] == "generated" and immutable else 1


if __name__ == "__main__":
    logging.basicConfig(level=logging.WARNING, format="%(levelname)s %(message)s")
    raise SystemExit(asyncio.run(main()))
