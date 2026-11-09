"""Build the fixed Oct 2026 source corrections and school sport seeds.

The page mapping was compared to the issuing MoET programs by Codex. It is not
a teacher's review, a textbook index or a claim that estimated minutes are
official periods. This generator never connects to D1 or changes student data.
Old migrations stay immutable; corrections are applied by new migrations.
"""

import argparse
import hashlib
import json
import sqlite3
from collections import defaultdict
from pathlib import Path
from uuid import NAMESPACE_URL, uuid5

ROOT = Path(__file__).resolve().parents[1]
MIGRATIONS = ROOT / "backend/migrations"
REVIEW_DATE = "2026-10-04"
VERSION = "GDPT 2018 - TT 32/2018/TT-BGDĐT"

# One entry for each existing common Topic, in its stable order_index order.
# These are PDF page numbers (one based), including continuation pages.
PAGES = {
    "MATH": {
        6: "47;47–48;48–49;49;49–50;50–51;52;54–55;52–54",
        7: "55–56;56–57;57;57–58;58–59;59–60;58;60–62",
        8: "63;63–64;64;64–65;65;65–66;66–67;65;68–69",
        9: "70–71;71;71–72;72;72–73;74;74–75;73;76–77",
    },
    "LITERATURE": {
        6: "40–41;41;41;41–42;42–43;40–42;43;43–44;44",
        7: "45;45–46;45;46–47;45–47;48;48;48;49",
        8: "49–50;50–52;51;52;49–51;53;53;53;53–54",
        9: "54–55;55;55;56;57;54–56;58;58;58;59",
    },
    "INFORMATICS": {
        6: "29;29;29–30;30;30;31;31;31",
        7: "32;32;32;33;33;33;34",
        8: "34;34–35;35;35;35;36;36",
        9: "37;37;37;38;38;38–39;39",
    },
    "SCIENCE": {
        6: "22–23;23;23–24;24;25;25–26;26–30;30;31;31–33;33",
        7: "33–34;34;34–35;35;35–36;36;36–37;37–40;40–41;41–42",
        8: "43;43–44;44–45;45–46;47;47–48;48–49;49;50–52;52–54;54–57;57–59",
        9: "59–60;60–61;61–62;62–63;63–64;66–67;67–68;69–71;71;72–73;73–74;74–75;75–76",
    },
    "CIVIC_EDUCATION": {
        6: "28;28;28–29;29;29;29;29–30;30;30;30",
        7: "31;31;31;31–32;32;32;32–33;33;33;33",
        8: "34;34;34;35;35;35;35–36;36;36;36–37",
        9: "37;37;37;38;38;38;38;38–39;39;39",
    },
    "HISTORY_GEOGRAPHY": {
        6: "15–16;16–17;17–18;18;18–19;19–20;20;10–12;12–14;14–15",
        7: "20–21;21–22;22;22–24;24–25;25–26;27;27–28;28–29;29, mục V.3 trang 50–51",
        8: "30–31;31–32;32–33;33;34;34–35;37–38;35–38;38;38",
        9: "39;39–40;40–41;41–44;50–51;45–46;46–47;47–48, 50;48–50;45, 51–52",
    },
    "TECHNOLOGY": {
        6: "17;17;17;17;18", 7: "18;18–19;19;19;19–20",
        8: "20;20–21;21;21;21", 9: "22;22;22;22",
    },
    "PHYSICAL_EDUCATION": {
        6: "13–14;13–14;14;14", 7: "15–16;15;15;15–16",
        8: "16–17;16–17;16–17;16–17", 9: "18;18;18;18",
    },
    # ARTS combines two issued programs. Entries 1–3 are Music, 4–5 Visual Art.
    "ARTS": {
        6: "21;21–23;23–24;25–26;26–27", 7: "24;24–26;26;28–29;29–30",
        8: "27;27–28;28–29;30–33;33–34", 9: "29–30;30–31;31–32;34–36;36–37",
    },
    "EXPERIENTIAL_GUIDANCE": {
        6: "23;23–24;24;24;24–25", 7: "25;26;26;27;27",
        8: "28;28–29;29;29;30", 9: "30–31;31;31–32;32;32–33",
    },
    "FOREIGN_LANGUAGE_1": {
        6: "32–34;32–34;32–34;32–34;32–34;33–34",
        7: "34–36;34–36;34–36;34–36;34–36;35–36",
        8: "36–38;36–38;36–38;36–38;36–38;37–38",
        9: "38–40;38–40;38–40;38–40;38–40;39–41",
    },
}
AMENDMENT = "https://datafiles.chinhphu.vn/cpp/files/vbpq/2025/9/17-bgddt.pdf"
HISTORY_SOURCE = "https://storage-edu.vnpt.vn/edu-vtu/4803/2023/Thongtu32/5.-chuong-trinh-mon-lich-su-dia-ly.pdf"
INFO_SOURCE = "https://fileth.hcm.shieldix.app/data/hcmedu/thleductho/attachments/2019_8/16_cttin_hoc_18201919.pdf"
SPORT_SOURCE = "https://qnu.edu.vn/Resources/Docs/SubDomain/ksp/19.%20CT_Giao%20duc%20the%20chat.pdf"
CORRECTIONS = {
    ("MATH", 6, 8): ("Thực hành hình phẳng và đo lường",
        "Vận dụng tính đối xứng, quan hệ thẳng hàng và đo đạc diện tích các hình đã học trong tình huống thực tế."),
    ("HISTORY_GEOGRAPHY", 6, 5): (None,
        "Trình bày sự thành lập, tổ chức nhà nước và đời sống cư dân Văn Lang, Âu Lạc."),
    ("HISTORY_GEOGRAPHY", 8, 1): (None,
        "Trình bày vị trí, phạm vi lãnh thổ Việt Nam và các tỉnh, thành phố; giải thích đặc điểm, phân hóa địa hình."),
    ("HISTORY_GEOGRAPHY", 8, 2): (None,
        "Đọc biểu đồ khí hậu, phân tích khí hậu, sông ngòi và tác động của biến đổi khí hậu tới tự nhiên Việt Nam."),
    ("HISTORY_GEOGRAPHY", 8, 6): (None,
        "Trình bày xung đột, khai phá vùng đất phía Nam, kinh tế, văn hóa và vai trò Nguyễn Huệ–Quang Trung."),
    ("HISTORY_GEOGRAPHY", 9, 1): (None,
        "Đọc dữ liệu dân số, phân bố dân cư; trình bày nguồn lao động, sử dụng lao động và hướng giải quyết việc làm."),
    ("HISTORY_GEOGRAPHY", 9, 2): (None,
        "Phân tích một nhân tố ảnh hưởng, sự phát triển và phân bố nông, lâm, thủy sản; tìm hiểu mô hình sản xuất hiệu quả."),
    ("HISTORY_GEOGRAPHY", 9, 3): (None,
        "Xác định hình thức tổ chức lãnh thổ công nghiệp, tuyến giao thông và trình bày phát triển bưu chính viễn thông."),
    ("PHYSICAL_EDUCATION", 6, 1): ("Dinh dưỡng và an toàn tập luyện",
        "Nhận biết yếu tố dinh dưỡng ảnh hưởng đến tập luyện, phát triển thể chất; thực hiện vận động theo hướng dẫn."),
    ("PHYSICAL_EDUCATION", 7, 1): ("Môi trường tự nhiên và tập luyện",
        "Lựa chọn và sử dụng yếu tố môi trường tự nhiên có lợi cho sức khỏe trong tập luyện theo hướng dẫn."),
    ("PHYSICAL_EDUCATION", 8, 1): ("Dinh dưỡng phù hợp khi tập luyện",
        "Lựa chọn chế độ dinh dưỡng phù hợp bản thân khi tập luyện; điều chỉnh vận động theo hướng dẫn."),
    ("PHYSICAL_EDUCATION", 9, 1): ("Yếu tố tự nhiên, dinh dưỡng và rèn luyện",
        "Sử dụng yếu tố tự nhiên và dinh dưỡng để rèn luyện sức khỏe, phát triển thể lực theo hướng dẫn."),
}
SPORTS = [
    ("ATHLETICS", "Điền kinh"), ("GYMNASTICS", "Thể dục"), ("SWIMMING", "Bơi"),
    ("FOOTBALL", "Bóng đá"), ("VOLLEYBALL", "Bóng chuyền"), ("BASKETBALL", "Bóng rổ"),
    ("BADMINTON", "Cầu lông"), ("SHUTTLECOCK", "Đá cầu"), ("TABLE_TENNIS", "Bóng bàn"),
    ("MARTIAL_ARTS", "Võ theo chương trình trường"), ("SPORTS_DANCE", "Khiêu vũ thể thao"),
    ("AEROBICS", "Thể dục nhịp điệu"),
]


def quote(value):
    return "NULL" if value is None else "'" + str(value).replace("'", "''") + "'"


def values(rows):
    return ",\n".join("    (" + ", ".join(map(quote, row)) + ")" for row in rows)


def reference(code, grade, order):
    subject = "Âm nhạc" if code == "ARTS" and order <= 3 else "Mĩ thuật" if code == "ARTS" else code
    text = f"TT32, môn {subject}, mục V, lớp {grade}; PDF trang {PAGES[code][grade].split(';')[order - 1]}"
    if code == "HISTORY_GEOGRAPHY":
        text += f"; đối chiếu TT17/2025 Phụ lục II, PDF trang { {6: '8–9', 7: '9', 8: '9–10', 9: '10–14'}[grade] }"
    return text


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--sources-dir", type=Path, help="Local PDFs and .url files used for source mapping")
    args = parser.parse_args()
    db = sqlite3.connect(":memory:")
    db.row_factory = sqlite3.Row
    for file in sorted(MIGRATIONS.glob("*.sql")):
        if file.name[:4] <= "0027":
            db.executescript(file.read_text())
    topics = db.execute("""SELECT ct.*, s.code FROM curriculum_topics ct
      JOIN subjects s ON s.id=ct.subject_id WHERE ct.curriculum_variant_id IS NULL
      ORDER BY s.code, ct.grade, ct.order_index""").fetchall()
    assert len(topics) == 326
    grouped = defaultdict(list)
    for row in topics:
        key = (row["code"], row["grade"], row["order_index"])
        title, objective = CORRECTIONS.get(key, (None, None))
        source = HISTORY_SOURCE if row["code"] == "HISTORY_GEOGRAPHY" else row["source_url"]
        grouped[(row["code"], row["grade"])].append((row["id"], reference(*key), source,
                                                    title or row["title"], objective or row["learning_objective"]))
    correction_sql = "-- Source mapping and data corrections; does not delete progress or tasks.\n"
    for rows in grouped.values():
        correction_sql += "WITH reviewed(id, reference, url, title, objective) AS (VALUES\n" + values(rows) + "\n)\n"
        correction_sql += f"""UPDATE curriculum_topics SET
  source_reference = (SELECT reference FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_url = (SELECT url FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  title = (SELECT title FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  learning_objective = (SELECT objective FROM reviewed WHERE reviewed.id = curriculum_topics.id),
  source_reviewed_on = '{REVIEW_DATE}'
WHERE id IN (SELECT id FROM reviewed);

"""
    correction_sql += f"""UPDATE curriculum_topics SET curriculum_version = '{VERSION}; sửa đổi TT 17/2025/TT-BGDĐT'
WHERE subject_id IN (SELECT id FROM subjects WHERE code = 'HISTORY_GEOGRAPHY');
UPDATE curriculum_variants SET source_url = '{INFO_SOURCE}', source_reference =
  'TT32, Tin học, lớp ' || (SELECT grade FROM subjects s WHERE s.id = curriculum_variants.subject_id) ||
  ', chủ đề E; PDF trang ' || CASE WHEN subject_id IN (SELECT id FROM subjects WHERE grade=8) THEN '35–36' ELSE '38' END
WHERE subject_id IN (SELECT id FROM subjects WHERE code='INFORMATICS');
UPDATE curriculum_topics SET source_url = (SELECT source_url FROM curriculum_variants v WHERE v.id=curriculum_variant_id),
  source_reference = (SELECT source_reference FROM curriculum_variants v WHERE v.id=curriculum_variant_id)
WHERE curriculum_variant_id IN (SELECT v.id FROM curriculum_variants v JOIN subjects s ON s.id=v.subject_id WHERE s.code='INFORMATICS');

"""
    additional = [
        ("SCIENCE", 9, 14, "Phi kim và sự khác biệt với kim loại",
         "Nêu tính chất, ứng dụng cơ bản của phi kim và so sánh với kim loại qua ví dụ phù hợp.", 120, "64"),
        ("SCIENCE", 9, 15, "Vỏ Trái Đất, tài nguyên và chu trình carbon",
         "Mô tả tài nguyên vỏ Trái Đất, đá vôi, công nghiệp silicate, chu trình carbon và ý nghĩa tiết kiệm tài nguyên.", 180, "65"),
        ("FOREIGN_LANGUAGE_1", 7, 7, "Tiếng Anh: các nguồn năng lượng",
         "Nghe, đọc và trao đổi thông tin đơn giản về nguồn năng lượng và cách sử dụng phù hợp.", 120, "34–36"),
        ("FOREIGN_LANGUAGE_1", 8, 7, "Tiếng Anh: khoa học, công nghệ và hành tinh",
         "Trao đổi ý kiến, đọc và viết thông tin ngắn về khoa học, công nghệ và sự sống trên hành tinh khác.", 150, "36–38"),
    ]
    for code, grade, order, title, objective, minutes, pages in additional:
        topic_id = str(uuid5(NAMESPACE_URL, f"ai-study-planner/source-audit/{grade}/{code}/{order}"))
        source = next(row["source_url"] for row in topics if row["code"] == code)
        ref = f"TT32, môn {code}, mục V, lớp {grade}; PDF trang {pages}"
        correction_sql += f"""INSERT INTO curriculum_topics(id, grade, subject_id, title, learning_objective,
  estimated_minutes, order_index, curriculum_version, source_url, review_status, source_reference, source_reviewed_on)
SELECT '{topic_id}', {grade}, id, {quote(title)}, {quote(objective)}, {minutes}, {order},
  {quote(VERSION)}, {quote(source)}, 'verified', {quote(ref)}, '{REVIEW_DATE}'
FROM subjects WHERE code = '{code}' AND grade = {grade}
  AND NOT EXISTS (SELECT 1 FROM curriculum_topics WHERE id = '{topic_id}');
"""
    (MIGRATIONS / "0028_curriculum_source_audit_d1.sql").write_text(correction_sql)
    sport_sql = "-- Optional school sports; summaries supplement supervised lessons, not a prescribed training load.\n"
    for grade in range(6, 10):
        pages = {6: "13–14", 7: "15–16", 8: "16–17", 9: "18–19"}[grade]
        variants, sport_topics = [], []
        for index, (code, name) in enumerate(SPORTS):
            variant_id = str(uuid5(NAMESPACE_URL, f"ai-study-planner/sport/{grade}/{code}"))
            ref = f"TT32, Giáo dục thể chất, mục V, lớp {grade}, thể thao tự chọn; PDF trang {pages}"
            variants.append((variant_id, code, name, ref))
            for part in (0, 1):
                topic_id = str(uuid5(NAMESPACE_URL, f"ai-study-planner/sport-topic/{grade}/{code}/{part}"))
                title = name + (": kiến thức và điều luật" if part == 0 else ": phối hợp và tự đánh giá")
                objective = (f"Ôn điều luật cơ bản của {name.lower()} theo tài liệu trường; nhận biết yêu cầu khi tham gia theo hướng dẫn giáo viên."
                    if part == 0 else f"Ôn động tác bổ trợ, phối hợp và nhận xét kết quả trong {name.lower()} theo nội dung trường đang dạy.")
                sport_topics.append((topic_id, variant_id, 100 + index * 2 + part, title, objective))
        sport_sql += "WITH seed(id, code, name, reference) AS (VALUES\n" + values(variants) + "\n)\n"
        sport_sql += f"""INSERT INTO curriculum_variants(id, subject_id, code, name, source_url, source_reference)
SELECT seed.id, s.id, seed.code, seed.name, {quote(SPORT_SOURCE)}, seed.reference
FROM seed JOIN subjects s ON s.grade={grade} AND s.code='PHYSICAL_EDUCATION'
WHERE NOT EXISTS (SELECT 1 FROM curriculum_variants v WHERE v.id=seed.id);
"""
        sport_sql += "WITH seed(id, variant_id, ordering, title, objective) AS (VALUES\n" + values(sport_topics) + "\n)\n"
        sport_sql += f"""INSERT INTO curriculum_topics(id, grade, subject_id, title, learning_objective,
  estimated_minutes, order_index, curriculum_version, source_url, review_status,
  curriculum_variant_id, source_reference, source_reviewed_on)
SELECT seed.id, {grade}, v.subject_id, seed.title, seed.objective, 90, seed.ordering,
  {quote(VERSION)}, v.source_url, 'verified', v.id, v.source_reference, '{REVIEW_DATE}'
FROM seed JOIN curriculum_variants v ON v.id=seed.variant_id
WHERE NOT EXISTS (SELECT 1 FROM curriculum_topics ct WHERE ct.id=seed.id);

"""
    (MIGRATIONS / "0029_seed_school_sports_d1.sql").write_text(sport_sql)
    db.executescript(correction_sql)
    db.executescript(sport_sql)
    sources = []
    if args.sources_dir:
        for file in sorted(args.sources_dir.glob("*.url")):
            pdf = file.with_suffix(".pdf")
            sources.append({"url": file.read_text().strip(), "sha256": hashlib.sha256(pdf.read_bytes()).hexdigest()})
    result = db.execute("""SELECT ct.id, ct.grade, s.code AS subject_code, ct.title, ct.learning_objective,
      ct.source_url, ct.source_reference, ct.source_reviewed_on, v.code AS variant_code
      FROM curriculum_topics ct JOIN subjects s ON s.id=ct.subject_id
      LEFT JOIN curriculum_variants v ON v.id=ct.curriculum_variant_id
      ORDER BY s.code, ct.grade, ct.order_index""").fetchall()
    assert len(result) == 449 and not db.execute("PRAGMA foreign_key_check").fetchall()
    artifact = {"kind": "program_source_mapping_by_codex", "reviewed_on": REVIEW_DATE,
                "scope": "Broad revision units compared to MoET programs. No teacher certification or textbook completeness claim.",
                "sources": sources, "topics": [dict(row) for row in result]}
    (ROOT / "document/CURRICULUM_SOURCE_AUDIT.json").write_text(json.dumps(artifact, ensure_ascii=False, indent=2) + "\n")
    print("Built migrations 0028–0029 and 449 source mappings; 67 school variants; no FK errors in SQL sanity check.")


if __name__ == "__main__":
    main()
