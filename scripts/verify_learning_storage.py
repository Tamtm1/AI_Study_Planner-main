"""Verify fresh/upgrade/restore of Learning D1 SQL on disposable SQLite copies.

No server, remote database or existing local database is mutated. Wrangler runtime
acceptance is a separate gate. Existing data is compared by hash without printing rows.
"""

import argparse
import hashlib
import json
import sqlite3
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MIGRATIONS = ROOT / "backend/migrations"


def quote(value):
    return '"'+value.replace('"', '""')+'"'


def snapshot(db, columns=None):
    if columns is None:
        tables = [row[0] for row in db.execute("SELECT name FROM sqlite_schema WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' ORDER BY name")]
        columns = {table: [row[1] for row in db.execute(f"PRAGMA table_info({quote(table)})")] for table in tables}
    hashes = {}
    for table, names in columns.items():
        rows = list(db.execute(f"SELECT {','.join(map(quote, names))} FROM {quote(table)}"))
        canonical = sorted(json.dumps(list(row), ensure_ascii=False, default=str, sort_keys=True) for row in rows)
        hashes[table] = hashlib.sha256(json.dumps(canonical).encode()).hexdigest()
    return columns, hashes


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--baseline", type=Path, default=ROOT / ".local/learning-baseline")
    parser.add_argument("--pack-sql", type=Path)
    args = parser.parse_args()
    files = sorted(MIGRATIONS.glob("[0-9][0-9][0-9][0-9]*.sql"))
    with tempfile.TemporaryDirectory(prefix="studyplanner-storage-") as temporary:
        fresh = sqlite3.connect(Path(temporary)/"fresh.sqlite")
        fresh.execute("PRAGMA foreign_keys=ON")
        for file in files:
            fresh.executescript(file.read_text())
        if args.pack_sql:
            sql = args.pack_sql.read_text()
            for _ in range(2):
                fresh.executescript(sql)
        assert not fresh.execute("PRAGMA foreign_key_check").fetchall()
        _, hashes = snapshot(fresh)
        dump = "\n".join(fresh.iterdump())
        # Business triggers belong after historical data, just like D1 restore.
        import sys
        sys.path.insert(0, str(ROOT / "scripts"))
        from prepare_d1_restore import prepare
        source = Path(temporary)/"dump.sql"
        source.write_text(dump)
        prepared = Path(temporary)/"restore.sql"
        prepare(source, prepared)
        restored = sqlite3.connect(Path(temporary)/"restore.sqlite")
        restored.execute("PRAGMA foreign_keys=ON")
        restored.executescript("BEGIN;\n"+prepared.read_text()+"\nCOMMIT;")
        assert snapshot(restored)[1] == hashes
        assert not restored.execute("PRAGMA foreign_key_check").fetchall()
        upgrades = 0
        for path in args.baseline.glob("*.sqlite"):
            original = sqlite3.connect(f"file:{path.resolve()}?mode=ro", uri=True)
            if not original.execute("SELECT 1 FROM sqlite_schema WHERE type='table' AND name='curriculum_topics'").fetchone():
                original.close()
                continue
            columns, before = snapshot(original)
            upgraded = sqlite3.connect(Path(temporary)/f"upgrade-{upgrades}.sqlite")
            original.backup(upgraded)
            original.close()
            upgraded.execute("PRAGMA foreign_keys=ON")
            names = {row[0] for row in upgraded.execute("SELECT name FROM d1_migrations")}
            for file in files:
                if file.name not in names:
                    upgraded.executescript(file.read_text())
            assert snapshot(upgraded, columns)[1] == before, "Existing data changed during migration"
            assert not upgraded.execute("PRAGMA foreign_key_check").fetchall()
            upgraded.close()
            upgrades += 1
        print(f"SQL storage passed: {len(files)} fresh migrations, repeatable pack import, {len(hashes)} restored table hashes, {upgrades} preserved baseline upgrades, clean foreign keys.")
        restored.close()
        fresh.close()


if __name__ == "__main__":
    main()
