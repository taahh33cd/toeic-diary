/**
 * Logic thuần của trang Hôm nay (/journal): màu theo ý nghĩa, dải mục tiêu,
 * điểm gần nhất. Không import alias "@/" để chạy được bằng `node --test`.
 */

export type Tone = "good" | "warn" | "bad" | "none";

/** Màu = ý nghĩa: tốt / cần chú ý / yếu / chưa có dữ liệu. */
export const TONE_FILL: Record<Tone, string> = {
  good: "#2F7A55",
  warn: "#E0A33A",
  bad: "#B5483A",
  none: "#DCD2C4",
};

/** % đúng → mức: ≥75 tốt, 60–74 cần chú ý, <60 yếu. */
export function abilityTone(v: number | null): Tone {
  if (v === null) return "none";
  if (v >= 75) return "good";
  if (v >= 60) return "warn";
  return "bad";
}

/** Vị trí (0–100) của điểm hiện tại trên dải bắt đầu → mục tiêu. */
export function trackPct(cur: number | null, start: number, target: number): number {
  if (cur === null || target <= start) return 0;
  return Math.round(Math.max(0, Math.min(100, ((cur - start) / (target - start)) * 100)));
}

/** Số điểm cần tăng mỗi ngày, dạng "2,8"; null khi đã đạt hoặc không còn ngày. */
export function pointsPerDay(cur: number | null, target: number, daysLeft: number | null): string | null {
  if (cur === null || daysLeft === null || daysLeft <= 0 || cur >= target) return null;
  return ((target - cur) / daysLeft).toFixed(1).replace(".", ",");
}

export type ScorePoint = { score: number; date: string; l?: number; r?: number };

/** Lần thi mới nhất, kèm chênh so với lần liền trước. */
export function latestScore(list: ScorePoint[]): (ScorePoint & { delta: number | null }) | null {
  if (list.length === 0) return null;
  const sorted = [...list].sort((a, b) => b.date.localeCompare(a.date));
  const [last, prev] = sorted;
  return { ...last, delta: prev ? last.score - prev.score : null };
}

/** Dòng có % thấp nhất (bỏ dòng chưa có dữ liệu). */
export function weakestRow<T extends { value: number | null }>(rows: T[]): T | null {
  let best: T | null = null;
  for (const r of rows) if (r.value !== null && (best === null || r.value < (best.value as number))) best = r;
  return best;
}

/** "p2" / "Part 2" → trang luyện lẻ part đó; không ra số part thì về /skills. */
export function partPracticeHref(key: string): string {
  const n = Number(key.replace(/\D/g, ""));
  if (!n || n > 7) return "/skills";
  return `/skills/${n <= 4 ? "listening" : "reading"}/part${n}`;
}

/** 75 → "1h15", 40 → "40 phút". */
export function fmtMinutes(m: number): string {
  return m >= 60 ? `${Math.floor(m / 60)}h${String(m % 60).padStart(2, "0")}` : `${m} phút`;
}

/**
 * % thay đổi TỈ LỆ lỗi (lỗi ÷ câu đã làm) so với kỳ trước; âm = ít lỗi hơn.
 * So số lỗi thô thì tuần nào học ít cũng thành "giảm 100%" — nên chỉ tính khi
 * cả hai kỳ đều làm đủ câu.
 */
export function rateChange(r: { count: number; prev: number; items: number; prevItems: number }): number | null {
  if (r.items < 10 || r.prevItems < 10 || r.prev < 3) return null;
  const now = r.count / r.items, before = r.prev / r.prevItems;
  return Math.round((now / before - 1) * 100);
}
