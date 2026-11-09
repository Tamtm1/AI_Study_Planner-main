"""Export the selected local Learning Engine release into a private seed file."""

import argparse
import os
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_PACK = ROOT / "document/learning-content/packs/local-v2.json"
DEFAULT_REVIEWS = ROOT / "document/learning-content/reviews-v2.json"


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--pack", type=Path, default=DEFAULT_PACK)
    parser.add_argument("--output", type=Path, required=True)
    parser.add_argument("--reviews", type=Path)
    args = parser.parse_args()

    command = [
        sys.executable,
        str(ROOT / "scripts/learning_content.py"),
        "--pack",
        str(args.pack.resolve()),
        "export-sql",
    ]
    preview = os.environ.get("LEARNING_CONTENT_PREVIEW", "false").strip().lower() == "true"
    if preview:
        command.append("--preview")
    else:
        command += ["--reviews", str(args.reviews or (DEFAULT_REVIEWS if args.pack.name == "local-v2.json" else ROOT / "document/learning-content/review-queue.json")), "--approved-only"]
    command += ["--output", str(args.output)]
    args.output.parent.mkdir(parents=True, exist_ok=True)
    result = subprocess.run(command, cwd=ROOT, check=False)
    if result.returncode:
        args.output.unlink(missing_ok=True)
        return result.returncode
    args.output.chmod(0o600)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
