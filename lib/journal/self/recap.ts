/**
 * Tổng kết một tuần (thứ Hai → Chủ nhật, giờ VN) — dùng cho trang Tổng kết,
 * ảnh chia sẻ và thông báo tối Chủ nhật. Chạy ở server.
 */

import { prisma } from "@/lib/db/prisma";
import { addDays, mondayOf, vnDateKey, weekDays } from "@/lib/roadmap/vn-date";
import { loadAbility, loadActivity, loadErrorLog, rateChange, secondsByDay } from "./data";
import { loadMilestones, type Milestone } from "./milestones";

export type WeeklyRecap = {
  monday: string;
  sunday: string;
  weekNo: number;
  label: string;
  /** Tuần đang diễn ra (chưa hết Chủ nhật) */
  ongoing: boolean;
  days: { key: string; label: string; minutes: number; future: boolean }[];
  minutes: number;
  prevMinutes: number;
  daysStudied: number;
  questions: number;
  vocabReviews: number;
  estimate: { total: number; delta: number | null } | null;
  bestPart: { label: string; delta: number } | null;
  mistakeDrop: { label: string; pct: number } | null;
  streak: number;
  milestones: Milestone[];
};

const WD = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];

/** Số tuần ISO của một ngày "YYYY-MM-DD". */
export function isoWeek(dateKey: string): number {
  const d = new Date(`${dateKey}T00:00:00Z`);
  const day = (d.getUTCDay() + 6) % 7;
  d.setUTCDate(d.getUTCDate() - day + 3);
  const firstThursday = new Date(Date.UTC(d.getUTCFullYear(), 0, 4));
  return 1 + Math.round(((d.getTime() - firstThursday.getTime()) / 86_400_000 - 3 + ((firstThursday.getUTCDay() + 6) % 7)) / 7);
}

/** Tuần nên tổng kết: Chủ nhật thì tuần này, còn lại là tuần vừa xong. */
export function defaultRecapMonday(todayKey = vnDateKey()): string {
  const monday = mondayOf(todayKey);
  return new Date(`${todayKey}T00:00:00Z`).getUTCDay() === 0 ? monday : addDays(monday, -7);
}

export function isMondayKey(k: string | undefined): k is string {
  return !!k && /^\d{4}-\d{2}-\d{2}$/.test(k) && new Date(`${k}T00:00:00Z`).getUTCDay() === 1;
}

export async function loadWeeklyRecap(userId: string, monday: string, opts: { withMilestones?: boolean } = {}): Promise<WeeklyRecap> {
  const today = vnDateKey();
  const sunday = addDays(monday, 6);
  const start = new Date(`${monday}T00:00:00+07:00`);
  const endExclusive = new Date(`${addDays(monday, 7)}T00:00:00+07:00`);
  const now = new Date();
  const asOf = endExclusive.getTime() < now.getTime() ? new Date(endExclusive.getTime() - 1) : now;

  const [activity, ability, errors, profile, milestones] = await Promise.all([
    loadActivity(userId, new Date(`${addDays(monday, -7)}T00:00:00+07:00`)),
    loadAbility(userId, asOf),
    loadErrorLog(userId, 7, asOf),
    prisma.profile.findUnique({ where: { id: userId }, select: { currentStreak: true, lastActiveDate: true } }),
    opts.withMilestones === false ? Promise.resolve([] as Milestone[]) : loadMilestones(userId, asOf),
  ]);

  const byDay = secondsByDay(activity);
  const days = weekDays(monday).map((key) => ({
    key, label: WD[new Date(`${key}T00:00:00Z`).getUTCDay()],
    minutes: Math.round((byDay.get(key) ?? 0) / 60), future: key > today,
  }));
  const prevMinutes = weekDays(addDays(monday, -7)).reduce((a, k) => a + Math.round((byDay.get(k) ?? 0) / 60), 0);
  const inWeek = activity.filter((e) => e.at >= start && e.at < endExclusive);

  const best = ability.rows
    .filter((r) => r.delta !== null && r.delta > 0 && r.questions >= 10)
    .sort((a, b) => (b.delta as number) - (a.delta as number))[0];
  const drop = [...errors.listening, ...errors.grammar, ...errors.reading]
    .map((r) => ({ label: r.label, c: rateChange(r) }))
    .filter((x): x is { label: string; c: number } => x.c !== null && x.c <= -20)
    .map((x) => ({ label: x.label, pct: -x.c }))
    .sort((a, b) => b.pct - a.pct)[0];

  const last = profile?.lastActiveDate ? vnDateKey(profile.lastActiveDate) : null;
  // Chuỗi hiện tại (còn sống nếu học hôm nay hoặc hôm qua) — không dựng lại được chuỗi của tuần cũ.
  const streak = last === today || last === addDays(today, -1) ? profile?.currentStreak ?? 0 : 0;
  const weekNo = isoWeek(monday);
  const [, m1, d1] = monday.split("-");
  const [, m2, d2] = sunday.split("-");

  return {
    monday, sunday, weekNo,
    label: `${Number(d1)}/${Number(m1)}–${Number(d2)}/${Number(m2)}`,
    ongoing: today <= sunday,
    days,
    minutes: days.reduce((a, d) => a + d.minutes, 0),
    prevMinutes,
    daysStudied: days.filter((d) => d.minutes > 0).length,
    questions: Math.round(inWeek.reduce((a, e) => a + e.total, 0)),
    vocabReviews: inWeek.filter((e) => e.family === "vocab").length,
    estimate: ability.estimate ? { total: ability.estimate.total, delta: ability.estimate.delta } : null,
    bestPart: best ? { label: best.label, delta: best.delta as number } : null,
    mistakeDrop: drop ?? null,
    streak,
    milestones: milestones.filter((m) => m.at >= start && m.at < endExclusive),
  };
}

export function fmtMinutes(m: number): string {
  return m >= 60 ? `${Math.floor(m / 60)}h${String(m % 60).padStart(2, "0")}` : `${m} phút`;
}

/** Tối đa 3 ô số liệu, ưu tiên phần phân tích (chỉ khi có gói). */
export function recapTiles(r: WeeklyRecap, deep: boolean): { big: string; small: string }[] {
  const tiles: { big: string; small: string }[] = [];
  if (deep && r.estimate?.delta) tiles.push({ big: `${r.estimate.delta > 0 ? "+" : ""}${r.estimate.delta}`, small: "điểm ước tính" });
  if (deep && r.bestPart) tiles.push({ big: `+${r.bestPart.delta}%`, small: r.bestPart.label });
  if (deep && r.mistakeDrop) tiles.push({ big: `−${r.mistakeDrop.pct}%`, small: `lỗi ${r.mistakeDrop.label.toLowerCase()}` });
  tiles.push({ big: `${r.daysStudied}/7`, small: "ngày có học" });
  if (r.questions > 0) tiles.push({ big: r.questions.toLocaleString("vi-VN"), small: "câu đã làm" });
  if (r.streak > 1) tiles.push({ big: String(r.streak), small: "ngày liên tiếp" });
  if (r.vocabReviews > 0) tiles.push({ big: String(r.vocabReviews), small: "lượt ôn từ" });
  return tiles.slice(0, 3);
}
