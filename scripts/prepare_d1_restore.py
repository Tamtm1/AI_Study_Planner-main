"""Reorder a Wrangler SQL export for import into an EMPTY D1 database.

Create every table before inserting rows and install business triggers after
historical data. Foreign keys are deferred only for the import transaction.
The original SQL export is preserved. This tool does not access any database.
"""

import argparse
import re
import sqlite3
from pathlib import Path


def prepare(source: Path, output: Path):
    if source.resolve() == output.resolve():
        raise ValueError("Keep the original backup; use a different output file")
    statements, pending = [], ""
    for line in source.read_text().splitlines(keepends=True):
        pending += line
        if sqlite3.complete_statement(pending):
            statements.append(pending.strip())
            pending = ""
    if re.sub(r"--[^\n]*|/\*.*?\*/", "", pending, flags=re.S).strip():
        raise ValueError("The SQL backup ends with an incomplete statement")
    tables, rows, other_schema = [], [], []
    for statement in statements:
        command = re.sub(r"\A(?:\s|--[^\n]*(?:\n|$)|/\*.*?\*/)*", "", statement, flags=re.S).upper()
        if command.startswith("CREATE TABLE"):
            tables.append(statement)
        elif command.startswith(("INSERT INTO", "DELETE FROM SQLITE_SEQUENCE")):
            rows.append(statement)
        elif command.startswith(("CREATE INDEX", "CREATE UNIQUE INDEX", "CREATE TRIGGER", "CREATE VIEW")):
            other_schema.append(statement)
        elif command.startswith(("PRAGMA", "BEGIN TRANSACTION", "COMMIT")):
            continue
        else:
            raise ValueError("Unsupported SQL dump statement; review the backup before import")
    if not tables:
        raise ValueError("The backup has no table schema")
    output.write_text("PRAGMA defer_foreign_keys=ON;\n" + "\n".join(tables + rows + other_schema)
                      + "\nPRAGMA defer_foreign_keys=OFF;\n")
    output.chmod(0o600)
    return len(tables)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("--output", type=Path, required=True)
    args = parser.parse_args()
    count = prepare(args.source, args.output)
    print(f"Prepared {count} table definitions for an empty D1 restore; original backup preserved.")


if __name__ == "__main__":
    main()
