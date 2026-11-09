"""Run this project's D1 local Worker, FastAPI and Vite; Ctrl+C stops all three.

From the repository root: backend/.venv/bin/python scripts/dev_local.py
Requires existing dependencies and local .env/.dev.vars files; never deploys.
"""

import argparse
import errno
import json
import os
import shutil
import signal
import socket
import subprocess
import sys
import tempfile
import time
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import ProxyHandler, Request, build_opener

ROOT = Path(__file__).resolve().parents[1]
BACKEND = ROOT / "backend"
WORKER = ROOT / "cloudflare/d1-adapter"
FRONTEND = ROOT / "frontend"


def port_number(value: str) -> int:
    number = int(value)
    if not 1024 <= number <= 65535:
        raise argparse.ArgumentTypeError("Port must be between 1024 and 65535")
    return number


def preflight(ports: list[int]) -> tuple[str, str]:
    try:
        from dotenv import dotenv_values
    except ImportError:
        raise RuntimeError("Run with backend/.venv/bin/python after installing backend/requirements.txt") from None
    npm = shutil.which("npm")
    python = BACKEND / ".venv" / ("Scripts/python.exe" if os.name == "nt" else "bin/python")
    if not npm or not python.exists():
        raise RuntimeError("Install Node.js/npm and create backend/.venv first. See document/LOCAL_GUIDE.md")
    for directory in (WORKER, FRONTEND):
        if not (directory / "node_modules").is_dir():
            raise RuntimeError(f"Run npm ci in {directory.relative_to(ROOT)} first")
    for path in (BACKEND / ".env", WORKER / ".dev.vars"):
        if not path.is_file():
            raise RuntimeError(f"Create {path.relative_to(ROOT)} from its example first")
    backend_env = dotenv_values(BACKEND / ".env")
    worker_env = dotenv_values(WORKER / ".dev.vars")
    backend_secret = os.environ.get("D1_ADAPTER_SECRET", backend_env.get("D1_ADAPTER_SECRET"))
    gateway_secret = worker_env.get("GATEWAY_SECRET")
    if not backend_secret or backend_secret != gateway_secret:
        raise RuntimeError("D1_ADAPTER_SECRET in backend/.env must match GATEWAY_SECRET in the Worker's .dev.vars")
    if len(set(ports)) != len(ports):
        raise RuntimeError("Choose three different ports")
    for port in ports:
        with socket.socket() as probe:
            try:
                probe.bind(("127.0.0.1", port))
            except OSError as error:
                if error.errno == errno.EADDRINUSE:
                    raise RuntimeError(f"Port {port} is busy. Stop its service or use another --*-port") from None
                raise RuntimeError(f"Cannot bind localhost:{port}: this environment requires permission to run local services") from None
    return npm, str(python)


def spawn(command: list[str], directory: Path, env: dict[str, str]) -> subprocess.Popen:
    options = {"start_new_session": True} if os.name != "nt" else {
        "creationflags": subprocess.CREATE_NEW_PROCESS_GROUP,
    }
    # Wrangler/Vite must not put the launcher's terminal into raw input mode;
    # the parent owns Ctrl+C and shuts down each child process group.
    return subprocess.Popen(command, cwd=directory, env=env, stdin=subprocess.DEVNULL, **options)


def wait_until_ready(url: str, processes: list[subprocess.Popen], timeout: int = 60) -> None:
    deadline = time.monotonic() + timeout
    while time.monotonic() < deadline:
        if any(process.poll() is not None for process in processes):
            raise RuntimeError("A local service stopped. Check its error above")
        try:
            # Bypass HTTP proxies for local health checks.
            with build_opener(ProxyHandler({})).open(Request(url), timeout=2) as response:
                if response.status == 200:
                    return
        except (HTTPError, URLError, TimeoutError, ConnectionError):
            pass
        time.sleep(0.25)
    raise RuntimeError(f"Service is not ready after {timeout}s: {url}. Check migrations, dependencies and local secrets")


def stop(processes: list[subprocess.Popen]) -> None:
    for process in reversed(processes):
        try:
            if os.name == "nt":
                if process.poll() is None:
                    process.send_signal(signal.CTRL_BREAK_EVENT)
            else:
                os.killpg(process.pid, signal.SIGTERM)
        except ProcessLookupError:
            pass
    for process in reversed(processes):
        try:
            process.wait(timeout=5)
        except subprocess.TimeoutExpired:
            if os.name == "nt":
                subprocess.run(["taskkill", "/PID", str(process.pid), "/T", "/F"], check=False)
            else:
                try:
                    os.killpg(process.pid, signal.SIGKILL)
                except ProcessLookupError:
                    pass
            process.wait()


def main() -> int:
    def on_terminate(_signum, _frame):
        raise KeyboardInterrupt

    signal.signal(signal.SIGTERM, on_terminate)
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--api-port", type=port_number, default=8000)
    parser.add_argument("--worker-port", type=port_number, default=8787)
    parser.add_argument("--frontend-port", type=port_number, default=5173)
    parser.add_argument("--skip-migrations", action="store_true", help="Use an already migrated D1 local database")
    parser.add_argument("--test-state-dir", type=Path, help="Isolated acceptance-test D1/mail directory with larger test request budgets")
    parser.add_argument("--skip-learning-seed", action="store_true", help="Do not import the validated local learning pack")
    parser.add_argument("--learning-pack", type=Path, default=ROOT / "document/learning-content/packs/local-v2.json")
    parser.add_argument("--learning-reviews", type=Path, help="Hash-bound receipts for a custom pack")
    args = parser.parse_args()
    processes: list[subprocess.Popen] = []
    try:
        npm, python = preflight([args.worker_port, args.api_port, args.frontend_port])
        env = os.environ.copy()
        env["WRANGLER_SEND_METRICS"] = "false"
        state_flags = []
        worker_flags = ["--var", "ENVIRONMENT:development"]
        if args.test_state_dir:
            test_state = args.test_state_dir.resolve()
            if test_state == (WORKER / ".wrangler/state").resolve() or test_state == ROOT:
                raise RuntimeError("Choose a separate directory for acceptance-test state")
            state_flags = ["--persist-to", str(test_state / "d1")]
            worker_flags += ["--var", "REGISTER_REQUEST_LIMIT:100", "--var", "LOGIN_REQUEST_LIMIT:100", "--var", "RECOVERY_REQUEST_LIMIT:100"]
        if not args.skip_migrations:
            print("Applying this project's D1 local migrations…", flush=True)
            migration = spawn([npm, "run", "migrate:local", "--", *state_flags], WORKER, env)
            processes.append(migration)
            if migration.wait() != 0:
                raise RuntimeError("D1 local migration failed; services have not started")
            processes.remove(migration)
        from dotenv import dotenv_values
        local_settings = dotenv_values(BACKEND / ".env")
        preview = os.environ.get("LEARNING_CONTENT_PREVIEW", local_settings.get("LEARNING_CONTENT_PREVIEW", "false"))
        learning = os.environ.get("LEARNING_ENGINE_ENABLED", local_settings.get("LEARNING_ENGINE_ENABLED", "true"))
        if not args.skip_learning_seed and str(learning).lower() == "true":
            if not args.learning_pack.is_file():
                raise RuntimeError("Learning content pack is missing. Run scripts/build_learning_packs.py or use --skip-learning-seed")
            with tempfile.TemporaryDirectory(prefix="studyplanner-content-") as temporary:
                sql_path = Path(temporary) / "learning-content.sql"
                export_command = [python, str(ROOT / "scripts/learning_content.py"), "--pack", str(args.learning_pack.resolve()), "export-sql"]
                if str(preview).lower() == "true":
                    export_command.append("--preview")
                else:
                    export_command += ["--reviews", str(args.learning_reviews or ROOT / ("document/learning-content/reviews-v2.json" if args.learning_pack.name == "local-v2.json" else "document/learning-content/review-queue.json")), "--approved-only"]
                export_command += ["--output", str(sql_path)]
                export = subprocess.run(export_command, cwd=ROOT, env=env)
                if export.returncode:
                    raise RuntimeError("Learning content validation/approval failed; no local service has started")
                sql_path.chmod(0o600)
                imported = subprocess.run([npm, "exec", "--no", "--", "wrangler", "d1", "execute", "DB", "--local",
                                           "--file", str(sql_path), *state_flags], cwd=WORKER, env=env,
                                          capture_output=True, text=True)
                if imported.returncode:
                    print((imported.stderr or imported.stdout)[-3000:], file=sys.stderr)
                    raise RuntimeError("Learning content import failed; check the pinned content version")
                mode = "draft preview" if str(preview).lower() == "true" else "owner-approved release"
                print(f"Validated {mode} imported; existing attempts and reviews are preserved.")
        processes.append(spawn([npm, "exec", "--no", "--", "wrangler", "dev", "--local", "--ip", "127.0.0.1", "--port", str(args.worker_port), *state_flags, *worker_flags], WORKER, env))
        api_env = {**env, "DATA_BACKEND": "d1", "ENVIRONMENT": "development", "APP_DEBUG": "false",
                   "D1_ADAPTER_URL": f"http://127.0.0.1:{args.worker_port}",
                   "FRONTEND_URL": f"http://127.0.0.1:{args.frontend_port}",
                   "CORS_ORIGINS": json.dumps(list(dict.fromkeys([
                       "http://127.0.0.1:5173", "http://localhost:5173",
                       f"http://127.0.0.1:{args.frontend_port}", f"http://localhost:{args.frontend_port}",
                   ])))}
        if args.test_state_dir:
            api_env.update({"MAIL_BACKEND": "file", "MAIL_OUTBOX_DIR": str(test_state / "mail-outbox"),
                            "FRONTEND_URL": f"http://127.0.0.1:{args.frontend_port}", "GEMINI_API_KEY": ""})
        processes.append(spawn([python, "-m", "uvicorn", "app.main:app", "--reload", "--host", "127.0.0.1", "--port", str(args.api_port)], BACKEND, api_env))
        wait_until_ready(f"http://127.0.0.1:{args.api_port}/ready", processes)
        frontend_env = {**env, "VITE_API_BASE_URL": f"http://127.0.0.1:{args.api_port}"}
        processes.append(spawn([npm, "run", "dev", "--", "--host", "127.0.0.1", "--port", str(args.frontend_port), "--strictPort"], FRONTEND, frontend_env))
        wait_until_ready(f"http://127.0.0.1:{args.frontend_port}", processes)
        print(f"\nStudyPlanner ready: http://127.0.0.1:{args.frontend_port}", flush=True)
        print(f"API docs: http://127.0.0.1:{args.api_port}/docs\nCtrl+C stops all three services; D1 local data stays on disk.\n", flush=True)
        while all(process.poll() is None for process in processes):
            time.sleep(0.5)
        raise RuntimeError("A local service stopped; shutting down the others")
    except KeyboardInterrupt:
        print("\nStopping local services…", flush=True)
        return 0
    except (RuntimeError, OSError) as error:
        print(f"Local startup: {error}", file=sys.stderr)
        return 1
    finally:
        stop(processes)


if __name__ == "__main__":
    raise SystemExit(main())
