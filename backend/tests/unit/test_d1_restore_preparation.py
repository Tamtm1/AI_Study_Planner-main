"""Restore historical rows before reinstalling business guards, preserving SQL values."""

import hashlib
import importlib.util
import json
import sqlite3
from pathlib import Path

import pytest

SCRIPT = Path(__file__).resolve().parents[3] / "scripts/prepare_d1_restore.py"
spec = importlib.util.spec_from_file_location("prepare_d1_restore", SCRIPT)
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


def test_restore_orders_tables_data_and_guards_without_changing_backup(tmp_path):
    original = """-- Wrangler-style export
PRAGMA foreign_keys=OFF;
CREATE TABLE child(id INTEGER PRIMARY KEY, parent_id INTEGER REFERENCES parent(id), note TEXT);
CREATE TRIGGER child_guard BEFORE INSERT ON child WHEN NEW.id=1 BEGIN
    SELECT RAISE(ABORT, 'historical row cannot be created again');
END;
INSERT INTO child VALUES(1,9,'A semicolon; and an escaped quote ''
on another line');
CREATE TABLE parent(id INTEGER PRIMARY KEY);
INSERT INTO parent VALUES(9);
CREATE UNIQUE INDEX child_note ON child(note);
"""
    source, output = tmp_path / "original.sql", tmp_path / "prepared.sql"
    source.write_text(original)
    assert module.prepare(source, output) == 2
    assert source.read_text() == original
    assert output.stat().st_mode & 0o777 == 0o600
    with sqlite3.connect(":memory:") as database:
        database.execute("PRAGMA foreign_keys=ON")
        # Wrangler D1 imports a file inside one implicit transaction.
        database.executescript("BEGIN;\n" + output.read_text() + "\nCOMMIT;")
        assert database.execute("PRAGMA foreign_key_check").fetchall() == []
        assert database.execute("SELECT note FROM child").fetchone()[0] == "A semicolon; and an escaped quote '\non another line"
        with pytest.raises(sqlite3.IntegrityError, match="historical row"):
            database.execute("INSERT INTO child VALUES(1,9,'replayed')")


def test_restore_rejects_overwriting_original_or_unsupported_dump(tmp_path):
    source = tmp_path / "backup.sql"
    source.write_text("CREATE TABLE example(id INTEGER);\n")
    with pytest.raises(ValueError, match="original backup"):
        module.prepare(source, source)
    source.write_text("CREATE TABLE example(id INTEGER);\nATTACH DATABASE 'other.db' AS other;\n")
    with pytest.raises(ValueError, match="Unsupported"):
        module.prepare(source, tmp_path / "import.sql")


def test_snapshot_preserves_large_wide_tables_and_detects_a_changed_value(monkeypatch):
    # Wide attempt tables exceed SQLite JSON function argument limits; content
    # banks also exceed a single D1 value's size. Hash ordinary paged rows.
    monkeypatch.syspath_prepend(str(SCRIPT.parent))
    snapshot_spec = importlib.util.spec_from_file_location("restore_snapshot", SCRIPT.with_name("verify_d1_restore.py"))
    snapshots = importlib.util.module_from_spec(snapshot_spec)
    snapshot_spec.loader.exec_module(snapshots)
    source, restored = sqlite3.connect(":memory:"), sqlite3.connect(":memory:")
    for database in (source, restored):
        database.row_factory = sqlite3.Row
    try:
        source.execute("CREATE TABLE bank(id INTEGER PRIMARY KEY,note TEXT,optional TEXT)")
        source.execute("CREATE TABLE empty_table(id INTEGER PRIMARY KEY)")
        source.execute("CREATE TABLE wide_table(" + ",".join(f"column_{i} TEXT" for i in range(70)) + ")")
        note = "Unicode Tiếng Việt; quote ' and newline\n" + "x" * 7000
        source.executemany("INSERT INTO bank VALUES(?,?,NULL)", [(i, note) for i in range(205)])
        source.execute("INSERT INTO wide_table(column_0,column_69) VALUES('first','last')")
        source.commit()
        source.backup(restored)
        databases = {"source": source, "restored": restored}

        def query(sql, state):
            return [dict(row) for row in databases[state].execute(sql).fetchall()]

        monkeypatch.setattr(snapshots, "read_sql", query)
        monkeypatch.setattr(snapshots, "read_sql_batch", lambda queries, state: [query(sql, state) for sql in queries])
        before = snapshots.snapshot("source")
        assert before == snapshots.snapshot("restored")
        canonical = json.dumps(query("SELECT * FROM bank ORDER BY id", "source"), ensure_ascii=False, sort_keys=True, separators=(",", ":"))
        bank = next(table for table in before["tables"] if table["name"] == "bank")
        assert bank == {"name": "bank", "count": 205, "sha256": hashlib.sha256(canonical.encode()).hexdigest()}
        assert next(table for table in before["tables"] if table["name"] == "empty_table")["count"] == 0
        restored.execute("UPDATE bank SET note='different but same row count' WHERE id=204")
        after = snapshots.snapshot("restored")
        assert before["schema"] == after["schema"]
        assert before["tables"] != after["tables"]
    finally:
        source.close()
        restored.close()
