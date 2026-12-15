/**
 * Thi thử Part 7 theo set: nhiều bài, một đồng hồ chung, nộp một lần.
 * Hàm thuần — dùng chung cho trang set (chọn/kiểm bài) và API (chấm).
 *
 * - Set ngẫu nhiên mỗi lần, ưu tiên bài chưa đọc; thiếu thì lấy bài đã đọc.
 * - Thứ tự như đề thật: đơn → đôi → ba.
 * - Kho thiếu bài của một loại thì set nhỏ đi chứ không báo lỗi.
 */
import { PASSAGE_TYPES, type PassageType } from "./dashboard";

export type SetLevel = "warmup" | "half" | "full";

export const LEVELS: Record<SetLevel, { label: string; desc: string; counts: Record<PassageType, number> }> = {
  warmup: { label: "Khởi động", desc: "3 bài đơn", counts: { single: 3, double: 0, triple: 0 } },
  half: { label: "Nửa Part 7", desc: "5 đơn + 1 đôi + 1 ba", counts: { single: 5, double: 1, triple: 1 } },
  full: { label: "Trọn Part 7", desc: "10 đơn + 2 đôi + 3 ba", counts: { single: 10, double: 2, triple: 3 } },
};
export const SET_LEVELS = Object.keys(LEVELS) as SetLevel[];
export const isSetLevel = (x: string): x is SetLevel => Object.prototype.hasOwnProperty.call(LEVELS, x);

/** localStorage: con trỏ tới set đang làm dở của mỗi mức — dashboard đọc để hiện "Làm tiếp" */
export const currentSetKey = (level: string) => `reading-set:current:${level}`;

/** Nhịp thi thật Part 7: 54 câu / ~55 phút */
export const SET_SECONDS_PER_QUESTION = 60;

export interface PoolItem {
  id: string;
  type: string;
  questionCount: number;
}

function shuffle<T>(xs: T[], rand: () => number): T[] {
  const a = [...xs];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function pickSet(level: SetLevel, pool: PoolItem[], doneIds: Set<string>, rand: () => number = Math.random): string[] {
  const out: string[] = [];
  for (const t of PASSAGE_TYPES) {
    const need = LEVELS[level].counts[t];
    if (!need) continue;
    const ofType = pool.filter((p) => p.type === t);
    const fresh = shuffle(ofType.filter((p) => !doneIds.has(p.id)), rand);
    const seen = shuffle(ofType.filter((p) => doneIds.has(p.id)), rand);
    out.push(...[...fresh, ...seen].slice(0, need).map((p) => p.id));
  }
  return out;
}

/** Set trong URL có đúng là một set của mức này không (chống sửa tay) */
export function validateSet(level: SetLevel, ids: string[], pool: PoolItem[]): boolean {
  if (ids.length === 0 || new Set(ids).size !== ids.length) return false;
  const byId = new Map(pool.map((p) => [p.id, p]));
  if (!ids.every((id) => byId.has(id))) return false;
  const types = ids.map((id) => byId.get(id)!.type);
  const expected = PASSAGE_TYPES.flatMap((t) => {
    const n = Math.min(LEVELS[level].counts[t], pool.filter((p) => p.type === t).length);
    return Array<string>(n).fill(t);
  });
  return types.length === expected.length && types.every((t, i) => t === expected[i]);
}

export interface GradedPassage {
  passageId: string;
  correct: number;
  total: number;
  answered: number;
  score: number;
}

export function gradeSet(
  passages: { id: string; questions: { correct: string }[] }[],
  answers: Record<string, Record<string, string>>,
): { perPassage: GradedPassage[]; correct: number; total: number } {
  const perPassage = passages.map((p) => {
    const a = answers?.[p.id] ?? {};
    let correct = 0;
    let answered = 0;
    p.questions.forEach((q, i) => {
      const v = a[String(i)];
      if (typeof v !== "string" || !v) return;
      answered++;
      if (v === q.correct) correct++;
    });
    const total = p.questions.length;
    return { passageId: p.id, correct, total, answered, score: total ? Math.round((correct / total) * 100) : 0 };
  });
  return {
    perPassage,
    correct: perPassage.reduce((s, p) => s + p.correct, 0),
    total: perPassage.reduce((s, p) => s + p.total, 0),
  };
}
