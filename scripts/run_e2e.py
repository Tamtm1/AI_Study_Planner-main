"""Run browser acceptance against a fresh D1/API stack, without user configuration.

Used inside frontend/Dockerfile.e2e by both local checks and GitHub Actions.
Every Wrangler operation is local; temporary databases and secrets are discarded.
"""

import argparse
import json
import os
import platform
import secrets
import signal
import subprocess
import sys
import tempfile
import time
import tomllib
from pathlib import Path

from dev_local import stop, wait_until_ready

ROOT = Path(__file__).resolve().parents[1]
FRONTEND = ROOT / "frontend"
WORKER = ROOT / "cloudflare/d1-adapter"
PROJECTS = ("desktop-chromium", "mobile-chromium", "desktop-firefox", "desktop-webkit", "mobile-webkit")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--project", choices=PROJECTS)
    parser.add_argument("--grep")
    parser.add_argument("--repeat", type=int, default=1)
    parser.add_argument("--quality", action="store_true", help="Run lint, unit/integration tests and build in this Linux environment")
    parser.add_argument("--output", type=Path, default=Path("/artifacts"))
    args = parser.parse_args()
    if args.repeat < 1:
        parser.error("--repeat must be positive")
    output = args.output.resolve()
    output.mkdir(parents=True, exist_ok=True)
    processes: list[subprocess.Popen] = []
    started = time.monotonic()
    exit_code = 1
    quality_passed = False
    gateway, signing_key = secrets.token_urlsafe(40), secrets.token_urlsafe(48)

    def terminate(_signal, _frame):
        raise KeyboardInterrupt

    signal.signal(signal.SIGTERM, terminate)
    with tempfile.TemporaryDirectory(prefix="studyplanner-e2e-") as temporary:
        state = Path(temporary)
        environment = {
            **os.environ, "CI": "true", "WRANGLER_SEND_METRICS": "false", "DATA_BACKEND": "d1",
            "D1_ADAPTER_URL": "http://127.0.0.1:8787", "D1_ADAPTER_SECRET": gateway,
            "SECRET_KEY": signing_key, "ENVIRONMENT": "test", "APP_DEBUG": "false", "GEMINI_API_KEY": "",
            "LEARNING_ENGINE_ENABLED": "true", "LEARNING_CONTENT_PREVIEW": "true",
            "LEARNING_TUTOR_ENABLED": "true", "LEARNING_AUTHORING_ENABLED": "true", "MAIL_BACKEND": "file",
            "MAIL_OUTBOX_DIR": str(state / "mail-outbox"), "FRONTEND_URL": "http://127.0.0.1:5173",
            "CORS_ORIGINS": '["http://127.0.0.1:5173"]', "VITE_API_BASE_URL": "http://127.0.0.1:8000",
            "E2E_API_BASE_URL": "http://127.0.0.1:8000", "E2E_BASE_URL": "http://127.0.0.1:5173",
            "E2E_CROSS_BROWSER": "true", "E2E_LIVE_LEARNING": "true", "E2E_SERVER_MODE": "preview",
            "E2E_OUTBOX_DIR": str(state / "mail-outbox"), "E2E_REPORT_PATH": str(output / "results.json"),
        }
        config = state / "wrangler.toml"
        compatibility = tomllib.loads((WORKER / "wrangler.toml").read_text())["compatibility_date"]
        config.write_text(
            f'name = "studyplanner-e2e"\nmain = {json.dumps(str(WORKER / "src/index.js"))}\n'
            f'compatibility_date = "{compatibility}"\n'
            # The Worker accepts 1..100; larger values fall back to production
            # defaults and exhaust registration after 20 E2E families.
            '[vars]\nENVIRONMENT = "development"\nREGISTER_REQUEST_LIMIT = 100\n'
            'LOGIN_REQUEST_LIMIT = 100\nRECOVERY_REQUEST_LIMIT = 100\n'
            '[[d1_databases]]\nbinding = "DB"\ndatabase_name = "studyplanner-e2e"\n'
            'database_id = "00000000-0000-4000-8000-000000000001"\n'
            f'migrations_dir = {json.dumps(str(ROOT / "backend/migrations"))}\n'
        )
        variables = state / ".dev.vars"
        variables.write_text(f"GATEWAY_SECRET={gateway}\n")
        variables.chmod(0o600)
        wrangler = [str(WORKER / "node_modules/.bin/wrangler"), "--config", str(config)]
        persistence = ["--persist-to", str(state / "d1")]

        def run(label: str, command: list[str], directory: Path = ROOT, private_log: str | None = None) -> None:
            print(f"\n[check] {label}", flush=True)
            if private_log:
                with (state / private_log).open("w") as stream:
                    subprocess.run(command, cwd=directory, env=environment, stdout=stream,
                                   stderr=subprocess.STDOUT, check=True)
            else:
                subprocess.run(command, cwd=directory, env=environment, check=True)

        def service(command: list[str], directory: Path, name: str) -> None:
            with (state / name).open("w") as stream:
                processes.append(subprocess.Popen(command, cwd=directory, env=environment, stdin=subprocess.DEVNULL,
                                                  stdout=stream, stderr=subprocess.STDOUT, start_new_session=True))

        try:
            if args.quality:
                run("Run all fast quality checks in Linux", [sys.executable, "scripts/check_local.py", "quick"])
                quality_passed = True
            run("Apply all migrations to a fresh D1 local database", [*wrangler, "d1", "migrations", "apply", "DB", "--local", *persistence], WORKER, "migrations.log")
            seed = state / "learning.sql"
            run("Validate and export learning content", [sys.executable, "scripts/learning_content.py", "--pack",
                "document/learning-content/packs/local-v2.json", "export-sql", "--preview", "--output", str(seed)], private_log="content.log")
            seed.chmod(0o600)
            run("Import learning content", [*wrangler, "d1", "execute", "DB", "--local", *persistence, "--file", str(seed)], WORKER, "seed.log")
            seed.unlink()
            service([*wrangler, "dev", "--local", "--ip", "127.0.0.1", "--port", "8787", *persistence], WORKER, "worker.log")
            service([sys.executable, "-m", "uvicorn", "app.main:app", "--host", "127.0.0.1", "--port", "8000", "--log-level", "warning"], ROOT / "backend", "api.log")
            wait_until_ready("http://127.0.0.1:8000/ready", processes, timeout=60)
            if not quality_passed:
                run("Build the production frontend", ["npm", "run", "build"], FRONTEND)
            command = ["npm", "run", "e2e", "--", "--workers=1", "--retries=0", f"--repeat-each={args.repeat}", "--output", str(output / "tests")]
            if args.project:
                command += ["--project", args.project]
            if args.grep:
                command += ["--grep", args.grep]
            print("\n[check] Browser acceptance (Learning Engine enabled, no live Gemini calls)", flush=True)
            process = subprocess.Popen(command, cwd=FRONTEND, env=environment, stdin=subprocess.DEVNULL, start_new_session=True)
            processes.append(process)
            exit_code = process.wait()
        except subprocess.CalledProcessError as error:
            print(f"Check failed with exit code {error.returncode}", file=sys.stderr)
            exit_code = error.returncode
        except (RuntimeError, OSError) as error:
            print(f"Check failed: {error}", file=sys.stderr)
        except KeyboardInterrupt:
            exit_code = 130
        finally:
            stop(processes)
            # Database, answer keys, mail outbox and configuration remain private.
            # Keep only a redacted tail of startup logs if diagnosis is necessary.
            if exit_code:
                for name in ("migrations.log", "content.log", "seed.log", "worker.log", "api.log"):
                    path = state / name
                    if path.is_file():
                        tail = "\n".join(path.read_text(errors="replace").splitlines()[-50:])
                        for secret in (gateway, signing_key):
                            tail = tail.replace(secret, "[redacted]")
                        (output / name).write_text(tail + "\n")
            stats = {}
            report = output / "results.json"
            if report.is_file():
                stats = json.loads(report.read_text()).get("stats", {})
            summary = {
                "exit_code": exit_code, "project": args.project or "all", "repeat": args.repeat,
                "platform": platform.platform(), "architecture": platform.machine(),
                "python": platform.python_version(), "duration_seconds": round(time.monotonic() - started, 2),
                "playwright_stats": stats, "isolated_local_d1": True, "gemini_live": False,
                "quality_requested": args.quality, "quality_passed": quality_passed,
                "services_stopped": all(process.poll() is not None for process in processes),
            }
            (output / "summary.json").write_text(json.dumps(summary, indent=2) + "\n")
            print(f"\nReport: {output / 'results.json'}\nSummary: {output / 'summary.json'}", flush=True)
    return exit_code


if __name__ == "__main__":
    raise SystemExit(main())
