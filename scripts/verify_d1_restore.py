"""Rehearse a LOCAL D1 SQL export/restore in disposable Wrangler state.

No remote operations are available. Row counts, schema and per-table content
hashes are compared without printing rows, credentials or the SQL backup.
"""

import argparse
import hashlib
import json
import os
import re
import subprocess
import tempfile
import tomllib
from pathlib import Path

from prepare_d1_restore import prepare
from verify_curriculum_catalog import (
    ADAPTER,
    WRANGLER,
    read_sql,
    read_sql_batch,
    verify,
)


def run(args):
    result = subprocess.run([str(WRANGLER), *args], cwd=ADAPTER, capture_output=True, text=True,
        env={**os.environ, "WRANGLER_LOG_PATH": str(Path(tempfile.gettempdir()) / "ai-study-restore-check.log")})
    if result.returncode:
        private_log = Path(tempfile.gettempdir()) / "ai-study-restore-error.log"
        private_log.write_text(result.stdout + result.stderr)
        private_log.chmod(0o600)
        category = re.search(r"no such table: [A-Za-z0-9_.]+|no such column: [A-Za-z0-9_.]+|"
                             r"FOREIGN KEY constraint failed|UNIQUE constraint failed: [A-Za-z0-9_.]+|"
                             r'near "[A-Za-z0-9_]+": syntax error|SQLITE_[A-Z_]+', result.stdout + result.stderr)
        raise RuntimeError("Local restore failed: " + (category[0] if category else f"see private {private_log}"))


def identifier(name):
    return '"' + name.replace('"', '""') + '"'


def snapshot(persist_to):
    schema = read_sql("""SELECT type,name,sql FROM sqlite_schema
      WHERE name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' AND sql IS NOT NULL
      ORDER BY type,name""", persist_to)
    tables = [row for row in schema if row["type"] == "table"]
    table_columns = read_sql_batch([f"PRAGMA table_info({identifier(table['name'])})" for table in tables], persist_to)
    counts = read_sql_batch([f"SELECT COUNT(*) AS count FROM {identifier(table['name'])}" for table in tables], persist_to)
    page_size = 100
    pages = []
    records = {table["name"]: [] for table in tables}
    for table, columns, count in zip(tables, table_columns, counts, strict=True):
        name = table["name"]
        names = [column["name"] for column in columns]
        order = ",".join(map(identifier, names))
        for offset in range(0, count[0]["count"], page_size):
            pages.append((name, f"SELECT * FROM {identifier(name)} ORDER BY {order} LIMIT {page_size} OFFSET {offset}"))
    # A table-wide JSON aggregate exceeds D1's single-value size limit as the
    # content bank grows. Read bounded pages of ordinary rows; never print them.
    for start in range(0, len(pages), 8):
        batch = pages[start:start + 8]
        data = read_sql_batch([query for _, query in batch], persist_to)
        for (name, _), rows in zip(batch, data, strict=True):
            records[name].extend(rows)
    table_data = []
    for table, count in zip(tables, counts, strict=True):
        name = table["name"]
        assert len(records[name]) == count[0]["count"], "Source changed during snapshot; stop writers and retry"
        canonical = json.dumps(records[name], ensure_ascii=False, sort_keys=True, separators=(",", ":"))
        table_data.append({"name": name, "count": count[0]["count"], "sha256": hashlib.sha256(canonical.encode()).hexdigest()})
    return {"schema": schema, "tables": table_data}


def export_local(backup, persist_to):
    command = ["d1", "export", "DB", "--local", "--output", str(backup)]
    if not persist_to:
        run(command)
        return
    # Unlike d1 execute, Wrangler d1 export does not accept --persist-to.
    # A disposable config points its default LOCAL state at the selected state;
    # the project's config and default database are never changed.
    with tempfile.TemporaryDirectory(prefix="ai-study-export-config-") as directory:
        folder = Path(directory)
        with (ADAPTER / "wrangler.toml").open("rb") as source:
            config = tomllib.load(source)
        databases = [{key: value for key, value in database.items() if key != "migrations_dir"}
                     for database in config["d1_databases"] if database["binding"] == "DB"]
        path = folder / "wrangler.json"
        path.write_text(json.dumps({"name": config["name"], "compatibility_date": config["compatibility_date"],
                                    "d1_databases": databases}))
        (folder / ".wrangler").mkdir()
        (folder / ".wrangler/state").symlink_to(Path(persist_to).resolve(), target_is_directory=True)
        run([*command, "--config", str(path)])


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--persist-to", type=Path, help="Source D1 LOCAL state; default is the project's local state")
    args = parser.parse_args()
    with tempfile.TemporaryDirectory(prefix="ai-study-d1-restore-") as directory:
        folder = Path(directory)
        backup = folder / "snapshot.sql"
        import_file = folder / "import.sql"
        restored = folder / "restored"
        print("Exporting D1 local and comparing a disposable restored copy…", flush=True)
        before = snapshot(args.persist_to)
        export_local(backup, args.persist_to)
        backup.chmod(0o600)
        prepare(backup, import_file)
        run(["d1", "execute", "DB", "--local", "--file", str(import_file), "--persist-to", str(restored)])
        after = snapshot(restored)
        assert before == after, "Restored schema/rows do not match; source may have changed during the rehearsal"
        verify(restored)
        assert read_sql("PRAGMA foreign_key_check", restored) == []
        print(f"D1 local restore passed: schema and content hashes match for {len(before['tables'])} tables. Temporary copy removed.")


if __name__ == "__main__":
    main()
