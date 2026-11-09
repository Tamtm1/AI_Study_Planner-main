import { Button, Checkbox, Input, Select } from "antd";
import { ArrowDownOutlined, ArrowUpOutlined, BulbOutlined } from "@ant-design/icons";
import type { Answer, LearningQuestion } from "../api/learningApi";

export function QuestionRenderer({ question, value, onChange, disabled, number, onHint, hint, hintLoading, allowHints = true }: {
  question: LearningQuestion; value: Answer | undefined; onChange: (value: Answer) => void; disabled?: boolean; number: number;
  onHint?: () => void; hint?: string; hintLoading?: boolean; allowHints?: boolean;
}) {
  const options = question.options ?? [];
  const inputId = `answer-${question.id}`;
  const labelId = `question-${question.id}`;
  const selected = Array.isArray(value) ? value : [];
  const ordered = selected.length ? selected : options.map(option => option.id);
  const pairs = question.left_items ?? question.pairs ?? options;
  const matchingOptions = question.right_items ?? options;
  const matching = value && typeof value === "object" && !Array.isArray(value) ? value : {};
  const move = (index: number, direction: number) => {
    const copy = [...ordered]; [copy[index], copy[index + direction]] = [copy[index + direction], copy[index]]; onChange(copy);
  };
  return <section className="learning-question" aria-labelledby={labelId}>
    <div className="learning-question-meta"><span>Câu {number}</span><span>{question.required ? "Bắt buộc" : "Tự luyện"}{question.stage === "warmup" ? " · Khởi động" : question.stage === "exit" ? " · Kiểm tra cuối phiên" : ""}</span></div>
    <h3 id={labelId}>{question.prompt}</h3>
    {question.type === "single_choice" ? <div className="learning-options" role="radiogroup" aria-labelledby={labelId}>
      {options.map((option, index) => <label className={`learning-option ${value === option.id ? "is-selected" : ""}`} key={option.id}>
        <input type="radio" name={question.id} value={option.id} checked={value === option.id} onChange={() => onChange(option.id)} disabled={disabled} />
        <span className="learning-option-letter" aria-hidden>{String.fromCharCode(65 + index)}</span><span>{option.text}</span>
      </label>)}
    </div> : question.type === "multi_choice" ? <div className="learning-options" role="group" aria-labelledby={labelId}>
      <p className="learning-input-note">Chọn tất cả đáp án phù hợp.</p>
      {options.map(option => <label className={`learning-option ${selected.includes(option.id) ? "is-selected" : ""}`} key={option.id}>
        <Checkbox checked={selected.includes(option.id)} disabled={disabled} onChange={event => onChange(event.target.checked ? [...selected, option.id] : selected.filter(id => id !== option.id))} /><span>{option.text}</span>
      </label>)}
    </div> : question.type === "ordering" ? <div className="learning-order" role="group" aria-labelledby={labelId}>
      <p className="learning-input-note">Dùng nút lên, xuống để sắp xếp; xác nhận khi đã đúng thứ tự.</p>
      {ordered.map((id, index) => <div className="learning-order-item" key={id}><span className="learning-order-number">{index + 1}</span><span>{options.find(option => option.id === id)?.text ?? id}</span><div>
        <Button aria-label={`Đưa mục ${index + 1} lên`} size="small" icon={<ArrowUpOutlined />} disabled={disabled || index === 0} onClick={() => move(index, -1)} />
        <Button aria-label={`Đưa mục ${index + 1} xuống`} size="small" icon={<ArrowDownOutlined />} disabled={disabled || index === ordered.length - 1} onClick={() => move(index, 1)} />
      </div></div>)}
      <Button disabled={disabled} onClick={() => onChange(ordered)}>{selected.length ? "Đã chọn thứ tự này" : "Xác nhận thứ tự"}</Button>
    </div> : question.type === "matching" ? <div className="learning-match" role="group" aria-labelledby={labelId}>
      {pairs.map(pair => <div key={pair.id}><label htmlFor={`${inputId}-${pair.id}`}>{pair.text}</label><Select id={`${inputId}-${pair.id}`} aria-label={`Ghép ${pair.text}`} value={matching[pair.id]} disabled={disabled} placeholder="Chọn nội dung phù hợp" style={{ width: "100%" }} options={matchingOptions.map(option => ({ value: option.id, label: option.text }))} onChange={selectedId => onChange({ ...matching, [pair.id]: selectedId })} /></div>)}
    </div> : question.type === "short_answer" ? <Input.TextArea id={inputId} aria-labelledby={labelId} value={typeof value === "string" ? value : ""} onChange={event => onChange(event.target.value)} disabled={disabled} placeholder="Viết cách hiểu hoặc cách làm của em…" autoSize={{ minRows: 4, maxRows: 10 }} maxLength={2000} showCount /> : <Input id={inputId} aria-labelledby={labelId} value={typeof value === "string" || typeof value === "number" ? value : ""} onChange={event => onChange(event.target.value)} disabled={disabled} inputMode={question.type === "numeric" ? "decimal" : "text"} placeholder={question.type === "numeric" ? "Nhập kết quả (dùng dấu chấm cho số thập phân)" : "Nhập câu trả lời…"} maxLength={300} autoComplete="off" />}
    {allowHints && onHint && <div className="learning-hint"><Button type="text" icon={<BulbOutlined />} loading={hintLoading} disabled={disabled} onClick={onHint}>Gợi ý từng bước</Button><small>Gợi ý hỗ trợ cách làm; số lần dùng được ghi nhận.</small></div>}
    {hint && <div className="learning-hint-copy" role="status"><BulbOutlined /><p>{hint}</p></div>}
  </section>;
}
