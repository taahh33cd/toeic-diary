/**
 * Mục tiêu của nhật ký tự học — thuần hàm, dùng chung server và client.
 *
 * Nhịp tham chiếu lấy từ lộ trình (lib/roadmap/config.ts): ~50 điểm/tháng khi
 * học 45 phút × 5 ngày/tuần. Đây là ước lượng sư phạm, đủ để báo "vừa sức" hay
 * "hơi gấp" chứ không phải lời hứa.
 */

import { REFERENCE_MINUTES_PER_WEEK, REFERENCE_POINTS_PER_MONTH } from "@/lib/roadmap/config";

export const START_OPTIONS = [
  { label: "Chưa biết", value: null },
  { label: "~300", value: 300 },
  { label: "~450", value: 450 },
  { label: "~550", value: 550 },
  { label: "~650", value: 650 },
] as const;

export const TARGET_OPTIONS = [550, 650, 750, 850, 900] as const;
export const MINUTE_OPTIONS = [15, 30, 45, 60] as const;
/** Điểm giả định khi học viên chưa biết điểm hiện tại. */
export const UNKNOWN_START = 400;
const STUDY_DAYS_PER_WEEK = 5;

export type SelfGoal = {
  target: number;
  examMonth: string; // "YYYY-MM"
  minutesPerDay: number;
  startScore: number | null;
};

/** n tháng tới, tính từ tháng của `todayKey` ("YYYY-MM-DD", giờ VN). */
export function examMonthOptions(todayKey: string, count = 8): string[] {
  const [y, m] = todayKey.split("-").map(Number);
  const out: string[] = [];
  for (let i = 1; i <= count; i++) {
    const d = new Date(Date.UTC(y, m - 1 + i, 1));
    out.push(`${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`);
  }
  return out;
}

export function monthLabel(examMonth: string): string {
  const [y, m] = examMonth.split("-");
  return `Tháng ${Number(m)}/${y}`;
}

/** Số ngày từ hôm nay tới hết tháng thi (âm = đã qua). */
export function daysLeft(examMonth: string, todayKey: string): number {
  const [y, m] = examMonth.split("-").map(Number);
  const end = Date.UTC(y, m, 0); // ngày cuối tháng
  const today = Date.parse(`${todayKey}T00:00:00Z`);
  return Math.round((end - today) / 86_400_000);
}

export type Feasibility = {
  need: number;
  /** Điểm dự kiến tăng được với số phút đã chọn */
  canGain: number;
  weeks: number;
  ok: boolean;
};

export function feasibility(goal: SelfGoal, todayKey: string): Feasibility {
  const start = goal.startScore ?? UNKNOWN_START;
  const need = Math.max(0, goal.target - start);
  const days = Math.max(0, daysLeft(goal.examMonth, todayKey));
  const months = days / 30.4;
  const minutesPerWeek = goal.minutesPerDay * STUDY_DAYS_PER_WEEK;
  const canGain = Math.round(REFERENCE_POINTS_PER_MONTH * months * (minutesPerWeek / REFERENCE_MINUTES_PER_WEEK));
  return { need, canGain, weeks: Math.round(days / 7), ok: canGain >= need };
}

export function isValidGoal(g: Partial<SelfGoal>): g is SelfGoal {
  return (
    typeof g.target === "number" && g.target >= 300 && g.target <= 990 &&
    typeof g.examMonth === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(g.examMonth) &&
    typeof g.minutesPerDay === "number" && g.minutesPerDay >= 5 && g.minutesPerDay <= 240 &&
    (g.startScore === null || (typeof g.startScore === "number" && g.startScore >= 10 && g.startScore <= 990))
  );
}
