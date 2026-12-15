/**
 * Đoán dạng câu hỏi Part 7 từ chính câu chữ của đề (DB chưa gắn dạng).
 *
 * Thứ tự kiểm quan trọng: câu đồng nghĩa và chèn câu có dấu hiệu rõ nhất nên
 * xét trước; "NOT" phải viết hoa mới tính (đề TOEIC luôn in hoa); "Chi tiết"
 * là phần còn lại. Câu "what does X mean when he writes" tính vào Suy luận.
 */
export type QuestionKind = "main" | "detail" | "inference" | "not" | "synonym" | "insert";

export const KIND_LABEL: Record<QuestionKind, string> = {
  main: "Ý chính / mục đích",
  detail: "Chi tiết",
  inference: "Suy luận",
  not: "NOT true",
  synonym: "Từ đồng nghĩa",
  insert: "Chèn câu",
};

export const KIND_HINT: Record<QuestionKind, string> = {
  main: "purpose, mainly about",
  detail: "who, when, where, what",
  inference: "most likely, suggested",
  not: "NOT mentioned, NOT true",
  synonym: "closest in meaning",
  insert: "[1], [2], [3], [4]",
};

const RULES: [QuestionKind, RegExp][] = [
  ["synonym", /closest in meaning/i],
  ["insert", /\[\d\]|best belong/i],
  ["not", /\bNOT\b/],
  ["main", /purpose|mainly|main topic|primarily|why .* (written|sent)/i],
  ["inference", /most likely|suggest|impl(y|ied)|indicated about|probably|true about|infer|mean when/i],
];

export function classifyQuestion(text: string): QuestionKind {
  for (const [kind, re] of RULES) if (re.test(text)) return kind;
  return "detail";
}
