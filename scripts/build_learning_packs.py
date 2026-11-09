"""Build original local preview lessons. This command never approves curriculum."""

import csv
import json
import sys
from pathlib import Path
from uuid import NAMESPACE_URL, uuid5

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))
from app.services.learning.content import (  # noqa: E402
    content_hash,
    load_pack,
    pack_summary,
    validate_content,
)

PACK_DIR = ROOT / "document" / "learning-content" / "packs"


def uid(value):
    return str(uuid5(NAMESPACE_URL, f"studyplanner:learning:{value}"))


def number(prompt, answer, explanation, objective="apply", hints=None):
    return {"type": "numeric", "prompt": prompt, "answer": answer, "explanation": explanation,
            "objective_key": objective, "options": [], "hints": hints or []}


def choice(prompt, options, answer, explanation, objective="recognize", hints=None):
    return {"type": "single_choice", "prompt": prompt, "options": [{"id": chr(97 + index), "text": text} for index, text in enumerate(options)],
            "answer": chr(97 + answer), "explanation": explanation, "objective_key": objective, "hints": hints or []}


def fill(prompt, answer, explanation, objective="apply", hints=None):
    return {"type": "short_fill", "prompt": prompt, "answer": answer, "explanation": explanation,
            "objective_key": objective, "options": [], "hints": hints or []}


def topic_lookup():
    with (ROOT / "document" / "CURRICULUM_REVIEW_QUEUE.csv").open(encoding="utf-8-sig", newline="") as file:
        return list(csv.DictReader(file))


def unit(catalog, *, code, grade, subject, topic_title, title, explanation, example, summary, questions,
         objectives=None, prerequisites=None, difficulty=1, order=1, activity=None, completion_policy="assessment_required"):
    topic = next(row for row in catalog if int(row["grade"]) == grade and row["subject_code"] == subject and row["topic_title"] == topic_title)
    objectives = objectives or ([("recognize", "Nhận diện mục đích, điều kiện và giới hạn an toàn của hoạt động."),
                                ("apply", "Thực hiện hoặc lập kế hoạch hoạt động, mô tả bằng chứng và bước điều chỉnh.")]
                               if completion_policy == "activity_evidence" else
                               [("recognize", f"Nhận biết và giải thích kiến thức trong phiên: {title.lower()}."),
                                ("apply", f"Vận dụng kiến thức trong phiên {title.lower()} vào câu hỏi hoặc tình huống mới.")])
    blocks = [
        {"id": "concept", "type": "explanation", "title": "Khám phá kiến thức", "body": explanation},
        {"id": "example", "type": "worked_example", "title": "Ví dụ từng bước", "body": example},
    ]
    if activity:
        blocks.append({"id": "activity", "type": "guided_practice", "title": "Hoạt động có bằng chứng", "body": activity})
    blocks.append({"id": "summary", "type": "summary", "title": "Điều cần nhớ", "body": summary})
    cooked_questions = []
    for index, question in enumerate(questions):
        stage = "warmup" if index == 0 else "practice" if index in (1, 2) else "exit"
        question = dict(question)
        if index >= 4:
            question["objective_key"] = "apply"
        cooked_questions.append({"id": uid(f"{code}:v1:q{index + 1}"), **question, "stage": stage, "required": True, "weight": 1})
    raw = {"id": uid(code), "topic_id": topic["topic_id"], "code": code, "title": title, "grade": grade,
           "subject_code": subject, "estimated_minutes": 25 if len(questions) > 6 else 20, "difficulty": difficulty,
           "objectives": [{"key": key, "text": text} for key, text in objectives], "prerequisites": prerequisites or [],
           "blocks": blocks, "questions": cooked_questions,
           "source_manifest": [{"title": topic["curriculum_version"], "url": topic["source_url"], "section": topic.get("source_reference") or topic["topic_title"]}],
           "schema_version": 1, "version": 1, "status": "draft", "origin": "manual_original", "order_index": order,
           "completion_policy": completion_policy}
    return validate_content(raw, topic).model_dump(mode="json")


def math6_units(catalog):
    natural = "Số tự nhiên, tập hợp và phép tính"
    divisibility = "Tính chia hết, số nguyên tố và ước bội"
    integers = "Số nguyên và phép tính"
    specs = [
        ("SETS", natural, "Tập hợp và kí hiệu thuộc", 1,
         "Một tập hợp là một nhóm các đối tượng được xác định rõ. Các đối tượng gọi là phần tử. Ta đặt tên tập hợp bằng chữ in hoa, viết phần tử trong ngoặc nhọn và ngăn bởi dấu chấm phẩy. Ví dụ A = {0; 2; 4; 6} là tập hợp các số tự nhiên chẵn nhỏ hơn 8. Một phần tử chỉ viết một lần; đổi thứ tự không tạo tập hợp khác. Kí hiệu 2 ∈ A đọc là '2 thuộc A'; 3 ∉ A đọc là '3 không thuộc A'. Tập hợp số tự nhiên N = {0; 1; 2; 3; ...}; trong phiên này N có số 0. Khi đề có hai điều kiện, phần tử phải thỏa mãn cả hai: số tự nhiên, lớn hơn 2 và nhỏ hơn 6 là 3, 4, 5. 'Nhỏ hơn 6' không bao gồm 6. Không nhầm số phần tử với tổng các phần tử.",
         "Tìm tập hợp B các số tự nhiên lớn hơn 1 và nhỏ hơn 5. Bước 1: xét các số 0, 1, 2, 3, 4, 5. Bước 2: bỏ 0, 1 vì không lớn hơn 1; bỏ 5 vì không nhỏ hơn 5. Bước 3: B = {2; 3; 4}. B có 3 phần tử, tổng các phần tử là 9. Ta có 3 ∈ B, 5 ∉ B. Viết {4; 2; 3} vẫn là B.",
         "Phần tử phải thỏa mọi điều kiện. Không lặp phần tử. Phân biệt số phần tử với giá trị của phần tử và tổng các phần tử.",
         [choice("Số nào thuộc tập hợp N = {0; 1; 2; ...}?", ["-1", "0", "1,5"], 1, "N có 0 và các số tự nhiên dương."),
          number("Tập hợp A = {1; 3; 5; 7} có bao nhiêu phần tử?", 4, "Có bốn số khác nhau: 1, 3, 5, 7.", hints=["Đếm các số khác nhau, không cộng chúng."]),
          choice("Cho B = {0; 2; 4}. Kết luận nào đúng?", ["3 ∈ B", "2 ∈ B", "0 ∉ B"], 1, "2 được liệt kê trong B nên 2 ∈ B."),
          choice("Tập hợp số tự nhiên nhỏ hơn 3 là tập hợp nào?", ["{1; 2; 3}", "{0; 1; 2}", "{0; 1; 2; 3}"], 1, "0, 1, 2 nhỏ hơn 3; số 3 không thỏa điều kiện."),
          number("Có bao nhiêu số tự nhiên lớn hơn 3 và nhỏ hơn 8?", 4, "Các số là 4, 5, 6, 7, gồm 4 phần tử."),
          choice("Tập hợp nào bằng {2; 5; 8}?", ["{5; 8; 2}", "{2; 5}", "{2; 5; 8; 9}"], 0, "Thứ tự không quan trọng, nhưng phải có đúng cùng các phần tử."),
          number("Tập hợp các số tự nhiên chẵn nhỏ hơn 7 có bao nhiêu phần tử?", 4, "Các phần tử là 0, 2, 4, 6; 0 cũng là số chẵn.")]),
        ("COMPARE", natural, "Giá trị theo hàng và so sánh số tự nhiên", 2,
         "Hệ thập phân dùng mười chữ số 0 đến 9. Giá trị của chữ số phụ thuộc vị trí: hàng đơn vị, chục, trăm, nghìn. Số 4 507 = 4 × 1000 + 5 × 100 + 0 × 10 + 7. Chữ số 0 giữ vị trí dù không đóng góp vào tổng. So sánh hai số tự nhiên: số có nhiều chữ số hơn lớn hơn (không tính các số 0 viết thêm trước số); nếu cùng số chữ số, so từ trái sang phải đến vị trí đầu tiên khác nhau. Trên tia số, số nằm bên phải lớn hơn số bên trái. Phải phân biệt chữ số 5 với giá trị 500 của nó khi ở hàng trăm.",
         "So sánh 7 405 và 7 450. Hai số đều có bốn chữ số. Hàng nghìn cùng là 7, hàng trăm cùng là 4. Hàng chục lần lượt là 0 và 5, nên 7 405 < 7 450. Không cần so hàng đơn vị. Trong số 7 405, giá trị chữ số 4 là 400, còn chữ số 5 có giá trị 5.",
         "So số chữ số trước, rồi so từ trái sang phải. Giá trị theo hàng = chữ số × giá trị hàng.",
         [number("Số liền sau của 99 là số nào?", 100, "Số liền sau bằng số đã cho cộng 1."),
          number("Trong số 6 284, chữ số 2 có giá trị bao nhiêu?", 200, "Chữ số 2 ở hàng trăm nên có giá trị 2 × 100."),
          choice("So sánh 980 và 1 002: kết luận nào đúng?", ["980 > 1 002", "980 = 1 002", "980 < 1 002"], 2, "980 có ba chữ số, 1 002 có bốn chữ số."),
          choice("Số nào lớn nhất?", ["5 309", "5 390", "5 039"], 1, "5 390 lớn nhất khi so lần lượt hàng nghìn, trăm, chục."),
          number("Giá trị của chữ số 7 trong số 17 406 là bao nhiêu?", 7000, "Chữ số 7 ở hàng nghìn nên bằng 7 × 1000."),
          number("Tính 3 × 1000 + 6 × 10 + 2.", 3062, "Hàng trăm bằng 0 nên số viết là 3 062."),
          choice("Sắp xếp tăng dần nào đúng?", ["408; 480; 804", "480; 408; 804", "804; 480; 408"], 0, "408 < 480 < 804 theo giá trị hàng.")]),
        ("OPERATIONS", natural, "Thứ tự thực hiện phép tính", 3,
         "Với biểu thức không có ngoặc: tính lũy thừa trước, nhân và chia tiếp theo, cộng và trừ sau cùng. Các phép cùng mức ưu tiên được tính từ trái sang phải. Vì vậy chia không luôn đứng trước nhân, cộng không luôn đứng trước trừ. Với ngoặc, thực hiện từ trong ra ngoài: ngoặc tròn, rồi ngoặc vuông, ngoặc nhọn. Đọc cấu trúc trước khi tính để tránh thay đổi biểu thức. Khi trừ trong số tự nhiên, số bị trừ phải không nhỏ hơn số trừ. Có thể kiểm tra bằng ước lượng hoặc tính lại với thứ tự đã đánh dấu.",
         "Tính 30 - 2 × (4 + 3). Bước 1: ngoặc 4 + 3 = 7. Bước 2: nhân 2 × 7 = 14. Bước 3: trừ 30 - 14 = 16. Nếu tính 30 - 2 trước sẽ làm thay đổi ý nghĩa phép tính. Với 24 : 6 × 2, tính từ trái sang phải: 24 : 6 = 4, rồi 4 × 2 = 8.",
         "Ngoặc → lũy thừa → nhân/chia → cộng/trừ. Cùng mức ưu tiên thì đi từ trái sang phải.",
         [number("Tính 3 × 4.", 12, "Ba nhóm, mỗi nhóm bốn, có 12."),
          number("Tính 5 + 3 × 4.", 17, "Nhân 3 × 4 = 12 trước, rồi cộng 5.", hints=["Phép nào có ưu tiên cao hơn cộng?"]),
          number("Tính (5 + 3) × 4.", 32, "Tính ngoặc 5 + 3 = 8, sau đó nhân 4."),
          choice("Trong biểu thức 18 - 2 × 5, phép nào làm trước?", ["18 - 2", "2 × 5", "18 - 5"], 1, "Nhân được ưu tiên trước trừ."),
          number("Tính 36 : 6 × 3.", 18, "Tính từ trái sang phải: 36 : 6 = 6; 6 × 3 = 18."),
          number("Tính 40 - 3 × (6 + 2).", 16, "Ngoặc bằng 8, tích bằng 24, rồi 40 - 24 = 16."),
          number("Tính 8 + 12 : 3 - 2.", 10, "Chia được 4; 8 + 4 - 2 = 10.")]),
        ("POWERS", natural, "Lũy thừa với số mũ tự nhiên", 4,
         "Lũy thừa a^n là tích của n thừa số a, với n là số tự nhiên dương. a gọi là cơ số, n gọi là số mũ. Ví dụ 2^4 = 2 × 2 × 2 × 2 = 16. Không nhầm a^n với a × n. Số mũ 1 cho a^1 = a. Với a khác 0, a^0 = 1; phiên này không xét 0^0. Nhân hai lũy thừa cùng cơ số: a^m × a^n = a^(m+n). Chia hai lũy thừa cùng cơ số khác 0, m ≥ n: a^m : a^n = a^(m-n). Đây là quy tắc cho cùng cơ số, không áp dụng trực tiếp cho khác cơ số.",
         "Tính 3^2 × 3^3. Viết thành (3 × 3) × (3 × 3 × 3), có năm thừa số 3, nên bằng 3^5 = 243. Tính 2^5 : 2^2: rút hai thừa số 2 chung, còn 2^3 = 8. Trước khi dùng quy tắc, kiểm tra cùng cơ số.",
         "a^n là phép nhân lặp. Nhân cùng cơ số thì cộng số mũ; chia cùng cơ số thì trừ số mũ, với điều kiện phù hợp.",
         [number("Tính 2 × 2 × 2.", 8, "Tích ba thừa số 2 là 8."),
          number("Tính 4^2.", 16, "4^2 = 4 × 4, không phải 4 × 2."),
          number("Tính 2^3 × 2^2.", 32, "Cộng số mũ: 2^(3+2) = 2^5 = 32."),
          choice("Trong 5^3, số nào là số mũ?", ["5", "3", "15"], 1, "3 là số lần cơ số 5 xuất hiện trong tích."),
          number("Tính 3^3.", 27, "3 × 3 × 3 = 27."),
          number("Tính 5^4 : 5^2.", 25, "5^(4-2) = 5^2 = 25."),
          number("Với 7 khác 0, tính 7^0.", 1, "Mọi cơ số khác 0 nâng lên số mũ 0 đều bằng 1.")]),
        ("DIVISIBILITY", divisibility, "Dấu hiệu chia hết cho 2, 3, 5 và 9", 1,
         "a chia hết cho b nghĩa là a : b không có dư, b khác 0. Số tự nhiên chia hết cho 2 khi chữ số tận cùng là 0, 2, 4, 6, 8; chia hết cho 5 khi tận cùng là 0 hoặc 5. Chia hết cho 3 khi tổng chữ số chia hết cho 3; chia hết cho 9 khi tổng chữ số chia hết cho 9. Chia hết cho 9 luôn kéo theo chia hết cho 3, nhưng chiều ngược lại không đúng: 12 chia hết cho 3 mà không chia hết cho 9. Muốn chia hết đồng thời cho 2 và 5 thì tận cùng phải là 0. Luôn đọc đề yêu cầu một hay nhiều điều kiện.",
         "Xét 630: tận cùng 0 nên chia hết cho 2 và 5. Tổng chữ số là 6 + 3 + 0 = 9 nên cũng chia hết cho 3 và 9. Xét 124: tận cùng 4 nên chia hết cho 2; tổng chữ số 1 + 2 + 4 = 7 nên không chia hết cho 3 hoặc 9; tận cùng không phải 0 hoặc 5 nên không chia hết cho 5.",
         "2 và 5: xem chữ số cuối. 3 và 9: xem tổng chữ số. Điều kiện đồng thời phải cùng đúng.",
         [number("Chia 12 cho 3 được thương bao nhiêu?", 4, "12 = 3 × 4 nên thương là 4."),
          choice("Số nào chia hết cho 5?", ["132", "145", "148"], 1, "145 tận cùng là 5."),
          choice("Số 123 chia hết cho số nào trong các số sau?", ["2", "3", "5"], 1, "Tổng chữ số là 6, chia hết cho 3."),
          choice("Số nào chia hết cho cả 2 và 5?", ["135", "142", "150"], 2, "150 tận cùng 0, thỏa cả hai dấu hiệu."),
          choice("Số nào chia hết cho 9?", ["234", "235", "236"], 0, "2 + 3 + 4 = 9, chia hết cho 9."),
          number("Có bao nhiêu số chia hết cho 3 trong 21, 22, 23, 24?", 2, "21 và 24 có tổng chữ số chia hết cho 3."),
          choice("Phát biểu nào đúng?", ["Chia hết cho 3 luôn chia hết cho 9", "Chia hết cho 9 luôn chia hết cho 3", "Tận cùng 5 luôn chia hết cho 2"], 1, "9 là bội của 3 nên chia hết cho 9 kéo theo chia hết cho 3.")]),
        ("PRIMES", divisibility, "Số nguyên tố và phân tích thừa số nguyên tố", 2,
         "Ước của n là số tự nhiên khác 0 mà n chia hết cho nó. Số nguyên tố là số tự nhiên lớn hơn 1 chỉ có hai ước là 1 và chính nó. Hợp số là số tự nhiên lớn hơn 1 có nhiều hơn hai ước. Số 0 và 1 không là số nguyên tố, cũng không là hợp số. Số 2 là số nguyên tố chẵn duy nhất; các số chẵn lớn hơn 2 có ước 2 khác 1 và chính số đó. Phân tích một số ra thừa số nguyên tố bằng cách chia liên tiếp cho số nguyên tố. Kết quả cuối chỉ chứa các thừa số nguyên tố; có thể gộp các thừa số lặp thành lũy thừa. Kiểm tra bằng cách nhân lại.",
         "Phân tích 60: 60 : 2 = 30; 30 : 2 = 15; 15 : 3 = 5; 5 : 5 = 1. Vậy 60 = 2 × 2 × 3 × 5 = 2^2 × 3 × 5. Viết 60 = 6 × 10 là một phân tích tích, nhưng chưa phải thừa số nguyên tố vì 6 và 10 là hợp số.",
         "Nguyên tố: lớn hơn 1, đúng hai ước. 1 không là nguyên tố. Phân tích phải tiếp tục đến khi chỉ còn các thừa số nguyên tố.",
         [number("Số 8 chia hết cho 2 được thương bao nhiêu?", 4, "8 = 2 × 4."),
          choice("Số nào là số nguyên tố?", ["1", "9", "11"], 2, "11 chỉ có các ước 1 và 11."),
          number("Trong 12 = 2^a × 3, a bằng bao nhiêu?", 2, "12 = 2 × 2 × 3 nên có hai thừa số 2."),
          choice("Vì sao 15 là hợp số?", ["Vì 15 là số lẻ", "Vì có các ước 1, 3, 5, 15", "Vì lớn hơn 10"], 1, "15 có hơn hai ước; số lẻ chưa đủ để kết luận."),
          number("Trong 20 = 2^a × 5, a bằng bao nhiêu?", 2, "20 = 2 × 2 × 5."),
          choice("Số nguyên tố chẵn duy nhất là số nào?", ["0", "2", "4"], 1, "2 có đúng hai ước 1 và 2."),
          choice("Phân tích thừa số nguyên tố đúng của 18 là gì?", ["2 × 3^2", "3 × 6", "2^2 × 3"], 0, "18 = 2 × 3 × 3; 6 chưa phải thừa số nguyên tố.")]),
        ("GCD_LCM", divisibility, "Ước chung lớn nhất và bội chung nhỏ nhất", 3,
         "Ước chung của hai số là ước của cả hai số; ƯCLN là ước chung lớn nhất. Bội chung là bội của cả hai số; BCNN là bội chung dương nhỏ nhất. Có thể liệt kê hoặc dùng thừa số nguyên tố. Tìm ƯCLN: chọn thừa số nguyên tố chung với số mũ nhỏ nhất. Tìm BCNN: chọn mọi thừa số nguyên tố xuất hiện với số mũ lớn nhất. Bài chia các đồ vật thành nhiều nhóm giống nhau, dùng hết, thường liên quan ƯCLN. Bài tìm thời điểm hai chu kì gặp lại thường liên quan BCNN. Không dùng số 0 làm BCNN, dù 0 là bội chung.",
         "Chia 12 bút và 18 vở thành số túi giống nhau nhiều nhất, không dư. Số túi phải chia hết cả 12 và 18, nên là ƯCLN(12,18)=6. Mỗi túi có 2 bút và 3 vở. Với hai đèn nháy chu kì 4 giây và 6 giây, thời gian gặp lại sau khi cùng nháy là BCNN(4,6)=12 giây.",
         "Chia nhóm giống nhau nhiều nhất → ƯCLN. Hai chu kì gặp lại sớm nhất → BCNN. Sau khi tìm, kiểm tra điều kiện đề.",
         [number("Bội dương nhỏ nhất của 4 là bao nhiêu?", 4, "Các bội dương là 4, 8, 12, ..."),
          number("Tìm ƯCLN của 8 và 12.", 4, "Ước chung là 1, 2, 4; lớn nhất là 4."),
          number("Tìm BCNN của 3 và 5.", 15, "15 là bội chung dương đầu tiên của 3 và 5."),
          choice("Muốn chia 16 bút và 24 vở thành nhiều túi giống nhau nhất, dùng phép nào?", ["ƯCLN(16,24)", "BCNN(16,24)", "16 + 24"], 0, "Số túi phải là ước chung; nhiều nhất là ƯCLN."),
          number("Có 16 bút và 24 vở. Chia được tối đa bao nhiêu túi giống nhau, không dư?", 8, "ƯCLN(16,24)=8; mỗi túi có 2 bút và 3 vở."),
          number("Hai đèn cùng nháy lúc đầu, chu kì 6 giây và 8 giây. Sau bao nhiêu giây cùng nháy lần tiếp?", 24, "BCNN(6,8)=24 nên lần gặp kế tiếp là 24 giây."),
          number("Tìm ƯCLN của 9 và 10.", 1, "9 và 10 không có ước chung nào ngoài 1.")]),
        ("INTEGER_ORDER", integers, "Số nguyên âm và thứ tự trên trục số", 1,
         "Số nguyên gồm số nguyên âm, 0 và số nguyên dương. Số âm có dấu trừ phía trước, như -1, -5. Trục số biểu diễn 0 ở gốc; số dương bên phải, số âm bên trái. Số bên phải lớn hơn số bên trái. Mọi số dương lớn hơn 0; 0 lớn hơn mọi số âm. Với hai số âm, số có khoảng cách đến 0 lớn hơn lại nhỏ hơn: -8 < -3. Số đối của a là -a; hai số đối cách 0 bằng nhau và nằm hai phía. Giá trị tuyệt đối |a| là khoảng cách từ a đến 0, luôn không âm. Phân biệt -5 với |−5| = 5.",
         "Nhiệt độ sáng là -4°C, trưa là 2°C. Trên trục số, 2 bên phải -4 nên trưa ấm hơn. Số đối của -4 là 4; khoảng cách từ -4 đến 0 bằng 4. So -7 và -2: -2 gần 0 hơn và nằm bên phải nên -7 < -2.",
         "So trên trục số: bên phải lớn hơn. Hai số âm không so như hai số tự nhiên. Giá trị tuyệt đối là khoảng cách.",
         [choice("Nhiệt độ dưới 0°C viết thế nào?", ["Số nguyên âm", "Chỉ số nguyên dương", "Luôn bằng 0"], 0, "Nhiệt độ dưới 0 dùng dấu âm."),
          choice("So sánh -6 và -2: kết luận nào đúng?", ["-6 > -2", "-6 < -2", "-6 = -2"], 1, "-6 nằm bên trái -2 trên trục số."),
          number("Số đối của -9 là bao nhiêu?", 9, "Hai số đối là -9 và 9."),
          choice("Số nào nhỏ nhất?", ["-3", "0", "-8"], 2, "-8 nằm xa hơn về bên trái so với -3 và 0."),
          number("Tính giá trị tuyệt đối của -12.", 12, "Khoảng cách từ -12 đến 0 là 12."),
          number("Số đối của 7 là bao nhiêu?", -7, "7 và -7 đối xứng qua 0."),
          choice("Dãy nào tăng dần?", ["-5; -1; 0; 3", "-1; -5; 0; 3", "3; 0; -1; -5"], 0, "Dãy đi từ trái sang phải trên trục số.")]),
        ("INTEGER_ADD", integers, "Cộng và trừ số nguyên", 2,
         "Cộng hai số nguyên cùng dấu: cộng hai giá trị tuyệt đối rồi giữ dấu chung. Ví dụ (-3)+(-4)=-7. Cộng hai số nguyên khác dấu: lấy giá trị tuyệt đối lớn trừ giá trị tuyệt đối nhỏ; kết quả mang dấu của số có giá trị tuyệt đối lớn hơn. Hai số đối có tổng bằng 0. Muốn trừ một số nguyên, cộng với số đối của nó: a-b=a+(-b). Đặc biệt trừ một số âm trở thành cộng một số dương, như 5-(-2)=5+2. Có thể dùng trục số: cộng số dương đi phải, cộng số âm đi trái. Dấu của số khác với kí hiệu phép trừ; nên đặt ngoặc quanh số âm khi tính.",
         "Tính (-6)+9: hai số khác dấu; 9-6=3; số 9 có giá trị tuyệt đối lớn hơn nên kết quả dương 3. Tính (-4)-(-7): đổi phép trừ thành cộng số đối, được (-4)+7=3. Nếu bỏ ngoặc và đổi dấu sai, kết quả dễ thành -11.",
         "Cùng dấu: cộng độ lớn, giữ dấu. Khác dấu: trừ độ lớn, giữ dấu số lớn hơn về độ lớn. Trừ là cộng số đối.",
         [number("Tính 4 + 3.", 7, "Tổng hai số tự nhiên là 7."),
          number("Tính (-5) + (-2).", -7, "Cùng dấu âm: cộng 5+2 và giữ âm."),
          number("Tính 8 + (-3).", 5, "Khác dấu: 8-3=5; giữ dấu dương."),
          choice("Biểu thức tương đương 6 - (-4) là gì?", ["6 + 4", "6 - 4", "-6 + 4"], 0, "Trừ -4 là cộng số đối 4."),
          number("Tính (-9) + 4.", -5, "9-4=5; số -9 có độ lớn lớn hơn nên kết quả -5."),
          number("Tính (-3) - (-8).", 5, "(-3)+8=5 sau khi đổi trừ thành cộng số đối."),
          number("Nhiệt độ đang -2°C tăng thêm 7°C. Nhiệt độ mới là bao nhiêu °C?", 5, "-2 + 7 = 5°C.")]),
        ("INTEGER_MULTIPLY", integers, "Nhân và chia số nguyên", 3,
         "Nhân hai số nguyên: tính tích các giá trị tuyệt đối; cùng dấu cho kết quả dương, khác dấu cho kết quả âm. Ví dụ (-4)×(-3)=12, (-4)×3=-12. Nhân với 0 cho 0. Phép chia hai số nguyên (khi chia hết và số chia khác 0) có quy tắc dấu tương tự. Không được chia cho 0. Khi nhân nhiều số khác 0, số lượng thừa số âm chẵn cho kết quả dương, lẻ cho kết quả âm. Quy tắc này chỉ xét số thừa số âm, không phải số lượng thừa số nói chung. Tính dấu trước giúp phát hiện sai sót khi tính giá trị.",
         "Tính (-6)×(-5): hai dấu âm nên tích dương; 6×5=30. Tính 24:(-4): khác dấu nên thương âm; 24:4=6, kết quả -6. Tính (-2)×(-3)×(-4): có ba thừa số âm, số lượng lẻ, nên tích âm; độ lớn 2×3×4=24, kết quả -24.",
         "Nhân/chia cùng dấu → dương; khác dấu → âm. Nhân với 0 → 0. Chia cho 0 không xác định.",
         [number("Tính 6 × 3.", 18, "Tích các giá trị tuyệt đối là 18."),
          number("Tính (-4) × 5.", -20, "Khác dấu cho tích âm; 4×5=20."),
          number("Tính (-18) : (-3).", 6, "Cùng dấu cho thương dương; 18:3=6."),
          choice("Tích hai số nguyên âm khác 0 có dấu gì?", ["Dương", "Âm", "Luôn bằng 0"], 0, "Hai dấu âm cho tích dương."),
          number("Tính (-7) × (-3).", 21, "Cùng dấu nên dương, 7×3=21."),
          number("Tính 32 : (-8).", -4, "Khác dấu nên âm, 32:8=4."),
          number("Tính (-2) × (-3) × (-5).", -30, "Ba thừa số âm là số lượng lẻ, nên tích âm; độ lớn bằng 30.")]),
    ]
    result = []
    for code, topic, title, order, explanation, example, summary, questions in specs:
        result.append(unit(catalog, code=f"MATH6.{code}", grade=6, subject="MATH", topic_title=topic, title=title,
                           explanation=explanation, example=example, summary=summary, questions=questions,
                           difficulty=2 if code in {"POWERS", "GCD_LCM", "INTEGER_MULTIPLY"} else 1, order=order))
    alternatives = {
        "SETS": [("Có bao nhiêu số tự nhiên lớn hơn 1 và nhỏ hơn 5?", 3, "Các số 2, 3, 4 là ba phần tử."),
                 ("Có bao nhiêu số tự nhiên lớn hơn 4 và nhỏ hơn 10?", 5, "Các số là 5, 6, 7, 8, 9, gồm năm phần tử.")],
        "COMPARE": [("Giá trị chữ số 5 trong số 25 918 là bao nhiêu?", 5000, "Chữ số 5 ở hàng nghìn nên có giá trị 5000."),
                    ("Giá trị chữ số 4 trong số 84 603 là bao nhiêu?", 4000, "Chữ số 4 ở hàng nghìn nên có giá trị 4000.")],
        "OPERATIONS": [("Tính 42 : 7 × 4.", 24, "Tính từ trái sang phải: 42:7=6, rồi 6×4=24."),
                       ("Tính 54 : 9 × 5.", 30, "Tính từ trái sang phải: 54:9=6, rồi 6×5=30.")],
        "POWERS": [("Tính 2^5.", 32, "2^5 = 2×2×2×2×2 = 32."), ("Tính 4^3.", 64, "4^3 = 4×4×4 = 64.")],
        "DIVISIBILITY": [("Số nào chia hết cho 9?", "a", "3+2+4=9 nên 324 chia hết cho 9.", ["324", "325", "326"]),
                         ("Số nào chia hết cho 9?", "b", "4+3+2=9 nên 432 chia hết cho 9.", ["431", "432", "433"])],
        "PRIMES": [("Trong 28 = 2^a × 7, a bằng bao nhiêu?", 2, "28 = 2×2×7 nên số mũ của 2 là 2."),
                   ("Trong 40 = 2^a × 5, a bằng bao nhiêu?", 3, "40 = 2×2×2×5 nên số mũ của 2 là 3.")],
        "GCD_LCM": [("Có 18 bút và 30 vở. Chia tối đa bao nhiêu túi giống nhau, không dư?", 6, "ƯCLN(18,30)=6; mỗi túi có 3 bút và 5 vở."),
                    ("Có 20 bút và 28 vở. Chia tối đa bao nhiêu túi giống nhau, không dư?", 4, "ƯCLN(20,28)=4; mỗi túi có 5 bút và 7 vở.")],
        "INTEGER_ORDER": [("Tính giá trị tuyệt đối của -15.", 15, "Khoảng cách từ -15 đến 0 là 15."),
                          ("Tính giá trị tuyệt đối của -8.", 8, "Khoảng cách từ -8 đến 0 là 8.")],
        "INTEGER_ADD": [("Tính (-12) + 5.", -7, "12-5=7; độ lớn của số âm lớn hơn nên kết quả -7."),
                        ("Tính (-8) + 11.", 3, "11-8=3; độ lớn số dương lớn hơn nên kết quả 3.")],
        "INTEGER_MULTIPLY": [("Tính (-8) × (-4).", 32, "Cùng dấu nên dương; 8×4=32."),
                             ("Tính (-6) × (-5).", 30, "Cùng dấu nên dương; 6×5=30.")],
    }
    for content in result:
        code = content["code"].split(".")[-1]
        question = content["questions"][4]
        base = {"presentation": {"prompt": question["prompt"], "options": question["options"]},
                "answer_key": {"answer": question["answer"], "explanation": question["explanation"], "hints": question["hints"], "tolerance": 0}}
        variants = [base]
        for entry in alternatives[code]:
            presentation = {"prompt": entry[0], "options": [{"id": chr(97+i), "text": text} for i, text in enumerate(entry[3])] if len(entry)>3 else []}
            variants.append({"presentation": presentation, "answer_key": {"answer": entry[1], "explanation": entry[2], "hints": [], "tolerance": 0}})
        question["template"] = {"variants": variants}
        validate_content(content)
    return result


def math6_extension_units(catalog):
    """Draft original units for the remaining core grade-6 math topics."""
    common = [("recognize", "Nhận biết quy tắc hoặc yếu tố cơ bản của nội dung trong phiên."),
              ("apply", "Vận dụng kiến thức để giải thích và giải một tình huống mới.")]
    specs = [
        ("FRACTIONS", "Phân số và phép tính", "Phân số bằng nhau và phép tính",
         "Một phân số có dạng a/b với b khác 0. Nhân cả tử và mẫu với cùng một số khác 0 thì được phân số bằng nó; chia cả tử và mẫu cho một ước chung khác 0 để rút gọn. Khi cộng hoặc trừ, cần đưa các phân số về cùng mẫu số rồi cộng hoặc trừ tử số. Khi nhân, nhân tử với tử và mẫu với mẫu; sau đó có thể rút gọn. Khi chia cho một phân số khác 0, nhân với phân số nghịch đảo. Phân số của một số được tính bằng cách nhân số đó với phân số.",
         "Tính 1/2 + 1/3. Mẫu chung nhỏ nhất của 2 và 3 là 6, nên 1/2 = 3/6 và 1/3 = 2/6. Cộng tử số: 3/6 + 2/6 = 5/6. Kiểm tra: 5/6 nhỏ hơn 1, hợp lí vì hai số hạng có tổng nhỏ hơn 1.",
         "Cộng/trừ: quy đồng mẫu. Nhân: nhân tử và mẫu. Chia: nhân với nghịch đảo. Rút gọn bằng cách chia tử và mẫu cho cùng ước chung.",
         [choice("Phân số nào bằng 2/3?", ["4/9", "8/12", "6/8"], 1, "Nhân cả tử và mẫu của 2/3 với 4 được 8/12."),
          fill("Rút gọn 18/24 về phân số tối giản.", "3/4", "Ước chung lớn nhất của 18 và 24 là 6; chia cả tử và mẫu cho 6."),
          fill("Tính 1/4 + 2/4.", "3/4", "Hai phân số cùng mẫu nên cộng tử số: (1+2)/4 = 3/4."),
          fill("Tính 1/2 + 1/3.", "5/6", "Quy đồng thành 3/6 + 2/6 = 5/6."),
          fill("Tính 3/4 - 1/2.", "1/4", "Đổi 1/2 thành 2/4 rồi lấy 3/4 - 2/4 = 1/4."),
          fill("Tính 2/3 × 3/5 và viết kết quả tối giản.", "2/5", "Nhân được 6/15 rồi rút gọn thành 2/5."),
          number("3/4 của 20 quyển sách là bao nhiêu quyển?", 15, "20 × 3/4 = 5 × 3 = 15 quyển.", hints=["Lấy tổng số nhân với phân số."])]),
        ("DECIMALS_RATIOS", "Số thập phân, tỉ số và phần trăm", "Tính với số thập phân và phần trăm",
         "Trong số thập phân, chữ số ở hàng phần mười có giá trị bằng một phần mười; hàng phần trăm bằng một phần trăm. Khi cộng hoặc trừ, viết các dấu phẩy thẳng cột rồi tính như số tự nhiên. Khi nhân với 10, 100, 1000, dấu phẩy dịch sang phải tương ứng một, hai, ba chữ số; khi chia thì dịch sang trái. Làm tròn đến một hàng: nhìn chữ số ngay bên phải hàng đó; từ 5 trở lên thì tăng một đơn vị, dưới 5 thì giữ nguyên. Tỉ số a:b so sánh hai lượng theo cùng thứ tự. p% nghĩa là p/100.",
         "Một món đồ giá 80 000 đồng được giảm 25%. Tiền giảm là 80 000 × 25/100 = 20 000 đồng; giá sau giảm là 80 000 - 20 000 = 60 000 đồng. Tách bước tính phần trăm rồi trừ để không nhầm tiền giảm với giá còn lại.",
         "Cộng/trừ số thập phân: thẳng cột dấu phẩy. Phần trăm p% = p/100. Phân biệt số tiền giảm với số tiền còn phải trả.",
         [choice("Chữ số 7 trong 3,47 thuộc hàng nào?", ["Hàng đơn vị", "Hàng phần mười", "Hàng phần trăm"], 2, "Sau dấu phẩy, 4 ở hàng phần mười và 7 ở hàng phần trăm."),
          number("Tính 2,5 + 1,25.", 3.75, "Viết 2,50 + 1,25 = 3,75."),
          number("Tính 7,2 - 0,85.", 6.35, "Viết 7,20 - 0,85 = 6,35."),
          number("Tính 0,6 × 10.", 6, "Nhân với 10 dịch dấu phẩy sang phải một chữ số."),
          number("Làm tròn 4,268 đến hàng phần trăm.", 4.27, "Chữ số hàng phần nghìn là 8 nên tăng hàng phần trăm từ 6 lên 7."),
          number("15% của 200 học sinh là bao nhiêu học sinh?", 30, "200 × 15/100 = 30."),
          choice("Tỉ số số bút đỏ và bút xanh lần lượt là 3 và 5 được viết theo thứ tự nào?", ["5:3", "3:5", "3+5"], 1, "Tỉ số giữ đúng thứ tự đã nêu: đỏ trước, xanh sau.")]),
        ("PLANE_FIGURES", "Hình phẳng quen thuộc và tính đối xứng", "Chu vi, diện tích và đối xứng của hình phẳng",
         "Hình tam giác có ba cạnh; tổng ba góc trong tam giác bằng 180°. Hình chữ nhật có hai cặp cạnh đối bằng nhau và bốn góc vuông; chu vi bằng 2 lần tổng chiều dài và chiều rộng, diện tích bằng chiều dài nhân chiều rộng. Hình vuông có bốn cạnh bằng nhau và bốn góc vuông; chu vi bằng 4 lần cạnh, diện tích bằng cạnh nhân cạnh. Đường thẳng là trục đối xứng nếu gấp hình theo đường đó thì hai phần chồng khít. Cần ghi đơn vị độ dài cho chu vi và đơn vị vuông cho diện tích.",
         "Một hình chữ nhật dài 8 cm, rộng 3 cm có chu vi 2 × (8+3) = 22 cm và diện tích 8 × 3 = 24 cm². Chu vi đo độ dài đường bao; diện tích đo phần mặt phẳng bên trong, nên đơn vị của hai kết quả khác nhau.",
         "Chu vi là độ dài đường bao; diện tích là phần mặt phẳng. Hình vuông cạnh a: P=4a, S=a². Hình chữ nhật dài a, rộng b: P=2(a+b), S=ab.",
         [choice("Hình nào có bốn cạnh bằng nhau và bốn góc vuông?", ["Hình chữ nhật bất kì", "Hình vuông", "Tam giác đều"], 1, "Hình vuông có đủ hai đặc điểm được nêu."),
          number("Tam giác có hai góc 55° và 65°. Góc còn lại bằng bao nhiêu độ?", 60, "Tổng ba góc bằng 180°; 180 - 55 - 65 = 60°."),
          number("Hình chữ nhật dài 9 cm, rộng 4 cm. Chu vi bằng bao nhiêu cm?", 26, "2 × (9+4) = 26 cm."),
          number("Hình chữ nhật dài 9 cm, rộng 4 cm. Diện tích bằng bao nhiêu cm vuông?", 36, "9 × 4 = 36 cm²."),
          number("Hình vuông cạnh 6 cm có chu vi bao nhiêu cm?", 24, "4 × 6 = 24 cm."),
          choice("Đơn vị nào phù hợp để ghi diện tích một tấm bìa nhỏ?", ["cm", "cm²", "độ"], 1, "Diện tích dùng đơn vị vuông như cm²."),
          choice("Một đường thẳng là trục đối xứng khi nào?", ["Chia hình thành hai phần chồng khít khi gấp", "Luôn đi qua một đỉnh", "Có độ dài bằng chu vi"], 0, "Hai nửa của hình phải trùng khít khi phản chiếu qua trục.")]),
        ("BASIC_GEOMETRY", "Điểm, đường thẳng, đoạn thẳng và góc", "Đoạn thẳng, tia và số đo góc",
         "Điểm biểu diễn một vị trí. Qua hai điểm phân biệt có một đường thẳng. Đoạn thẳng AB gồm hai đầu mút A, B và mọi điểm nằm giữa chúng; độ dài đoạn thẳng không âm. Tia có một gốc và kéo dài mãi theo một hướng. Góc tạo bởi hai tia chung gốc; gốc chung là đỉnh. Góc vuông có số đo 90°, góc nhọn nhỏ hơn 90°, góc tù lớn hơn 90° và nhỏ hơn 180°, góc bẹt bằng 180°. Khi đo, đặt tâm thước đo góc trùng đỉnh và cạnh gốc trùng vạch 0°.",
         "Góc có số đo 125° lớn hơn 90° nhưng nhỏ hơn 180°, nên là góc tù. Khi dùng thước đo góc, đọc đúng thang bắt đầu từ 0° ở cạnh gốc; hai thang ngược chiều có thể khiến ta chọn nhầm kết quả.",
         "Đoạn thẳng có hai đầu mút; tia có một gốc và một hướng kéo dài. Góc nhọn <90°, vuông =90°, tù nằm giữa 90° và 180°, bẹt =180°.",
         [choice("Đối tượng nào có một gốc và kéo dài theo một hướng?", ["Đoạn thẳng", "Tia", "Đường tròn"], 1, "Tia có một gốc và kéo dài về một phía."),
          choice("Góc 90° là góc gì?", ["Góc nhọn", "Góc vuông", "Góc tù"], 1, "Góc vuông có số đo đúng 90°."),
          choice("Góc 135° là góc gì?", ["Góc nhọn", "Góc vuông", "Góc tù"], 2, "135° lớn hơn 90° và nhỏ hơn 180°."),
          number("Góc bẹt có số đo bao nhiêu độ?", 180, "Góc bẹt tạo thành một đường thẳng và bằng 180°."),
          number("Đoạn AB dài 7 cm, đoạn BC dài 5 cm và B nằm giữa A, C. AC dài bao nhiêu cm?", 12, "Vì B nằm giữa A và C nên AC = AB + BC = 12 cm."),
          choice("Khi đo góc bằng thước đo góc, tâm thước đặt ở đâu?", ["Tại đỉnh góc", "Ở giữa một cạnh bất kì", "Ngoài góc"], 0, "Tâm thước cần trùng với đỉnh góc."),
          choice("Góc 42° thuộc loại nào?", ["Góc nhọn", "Góc vuông", "Góc bẹt"], 0, "42° nhỏ hơn 90° nên là góc nhọn.")]),
        ("MEASUREMENT_PRACTICE", "Thực hành hình phẳng và đo lường", "Chọn phép đo và đơn vị phù hợp",
         "Trước khi đo, xác định đại lượng cần tìm: chiều dài, chu vi hay diện tích. Chọn đơn vị phù hợp với kích thước vật; đổi đơn vị trước khi cộng hoặc so sánh. Với hình chữ nhật, diện tích bằng chiều dài nhân chiều rộng; nếu hai kích thước đo bằng mét thì kết quả là mét vuông. Khi ước lượng, chọn mốc quen thuộc rồi đo lại bằng thước hoặc dụng cụ phù hợp. Ghi rõ số đo kèm đơn vị và kiểm tra xem kết quả có hợp lí với kích thước vật hay không.",
         "Một bảng hình chữ nhật dài 2 m, rộng 1 m cần phủ bằng các tấm vuông kích thước 1 m × 1 m. Diện tích bảng là 2 × 1 = 2 m²; mỗi tấm phủ 1 m², vậy cần 2 tấm nếu không tính phần chồng mép hoặc hao hụt. Ta phải so sánh diện tích với diện tích, không lấy chu vi để suy ra số tấm.",
         "Đo đúng đại lượng, thống nhất đơn vị, ghi đơn vị vào kết quả. Diện tích hình chữ nhật = dài × rộng; kiểm tra kết quả có hợp lí không.",
         [choice("Muốn đo chiều dài quyển vở, nên chọn dụng cụ nào?", ["Thước thẳng", "Cân", "Đồng hồ"], 0, "Thước thẳng dùng để đo độ dài."),
          number("Sàn hình chữ nhật dài 4 m, rộng 3 m có diện tích bao nhiêu m²?", 12, "Diện tích = 4 × 3 = 12 m²."),
          choice("Kết quả diện tích một mảnh giấy nên ghi đơn vị nào?", ["cm", "cm²", "kg"], 1, "Diện tích dùng đơn vị vuông."),
          number("Một hình vuông cạnh 5 cm có chu vi bao nhiêu cm?", 20, "Chu vi hình vuông = 4 × 5 = 20 cm."),
          number("Hình chữ nhật dài 6 cm, rộng 2 cm. Diện tích bằng bao nhiêu cm²?", 12, "6 × 2 = 12 cm²."),
          choice("Trước khi cộng hai số đo, cần làm gì nếu chúng đang ở đơn vị khác nhau?", ["Đổi về cùng đơn vị", "Cộng số rồi bỏ đơn vị", "Đổi thành đơn vị diện tích"], 0, "Cần cùng đơn vị để phép cộng có ý nghĩa."),
          choice("Cách kiểm tra nào giúp phát hiện diện tích tính sai?", ["So kết quả với kích thước và đơn vị vuông", "Đổi diện tích thành độ", "Chỉ nhìn chữ số cuối"], 0, "Ước lượng kích thước và kiểm tra đơn vị giúp phát hiện kết quả bất hợp lí.")]),
        ("DATA_PROBABILITY", "Dữ liệu và xác suất cơ bản", "Đọc bảng dữ liệu và dự đoán sự kiện",
         "Dữ liệu có thể là số lượng hoặc nhóm phân loại. Bảng thống kê cần tên hàng/cột và đơn vị rõ ràng; cộng các nhóm để tìm tổng, rồi so sánh để tìm nhóm nhiều hoặc ít nhất. Biểu đồ cột dùng các cột có chiều cao biểu diễn số lượng, trục và nhãn phải đọc đúng. Một sự kiện là điều có thể xảy ra khi thực hiện phép thử. Sự kiện chắc chắn luôn xảy ra; sự kiện không thể không xảy ra; sự kiện có thể xảy ra nhưng không chắc chắn. Nếu các kết quả có cơ hội như nhau, có thể so số kết quả thuận lợi với tổng số kết quả để mô tả khả năng, nhưng dự đoán không bảo đảm một lần thử cụ thể.",
         "Một hộp có 3 thẻ đỏ và 1 thẻ xanh, các thẻ giống nhau về hình dạng và được trộn đều. Có 4 thẻ, trong đó 3 thẻ đỏ, nên lấy được thẻ đỏ có khả năng cao hơn thẻ xanh. Dù vậy, một lần rút vẫn có thể lấy trúng thẻ xanh; không thể kết luận chắc chắn chỉ từ số lượng nhiều hơn.",
         "Đọc nhãn và đơn vị trước khi đọc số liệu. Sự kiện có khả năng cao hơn không đồng nghĩa chắc chắn xảy ra; một phép thử đơn lẻ có thể khác dự đoán.",
         [number("Bảng có số sách mượn: truyện 8, khoa học 5, lịch sử 3. Tổng số sách là bao nhiêu?", 16, "Cộng ba nhóm: 8 + 5 + 3 = 16."),
          choice("Trong bảng trên, loại sách nào được mượn nhiều nhất?", ["Truyện", "Khoa học", "Lịch sử"], 0, "8 lớn hơn 5 và 3."),
          number("Có 12 bạn chọn bóng đá và 9 bạn chọn cầu lông. Tổng số bạn được hỏi là bao nhiêu?", 21, "12 + 9 = 21 bạn."),
          choice("Một biểu đồ cột thường dùng chiều cao cột để biểu diễn điều gì?", ["Số lượng hoặc giá trị", "Tên người vẽ", "Ngày trong tuần luôn luôn"], 0, "Giá trị được đọc qua chiều cao cột và thang đo."),
          choice("Tung một con xúc xắc sáu mặt. Sự kiện 'xuất hiện một số từ 1 đến 6' là gì?", ["Chắc chắn", "Không thể", "Chỉ xảy ra khi trời mưa"], 0, "Mọi mặt của xúc xắc đều mang số từ 1 đến 6."),
          choice("Một túi chỉ có bi xanh. Lấy ngẫu nhiên một viên bi đỏ là sự kiện gì?", ["Chắc chắn", "Không thể", "Có khả năng cao"], 1, "Trong túi không có bi đỏ."),
          choice("Nếu trong hộp có nhiều thẻ đỏ hơn thẻ xanh, kết luận nào hợp lí?", ["Rút đỏ chắc chắn", "Rút đỏ có khả năng cao hơn nếu các thẻ được trộn đều", "Không thể rút thẻ xanh"], 1, "Nhiều hơn làm khả năng cao hơn, nhưng không bảo đảm kết quả của một lần rút.")]),
    ]
    units = []
    for order, (code, topic_title, title, explanation, example, summary, questions) in enumerate(specs, start=11):
        questions[3]["objective_key"] = "recognize"
        units.append(unit(catalog, code=f"MATH6.{code}", grade=6, subject="MATH", topic_title=topic_title,
                          title=title, explanation=explanation, example=example, summary=summary,
                          questions=questions, objectives=common, difficulty=1 if order in (11, 12, 14) else 2,
                          order=order))
    return units


def save_pack(name, units):
    PACK_DIR.mkdir(parents=True, exist_ok=True)
    raw = {"schema_version": 1, "release_state": "local_draft_preview", "approval": "No human approval is implied", "units": units}
    path = PACK_DIR / name
    path.write_text(json.dumps(raw, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    models = [validate_content(row) for row in units]
    return {"path": str(path.relative_to(ROOT)), **pack_summary(models), "content_hashes": {row.code: content_hash(row) for row in models}}


def main():
    catalog = topic_lookup()
    math_units = math6_units(catalog) + math6_extension_units(catalog)
    summaries = [save_pack("math6-foundation.json", math_units)]
    # Subject pack builder is kept separate so content can be reviewed independently.
    from learning_subject_units import english6_extension_units, subject_units

    more_units = subject_units(catalog) + english6_extension_units(catalog)
    summaries.append(save_pack("subject-foundations.json", more_units))
    base_units = math_units + more_units
    ai_path = PACK_DIR / "gemini-curriculum-drafts.json"
    ai_units = [unit.model_dump(mode="json") for unit in load_pack(ai_path, catalog)] if ai_path.exists() else []
    base_topics = {row["topic_id"] for row in base_units}
    ai_topics = [row["topic_id"] for row in ai_units]
    if base_topics.intersection(ai_topics):
        raise ValueError("Gemini draft pack overlaps an existing preview Topic; resolve the duplicate before rebuilding")
    preview_units = base_units + ai_units
    summaries.append(save_pack("local-preview.json", preview_units))
    ai_models = [validate_content(row) for row in ai_units]
    ai_summary = {"path": str(ai_path.relative_to(ROOT)), **pack_summary(ai_models)} if ai_models else None
    covered_topics = len({row["topic_id"] for row in preview_units})
    manifest = {"schema_version": 1, "catalog_topics": len(catalog), "packs": summaries,
                "gemini_draft_pack": ai_summary,
                "preview_topic_coverage": covered_topics,
                "uncovered_catalog_topics": max(0, len(catalog) - covered_topics),
                "qualified_human_approvals": 0,
                "content_scope": "The source packs remain drafts. Owner approval receipts are stored separately; current local approval does not imply independent educator or subject-matter review."}
    (PACK_DIR.parent / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps({"packs": [{key: row[key] for key in ("path", "units", "questions", "topics")} for row in summaries]}, ensure_ascii=False))


if __name__ == "__main__":
    main()
