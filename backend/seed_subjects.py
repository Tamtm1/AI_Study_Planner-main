import sqlite3
from app.api.v1.subject_catalog import SUBJECT_CATALOG_BY_GRADE

conn = sqlite3.connect('study_planner.db')
cursor = conn.cursor()

# Ensure columns exist on subjects table
cols = [row[1] for row in cursor.execute("PRAGMA table_info(subjects)").fetchall()]
if "code" not in cols:
    cursor.execute("ALTER TABLE subjects ADD COLUMN code TEXT")
if "curriculum_version" not in cols:
    cursor.execute("ALTER TABLE subjects ADD COLUMN curriculum_version TEXT")
if "source_url" not in cols:
    cursor.execute("ALTER TABLE subjects ADD COLUMN source_url TEXT")
if "catalog_category" not in cols:
    cursor.execute("ALTER TABLE subjects ADD COLUMN catalog_category TEXT")

inserted = 0
for grade_str, subjects in SUBJECT_CATALOG_BY_GRADE.items():
    for s in subjects:
        existing = cursor.execute("SELECT id FROM subjects WHERE id = ?", (s['id'],)).fetchone()
        if not existing:
            cursor.execute("""
                INSERT INTO subjects (id, name, grade, code, curriculum_version, source_url, catalog_category, is_active)
                VALUES (?, ?, ?, ?, ?, ?, ?, 1)
            """, (s['id'], s['name'], s['grade'], s['code'], s['curriculum_version'], s['source_url'], s['catalog_category']))
            inserted += 1

conn.commit()
total = cursor.execute("SELECT COUNT(*) FROM subjects").fetchone()[0]
print(f"Inserted {inserted} new subjects. Total subjects in SQLite: {total}")

