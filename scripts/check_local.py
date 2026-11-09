"""Local checks: `python3 scripts/check_local.py all` (default), quick, or linux.

Linux mode builds the same Dockerfile as CI and uses fresh disposable D1 data.
No .env, application services, repository Git hooks or production data are changed.
"""

import argparse
import os
import shutil
import subprocess
import sys
import tempfile
import uuid
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PROJECTS = ("desktop-chromium", "mobile-chromium", "desktop-firefox", "desktop-webkit", "mobile-webkit")
ACTIONLINT_IMAGE = "rhysd/actionlint@sha256:b1934ee5f1c509618f2508e6eb47ee0d3520686341fec936f3b79331f9315667"


def check_workflows() -> None:
    print("\n[check] Validate GitHub Actions workflows", flush=True)
    subprocess.run([
        "docker", "run", "--rm", "--network=none", "--mount",
        f"type=bind,src={ROOT / '.github/workflows'},dst=/work/.github/workflows,readonly",
        "--workdir", "/work", ACTIONLINT_IMAGE, "-no-color", "-shellcheck=", "-pyflakes=",
        ".github/workflows/backend.yml", ".github/workflows/frontend.yml",
        ".github/workflows/acceptance.yml", ".github/workflows/deploy-pages.yml",
        ".github/workflows/frontend-checks.yml",
    ], check=True)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("mode", nargs="?", default="all", choices=("all", "quick", "linux", "workflows"))
    parser.add_argument("--project", choices=PROJECTS)
    parser.add_argument("--grep")
    parser.add_argument("--repeat", type=int, default=1)
    parser.add_argument("--output", type=Path)
    args = parser.parse_args()
    if args.repeat < 1:
        parser.error("--repeat must be positive")
    keeper = None
    if args.mode in {"all", "linux"} and sys.platform == "darwin" and shutil.which("caffeinate"):
        keeper = subprocess.Popen(["caffeinate", "-dimsu", "-w", str(os.getpid())], stdin=subprocess.DEVNULL)
    try:
        if args.mode == "quick":
            python = ROOT / "backend/.venv/bin/python"
            executable = str(python) if python.is_file() else sys.executable
            environment = {**os.environ, "DATA_BACKEND": "sqlite", "DATABASE_URL": "sqlite+aiosqlite:///:memory:",
                           "ENVIRONMENT": "test", "GEMINI_API_KEY": "",
                           "LEARNING_ENGINE_ENABLED": "false", "LEARNING_CONTENT_PREVIEW": "false",
                           "LEARNING_TUTOR_ENABLED": "false", "LEARNING_AUTHORING_ENABLED": "false",
                           "SECRET_KEY": "local-quality-check-not-a-production-key", "APP_DEBUG": "false", "PYTHONPATH": str(ROOT / "backend")}
            commands = [
                (ROOT / "backend", [executable, "-m", "ruff", "check", "app/", "tests/", "../scripts/"]),
                (ROOT, ["npm", "--prefix", "frontend", "run", "lint"]),
                (ROOT, [executable, "-m", "pytest", "backend/tests", "-q"]),
                (ROOT, ["npm", "--prefix", "cloudflare/d1-adapter", "test"]),
                (ROOT, ["npm", "--prefix", "frontend", "run", "test:unit"]),
                (ROOT, ["npm", "--prefix", "frontend", "run", "build"]),
            ]
            for directory, command in commands:
                print(f"\n[check] {' '.join(command)}", flush=True)
                subprocess.run(command, cwd=directory, env=environment, check=True)
            return 0
        subprocess.run(["docker", "info"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True, timeout=10)
        check_workflows()
        if args.mode == "workflows":
            return 0
        image = "ai-study-planner-e2e:local"
        subprocess.run(["docker", "build", "-f", "frontend/Dockerfile.e2e", "-t", image, "."], cwd=ROOT, check=True)
        output = args.output.resolve() if args.output else Path(tempfile.mkdtemp(prefix="studyplanner-linux-results-"))
        output.mkdir(parents=True, exist_ok=True)
        container = f"studyplanner-check-{uuid.uuid4().hex[:12]}"
        command = ["docker", "run", "--rm", "--init", "--shm-size=1g", "--name", container,
                   "--mount", f"type=bind,src={output},dst=/artifacts", image, "--repeat", str(args.repeat)]
        if args.mode == "all":
            command.append("--quality")
        if args.project:
            command += ["--project", args.project]
        if args.grep:
            command += ["--grep", args.grep]
        try:
            result = subprocess.run(command, cwd=ROOT, check=False)
            return result.returncode
        finally:
            # This UUID belongs to this invocation; never stop other containers.
            subprocess.run(["docker", "rm", "--force", container], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=15, check=False)
            print(f"\nLocal browser artifacts: {output}", flush=True)
    except FileNotFoundError as error:
        print(f"Missing executable: {error.filename}. Install project dependencies and Docker Desktop.", file=sys.stderr)
    except subprocess.TimeoutExpired:
        print("Docker did not respond in time. Start Docker Desktop and try again.", file=sys.stderr)
    except subprocess.CalledProcessError as error:
        message = f"Check failed (exit {error.returncode}). See the preceding output."
        if error.cmd[:2] == ["docker", "info"]:
            message += " Start Docker Desktop before running Linux checks."
        print(message, file=sys.stderr)
        return error.returncode
    except KeyboardInterrupt:
        return 130
    finally:
        if keeper is not None:
            keeper.terminate()
            keeper.wait(timeout=5)
    return 1


if __name__ == "__main__":
    raise SystemExit(main())
