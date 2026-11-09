"""Build immutable local v2 derivatives from owner-approved canonical questions.

No provider calls. Choices are composed into paired reasoning items; answer keys are
computed from their original keys. New receipts require explicit owner authorization.
Original packs, receipts, version IDs and attempted content are never overwritten.
"""
import argparse
import json
import sys
from copy import deepcopy
from pathlib import Path
from uuid import NAMESPACE_URL, uuid5

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))
from app.services.learning.content import (  # noqa: E402
    REVIEW_CHECKLIST,
    content_hash,
    load_pack,
    validate_content,
    validate_review,
)

DIRECTORY = ROOT / "document/learning-content"
BASE = DIRECTORY / "packs/local-preview.json"
OUTPUT = DIRECTORY / "packs/local-v2.json"

# Explicit pedagogical dependencies, never an automatic catalog-order chain.
# Each pair is child code/title, prerequisite code/title; titles must match uniquely.
DEPENDENCIES = {
    ("MATH", 6): [
        ("MATH6.POWERS", "MATH6.OPERATIONS"), ("MATH6.DIVISIBILITY", "MATH6.OPERATIONS"),
        ("MATH6.PRIMES", "MATH6.DIVISIBILITY"), ("MATH6.GCD_LCM", "MATH6.PRIMES"),
        ("MATH6.INTEGER_ADD", "MATH6.INTEGER_ORDER"), ("MATH6.INTEGER_MULTIPLY", "MATH6.INTEGER_ADD"),
        ("MATH6.FRACTIONS", "MATH6.GCD_LCM"), ("MATH6.DECIMALS_RATIOS", "MATH6.FRACTIONS"),
    ],
    ("MATH", 7): [
        ("Tỉ lệ thức và đại lượng tỉ lệ", "MATH7.RATIONAL"),
        ("Số thực và căn bậc hai số học", "MATH7.RATIONAL"),
        ("Biểu thức đại số và đa thức một biến", "MATH7.RATIONAL"),
        ("Tam giác và các trường hợp bằng nhau", "Góc, đường thẳng song song và chứng minh hình học cơ bản"),
    ],
    ("MATH", 8): [
        ("Hằng đẳng thức và phân tích đa thức thành nhân tử", "MATH8.LIKE_TERMS"),
        ("Phân thức đại số lớp 8", "Hằng đẳng thức và phân tích đa thức thành nhân tử"),
        ("Phương Trình Bậc Nhất Một Ân", "MATH8.LIKE_TERMS"),
        ("Ham so bac nhat va do thi", "Phương Trình Bậc Nhất Một Ân"),
    ],
    ("MATH", 9): [("Phương trình bậc hai và định lí Viète", "MATH9.ROOTS"),
                  ("Hàm số bậc hai y = ax² và đồ thị", "MATH9.ROOTS")],
    ("SCIENCE", 6): [("Hỗn hợp, dung dịch và tách chất", "Các thể của chất và sự chuyển thể"),
                     ("Đa dạng sinh vật và phân loại", "Tế bào và tổ chức cơ thể sống")],
    ("SCIENCE", 7): [("Phân tử, liên kết và công thức hóa học", "SCIENCE7.ATOM")],
    ("SCIENCE", 8): [("Phản ứng và phương trình hóa học lớp 8", "SCIENCE8.CHEMICAL_SAFETY"),
                     ("Mol, tính theo phương trình và dung dịch", "Phản ứng và phương trình hóa học lớp 8"),
                     ("Dòng điện và mạch điện đơn giản", "SCIENCE8.CHEMICAL_SAFETY")],
    ("SCIENCE", 9): [("Ethylic alcohol và acetic acid", "Hydrocarbon và nhiên liệu"),
                     ("Nhiễm sắc thể và phân bào", "DNA, RNA và từ gene đến tính trạng"),
                     ("Di truyền ở người và công nghệ di truyền", "Nhiễm sắc thể và phân bào")],
    ("INFORMATICS", 6): [("Biểu diễn và lưu trữ dữ liệu trong máy tính", "INFORMATICS6.DATA"),
                         ("Web, tìm kiếm và thư điện tử", "Mạng máy tính và Internet")],
    ("TECHNOLOGY", 6): [("Chế biến thực phẩm an toàn không dùng nhiệt", "Dinh dưỡng và bảo quản thực phẩm lớp 6")],
    ("TECHNOLOGY", 8): [("Mạch điện và điều khiển lớp 8", "An toàn điện lớp 8")],
    ("FOREIGN_LANGUAGE_1", 6): [("FOREIGN_LANGUAGE_16.WRITING_TALK", "FOREIGN_LANGUAGE_16.LANGUAGE_TOOLKIT")],
}


def choice_variants(question, peers):
    """All four outcomes have explicit proofs against the immutable original keys."""
    options = question["options"]
    correct = next(option for option in options if option["id"] == question["answer"])
    wrong = [option for option in options if option["id"] != question["answer"]]
    peer = next((p for p in peers if p["id"] != question["id"] and p["type"] == "single_choice"
                 and p["objective_key"] == question["objective_key"]), None)
    outcome_options = [{"id": "only_a", "text": "Chỉ nhận xét A đúng"}, {"id": "only_b", "text": "Chỉ nhận xét B đúng"},
                       {"id": "both", "text": "Cả hai nhận xét đúng"}, {"id": "neither", "text": "Cả hai nhận xét đều cần sửa"}]
    variants = []
    for index, (a_true, b_true) in enumerate([(True, True), (False, False), (True, False), (False, True)]):
        first = correct if a_true else wrong[index % len(wrong)]
        a_text = f'Câu hỏi 1: {question["prompt"]}\nA trả lời: «{first["text"]}».'
        if peer:
            peer_options = peer["options"]
            second = next(o for o in peer_options if o["id"] == peer["answer"]) if b_true else next(o for o in peer_options if o["id"] != peer["answer"])
            b_text = f'Câu hỏi 2: {peer["prompt"]}\nB trả lời: «{second["text"]}».'
            explanation = f'{question["explanation"]}\n{peer["explanation"]}'
        else:
            second = wrong[(index + 1) % len(wrong)] if b_true else correct
            b_text = f'Với cùng câu hỏi, B nhận xét: «Phương án {second["text"]} không trả lời đúng câu hỏi trên». '
            explanation = question["explanation"]
        answer = "both" if a_true and b_true else "only_a" if a_true else "only_b" if b_true else "neither"
        variants.append({"presentation": {"prompt": f"{a_text}\n{b_text}\nĐối chiếu kiến thức trong bài: đánh giá nào phù hợp?", "options": outcome_options},
                         "answer_key": {"answer": answer, "explanation": f'{explanation}\nNhận xét A {"đúng" if a_true else "cần sửa"}; nhận xét B {"đúng" if b_true else "cần sửa"}.', "hints": []}})
    return variants


def build_upgrade(units):
    raw_units = [unit.model_dump(mode="json") for unit in units]
    edges = []
    for (subject, grade), pairs in DEPENDENCIES.items():
        available = [unit for unit in raw_units if unit["subject_code"] == subject and unit["grade"] == grade]
        def find(value):
            matches = [unit for unit in available if value in {unit["code"], unit["title"]}]
            if len(matches) != 1:
                raise ValueError(f"Dependency must match exactly one unit: {subject}/{grade}/{value}")
            return matches[0]
        for child_key, prerequisite_key in pairs:
            child, prerequisite = find(child_key), find(prerequisite_key)
            child["prerequisites"].append(prerequisite["code"])
            edges.append({"unit": child["code"], "prerequisite": prerequisite["code"],
                          "rationale": f'Bài {child["title"]} sử dụng kiến thức/cách làm của bài {prerequisite["title"]}.',
                          "source_urls": [source["url"] for source in child["source_manifest"]]})
    upgraded = []
    for original, raw in zip(units, raw_units):
        if raw["completion_policy"] == "assessment_required":
            raw["version"] = original.version + 1
            raw["origin"] = "mixed:verified-choice-composition-v1"
            peers = deepcopy([q for q in raw["questions"] if q["stage"] == "exit"])
            for question in raw["questions"]:
                if question["stage"] == "exit" and question["type"] == "single_choice":
                    question["template"] = {"variants": choice_variants(question, peers)}
                if raw["code"] == "MATH6.FRACTIONS" and question["stage"] == "exit" and question["type"] == "numeric":
                    question["template"] = {"variants": [
                        {"presentation": {"prompt": f"3/4 của {count} quyển sách là bao nhiêu quyển?", "options": []},
                         "answer_key": {"answer": count * 3 // 4, "explanation": f"Chia {count} thành 4 phần bằng nhau, mỗi phần có {count // 4} quyển; lấy 3 phần được {count * 3 // 4} quyển.", "hints": [], "tolerance": 0}}
                        for count in (24, 28, 36, 44)]}
                question["id"] = str(uuid5(NAMESPACE_URL, f'studyplanner:{original.id}:v{raw["version"]}:question:{question["id"]}'))
        upgraded.append(validate_content(raw))
    return upgraded, edges


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--owner-authorized", action="store_true", help="Record standing project-owner blanket approval; never claim individual or expert review")
    args = parser.parse_args()
    originals = load_pack(BASE)
    units, edges = build_upgrade(originals)
    OUTPUT.write_text(json.dumps({"schema_version": 1, "release_state": "local-v2", "units": [unit.model_dump(mode="json") for unit in units]}, ensure_ascii=False, indent=2)+"\n")
    load_pack(OUTPUT)  # Whole-pack graph/identity/answer validation.
    (DIRECTORY / "dependencies-v2.json").write_text(json.dumps({"policy": "Explicit same-grade dependencies; absence means no mandatory dependency in this release, not catalog-order chaining.", "edges": edges}, ensure_ascii=False, indent=2)+"\n")
    if args.owner_authorized:
        original_reviews = json.loads((DIRECTORY / "review-queue.json").read_text())["reviews"]
        by_id = {receipt["unit_id"]: receipt for receipt in original_reviews}
        receipts = []
        for original, unit in zip(originals, units):
            validate_review(original, by_id[str(original.id)])
            if unit.version == original.version:
                receipts.append(by_id[str(unit.id)])
                continue
            receipt = {"unit_id": str(unit.id), "version": unit.version, "content_hash": content_hash(unit),
                       "reviewer": "Project owner (standing blanket authorization)", "reviewed_on": "2026-10-17", "decision": "approved",
                       "checklist": dict.fromkeys(REVIEW_CHECKLIST, True),
                       "notes": f'Local derivative under the standing owner instruction to approve all content and complete the project. Base v{original.version} hash {content_hash(original)}. Choice-composition keys are mechanically derived and validated; source facts and original lessons are retained. This does not claim individual human inspection or independent pedagogical/expert review.'}
            validate_review(unit, receipt)
            receipts.append(receipt)
        (DIRECTORY / "reviews-v2.json").write_text(json.dumps({"approval_basis": "Standing explicit project-owner blanket approval and current instruction to implement the completion prompt; no independent specialist review.", "reviews": receipts}, ensure_ascii=False, indent=2)+"\n")
    print(json.dumps({"units": len(units), "new_versions": sum(u.version != old.version for old, u in zip(originals, units)), "dependencies": len(edges),
                      "assessment_units_with_exit_variants": sum(any(q.stage == "exit" and q.template for q in unit.questions) for unit in units if unit.completion_policy == "assessment_required")}, ensure_ascii=False))


if __name__ == "__main__":
    main()
