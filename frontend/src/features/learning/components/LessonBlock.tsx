import { useState } from "react";
import { Button } from "antd";
import { CheckOutlined, RetweetOutlined } from "@ant-design/icons";
import type { LearningBlock } from "../api/learningApi";

export function LessonBlock({ block, complete, onComplete, disabled }: { block: LearningBlock; complete: boolean; onComplete: () => void; disabled: boolean }) {
  const [flipped, setFlipped] = useState<string[]>([]);
  const cards = (block.items ?? []).filter(item => typeof item !== "string" && item.front && item.back);
  const paragraphs = block.body?.split(/\n\s*\n/) ?? [];
  return <article className={`lesson-block ${complete ? "is-complete" : ""}`} aria-labelledby={`block-${block.id}`}>
    <div className="lesson-block-heading"><span className="learning-kicker">{block.type === "worked_example" ? "VÍ DỤ CÙNG EM" : block.type === "flashcards" ? "THẺ GHI NHỚ" : block.type === "concept_map" ? "SƠ ĐỒ Ý CHÍNH" : block.type === "independent_practice" ? "TỰ LUYỆN" : block.type === "summary" ? "GHI NHỚ SAU BÀI HỌC" : "KHÁM PHÁ KIẾN THỨC"}</span>{complete && <span className="lesson-read"><CheckOutlined /> Đã xem</span>}</div>
    <h3 id={`block-${block.id}`}>{block.title}</h3>
    <div className="lesson-prose">{paragraphs.map((text, index) => <p key={index}>{text}</p>)}</div>
    {block.type === "concept_map" && (block.items ?? []).length > 0 ? <ol className="lesson-concept-map">{block.items!.map((item, index) => <li key={index}>{typeof item === "string" ? <span>{item}</span> : <><strong>{item.title ?? item.front}</strong><span>{item.text ?? item.body ?? item.back}</span></>}</li>)}</ol> : cards.length > 0 ? <div className="learning-flashcards">{cards.map((item, index) => {
      if (typeof item === "string") return null;
      const id = item.id ?? String(index), shown = flipped.includes(id);
      return <button type="button" className={`learning-flashcard ${shown ? "is-flipped" : ""}`} aria-pressed={shown} key={id} onClick={() => setFlipped(shown ? flipped.filter(value => value !== id) : [...flipped, id])}><span>{shown ? "CÁCH HIỂU" : "THỬ NHỚ LẠI"}</span><strong>{shown ? item.back : item.front}</strong><small><RetweetOutlined /> {shown ? "Lật về câu hỏi" : "Lật để xem giải thích"}</small></button>;
    })}</div> : (block.items ?? []).length > 0 ? <ul className="lesson-list">{block.items!.map((item, index) => <li key={index}>{typeof item === "string" ? item : <><strong>{item.title}</strong>{item.text ?? item.body ?? item.front}</>}</li>)}</ul> : null}
    <Button disabled={disabled || complete || (cards.length > 0 && flipped.length < cards.length)} icon={<CheckOutlined aria-hidden />} onClick={onComplete}>{complete ? "Đã xem nội dung này" : cards.length && flipped.length < cards.length ? `Khám phá ${cards.length - flipped.length} thẻ còn lại` : "Đã đọc và sẵn sàng thực hành"}</Button>
  </article>;
}
