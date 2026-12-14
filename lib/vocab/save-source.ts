/**
 * Lưu từ từ trang bài tập vào Sổ từ: mỗi loại bài có một bộ riêng, và nhãn
 * nguồn ghi rõ bài nào, câu nào để sổ hiện "Gặp ở …" và lọc theo nguồn.
 *
 * Dùng chung client và server — không import gì của server ở đây.
 */

export const SAVE_SOURCES = ["dictation", "grammar", "reading", "translation", "speaking", "fulltest"] as const;
export type SaveSource = (typeof SAVE_SOURCES)[number];

/** Tên bộ đích của từng nguồn. Bộ chưa có thì tạo ở lần lưu đầu. */
export const SOURCE_DECK: Record<SaveSource, string> = {
  dictation: "Từ Dictation",
  grammar: "Từ Ngữ pháp",
  reading: "Từ Reading",
  translation: "Từ Luyện dịch",
  speaking: "Từ Speaking",
  fulltest: "Từ Full test",
};

/** Chữ đầu nhãn nguồn — nhãn luôn bắt đầu bằng chữ này rồi " · ". */
export const SOURCE_PREFIX: Record<SaveSource, string> = {
  dictation: "Dictation",
  grammar: "Ngữ pháp",
  reading: "Reading",
  translation: "Luyện dịch",
  speaking: "Speaking",
  fulltest: "Full test",
};

export type SourceKind = SaveSource | "btvn" | "other";

export const KIND_LABEL: Record<SourceKind, string> = {
  ...SOURCE_PREFIX,
  btvn: "BTVN",
  other: "Khác",
};

/** Nhận loại nguồn từ nhãn. Nhãn cũ "Giải thích đề · Part N" là Full test. */
export function kindOfLabel(label: string | null | undefined): SourceKind {
  if (!label) return "other";
  if (label.startsWith("BTVN")) return "btvn";
  if (label.startsWith("Giải thích đề")) return "fulltest";
  for (const s of SAVE_SOURCES) {
    if (label.startsWith(SOURCE_PREFIX[s])) return s;
  }
  return "other";
}

/** Ghép nhãn: bỏ phần rỗng, cắt cho vừa cột sourceLabel (120). */
export function joinLabel(...parts: (string | number | null | undefined | false)[]): string {
  return parts
    .filter((p) => p !== null && p !== undefined && p !== false && String(p).trim() !== "")
    .map((p) => String(p).replace(/\s+/g, " ").trim())
    .join(" · ")
    .slice(0, 120);
}
