"""Read-only check that the selected Cloudflare account owns the configured D1."""

import argparse
import json
import os
import re
import subprocess
import sys
import tempfile
import tomllib
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CONFIGS = [ROOT / "wrangler.toml", ROOT / "cloudflare/d1-adapter/wrangler.toml"]
WRANGLER = ROOT / "cloudflare/d1-adapter/node_modules/.bin/wrangler"


def configured_database() -> tuple[str, str]:
    values = []
    for path in CONFIGS:
        with path.open("rb") as file:
            bindings = tomllib.load(file).get("d1_databases", [])
        matches = [item for item in bindings if item.get("binding") == "DB"]
        if len(matches) != 1 or not matches[0].get("database_name") or not matches[0].get("database_id"):
            raise ValueError(f"{path}: expected exactly one complete DB binding")
        values.append((matches[0]["database_name"], matches[0]["database_id"]))
    if values[0] != values[1]:
        raise ValueError("Root and adapter Wrangler configs disagree on D1 name/UUID")
    return values[0]


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--account-id", default=os.getenv("CLOUDFLARE_ACCOUNT_ID"))
    args = parser.parse_args()
    if not args.account_id or not re.fullmatch(r"[0-9a-fA-F]{32}", args.account_id):
        parser.error("Pass --account-id or set CLOUDFLARE_ACCOUNT_ID to a 32-character ID")
    try:
        name, database_id = configured_database()
    except (OSError, ValueError, tomllib.TOMLDecodeError) as exc:
        print(f"Config error: {exc}", file=sys.stderr)
        return 2
    if not WRANGLER.exists():
        print("Install adapter dependencies with npm ci in cloudflare/d1-adapter", file=sys.stderr)
        return 2
    env = {**os.environ, "CLOUDFLARE_ACCOUNT_ID": args.account_id,
           "WRANGLER_LOG_PATH": os.environ.get("WRANGLER_LOG_PATH", str(Path(tempfile.gettempdir()) / "ai-study-planner-wrangler.log"))}
    result = subprocess.run([str(WRANGLER), "d1", "list", "--json"], cwd=WRANGLER.parent.parent.parent,
                            env=env, text=True, capture_output=True, check=False)
    if result.returncode:
        print("Wrangler could not list D1 databases for this account:", file=sys.stderr)
        print(result.stderr.strip(), file=sys.stderr)
        return 2
    try:
        databases = json.loads(result.stdout)
    except json.JSONDecodeError:
        print("Wrangler returned invalid JSON", file=sys.stderr)
        return 2
    exact = [item for item in databases if item.get("name") == name and item.get("uuid") == database_id]
    if len(exact) != 1:
        same_name = [item.get("uuid") for item in databases if item.get("name") == name]
        print(f"Configured D1 {name} ({database_id}) is absent in account {args.account_id}; "
              f"same-name UUIDs: {same_name or 'none'}. No remote change was made.", file=sys.stderr)
        return 1
    print(f"Verified D1 {name} ({database_id}) in account {args.account_id}. Read-only check passed.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
