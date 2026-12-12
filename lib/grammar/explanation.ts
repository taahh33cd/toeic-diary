import type { GrammarQuestion } from "./types";

export const OPTION_KEYS = ["A", "B", "C", "D"] as const;
export type OptionKey = (typeof OPTION_KEYS)[number];

export interface ParsedExplanation {
  /** Đoạn chung không thuộc riêng đáp án nào (thường là phân tích chỗ trống). */
  intro: string;
  /** Lý do riêng của từng đáp án; thiếu key = dữ liệu không nói tới đáp án đó. */
  byOption: Partial<Record<OptionKey, OptionNote>>;
}

export interface OptionNote {
  text: string;
  /** Nghĩa tiếng Việt ghi trong ngoặc ngay sau đáp án, vd "that (rằng)". */
  gloss?: string;
}

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Bỏ phần đầu "B. what (điều gì):" / "what:" — giữ lại nghĩa trong ngoặc làm chú thích. */
function stripHead(seg: string, option: string, isCorrect: boolean): OptionNote | null {
  let s = seg.trim();
  let gloss: string | undefined;
  if (norm(s).startsWith(norm(option))) {
    s = s.slice(option.length);
    const g = /^\s*\(([^)]*)\)/.exec(s); // "(rằng)"
    if (g) {
      gloss = g[1].trim() || undefined;
      s = s.slice(g[0].length);
    }
  }
  s = s.replace(/^\s*(?::|–|—|-|là(?=\s))\s*/, "");
  // Màu của dòng đã nói đúng/sai — bỏ chữ "Đúng." / "Sai." lặp lại ở đầu
  s = s.replace(isCorrect ? /^Đúng\s*[.:,!]\s*/i : /^Sai\s*[.:,!]\s*/i, "").trim();
  if (!s) return gloss ? { text: "", gloss } : null;
  return { text: s[0].toUpperCase() + s.slice(1), gloss };
}

interface Cut {
  key: OptionKey;
  at: number; // vị trí bắt đầu nhãn
  body: number; // vị trí bắt đầu nội dung (sau "A. ")
}

/** Dạng 1: "… A. about (về): … B. what: …" — nhãn chữ cái + đúng chữ của đáp án. */
function cutsByLetter(text: string, q: GrammarQuestion): Cut[] {
  const cuts: Cut[] = [];
  for (const key of OPTION_KEYS) {
    const opt = q.options[key];
    if (!opt) continue;
    const re = new RegExp(`(^|[\\s(])${key}[.)]\\s+`, "g");
    for (let m; (m = re.exec(text)); ) {
      const body = m.index + m[0].length;
      // Nhãn chỉ tính khi theo sau đúng là chữ của đáp án → tránh "Mr. A. Lee", "loại C (was)"
      if (norm(text.slice(body, body + opt.length + 2)).startsWith(norm(opt))) {
        cuts.push({ key, at: m.index + m[1].length, body });
        break;
      }
    }
  }
  return cuts;
}

/** Dạng 2: "… She là đại từ… Her là tính từ…" — câu mở đầu bằng chữ của đáp án. */
function cutsByWord(text: string, q: GrammarQuestion): Cut[] {
  const cuts: Cut[] = [];
  for (const key of OPTION_KEYS) {
    const opt = q.options[key]?.trim();
    if (!opt || opt.length < 2) continue;
    // Đầu câu + chữ đáp án + (nghĩa) tuỳ chọn + ":" | "là" | "–"
    const re = new RegExp(
      `(^|[.;!?]\\s+)(${escapeRe(opt)})(?![\\p{L}\\p{N}'-])(\\s*\\([^)]*\\))?\\s*(?::|–|—|\\s-\\s|\\slà\\s)`,
      "giu",
    );
    const m = re.exec(text);
    if (m) {
      const at = m.index + m[1].length;
      cuts.push({ key, at, body: at });
    }
  }
  return cuts;
}

function build(text: string, q: GrammarQuestion, cuts: Cut[]): ParsedExplanation | null {
  cuts.sort((a, b) => a.at - b.at);
  // Hai nhãn trùng vị trí → dữ liệu lạ, không tách
  for (let i = 1; i < cuts.length; i++) if (cuts[i].at === cuts[i - 1].at) return null;

  const byOption: ParsedExplanation["byOption"] = {};
  cuts.forEach((c, i) => {
    const end = i + 1 < cuts.length ? cuts[i + 1].at : text.length;
    const note = stripHead(text.slice(c.body, end), q.options[c.key], c.key === q.correct_answer);
    if (note) byOption[c.key] = note;
  });
  let intro = text.slice(0, cuts[0].at).trim();

  // Đáp án đúng không có dòng riêng → đoạn mở đầu chính là lý do của nó
  const correct = q.correct_answer as OptionKey;
  if (!byOption[correct]?.text && intro) {
    byOption[correct] = { ...byOption[correct], text: intro };
    intro = "";
  }
  if (Object.values(byOption).filter((n) => n?.text).length < 2) return null;
  return { intro, byOption };
}

const cache = new Map<string, ParsedExplanation | null>();

/**
 * Tách đoạn giải thích liền một khối thành lý do theo từng đáp án.
 * Trả null khi không tách chắc chắn được — khi đó hiển thị nguyên đoạn như cũ.
 */
export function parseExplanation(q: GrammarQuestion): ParsedExplanation | null {
  const hit = cache.get(q.id);
  if (hit !== undefined) return hit;
  const text = (q.explanation_reason ?? "").trim();
  let out: ParsedExplanation | null = null;
  const rw = q.explanation_options;
  if (rw) {
    const byOption: ParsedExplanation["byOption"] = {};
    for (const k of OPTION_KEYS) if (rw[k]) byOption[k] = { text: rw[k] };
    out = { intro: rw.intro ?? "", byOption };
  } else if (text.length > 0) {
    const byLetter = cutsByLetter(text, q);
    if (byLetter.length >= 2) out = build(text, q, byLetter);
    if (!out) {
      const byWord = cutsByWord(text, q);
      if (byWord.length >= 3) out = build(text, q, byWord);
    }
  }
  cache.set(q.id, out);
  return out;
}

/** Ghi chú kiến thức chung; bỏ qua khi nó chỉ lặp lại tên chủ điểm. */
export function grammarNote(q: GrammarQuestion): string {
  const g = (q.explanation_grammar ?? "").trim();
  return g && norm(g) !== norm(q.grammar_type) ? g : "";
}
