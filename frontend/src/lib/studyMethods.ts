export const methodLabels: Record<string, string> = { active_recall: "Tự nhớ lại", worked_example: "Ví dụ mẫu", practice_questions: "Bài luyện tập", flashcards: "Thẻ ghi nhớ", spaced_practice: "Ôn cách quãng", concept_map: "Sơ đồ khái niệm", self_explanation: "Tự giải thích" };

const reasonLabels: Record<string, string> = {
  REVIEW_DUE: "Chủ đề đã đến hạn ôn tập.",
  LOW_MASTERY: "Chủ đề cần thêm lượt luyện tập.",
  WEAK_SUBJECT: "Môn này đang được ưu tiên củng cố.",
  GOAL_SUBJECT: "Môn này gắn với mục tiêu đã đặt.",
  LOW_STRENGTH: "Môn này cần thêm thời gian luyện tập.",
  CURRICULUM_ORDER: "Tiếp tục theo thứ tự chương trình học.",
};

export function displayTaskReason(reason?: string | null) {
  if (!reason) return undefined;
  const value = reason.trim();
  const code = value.replace(/[.!?:]+$/, "").toUpperCase();
  return reasonLabels[code] ?? value;
}
