/**
 * Logic thuần của trang Hôm nay (/journal): màu theo ý nghĩa, dải mục tiêu,
 * điểm gần nhất. Không import alias "@/" để chạy được bằng `node --test`.
 */

export type Tone = "good" | "warn" | "bad" | "none";

/** Màu = ý nghĩa. `fill` cho thanh/nền đậm, `text` cho chữ (đạt 4.5:1 trên nền giấy), `faint` cho nền nhạt. */
export const TONE_COLOR: Record<Tone, { fill: string; text: string; faint: string }> = {
  good: { fill: "#2F7A55", text: "#23603F", faint: "#E4F1E9" },
  warn: { fill: "#E0A33A", text: "#7A520C", faint: "#FBEFD6" },
  bad: { fill: "#B5483A", text: "#8C2F23", faint: "#F8E3DF" },
  none: { fill: "#DCD2C4", text: "#6E5D4E", faint: "#F1EBE2" },
};

/** Việc cần làm / nút hành động. */
export const ACTION = { fill: "#C4622D", text: "#B4541F", faint: "#F8EEE6", deep: "#8E3F15" };
/** Những gì đến từ giáo viên. */
export const TEACHER = { fill: "#2F6A9E", text: "#22507A", faint: "#E3EDF7", soft: "#4F6B86" };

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
