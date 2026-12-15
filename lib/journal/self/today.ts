/**
 * Trang "Hôm nay" của nhật ký tự học: việc cần làm (kèm lý do lấy từ dữ liệu),
 * phút học tuần này, chuỗi ngày. Chạy ở server.
 */

import { prisma } from "@/lib/db/prisma";
import { isUsageExempt, FREE_LIMIT_SECONDS } from "@/lib/access";
import { xpToNextLevel } from "@/lib/xp";
import { loadWeaknesses } from "@/lib/subskills/weakness-server";
import { loadAttemptHistory } from "@/lib/journal/attempts";
import { addDays, mondayOf, vnDateKey, weekDays } from "@/lib/roadmap/vn-date";
import { loadAbility, loadActivity, loadErrorLog, secondsByDay, type Ability, type ErrorRow } from "./data";
import { loadMilestones, type Milestone } from "./milestones";
import { defaultRecapMonday, loadWeeklyRecap, type WeeklyRecap } from "./recap";

const DAY = 86_400_000;

export type TodayTask = {
  key: string;
  title: string;
  meta?: string;
  /** Vì sao nhật ký gợi ý việc này */
  reason?: string;
  href: string;
  done: boolean;
};

export type SelfProfile = {
  name: string;
  paid: boolean;
  freeSecondsLeft: number;
  premiumUntil: Date | null;
  target: number | null;
  examMonth: string | null;
  minutesPerDay: number | null;
  startScore: number | null;
  goalSet: boolean;
  streak: number;
  level: number;
  totalXp: number;
  xpPct: number;
  /** XP còn thiếu để lên cấp kế tiếp */
  xpToNext: number;
};

export async function loadSelfProfile(userId: string, fallbackName: string): Promise<SelfProfile | null> {
  const p = await prisma.profile.findUnique({
    where: { id: userId },
    select: {
      displayName: true, role: true, studentCode: true, enrolledCourses: true, premiumUntil: true, freeUsageSeconds: true,
      toeicTarget: true, goalExamMonth: true, goalMinutesPerDay: true, goalStartScore: true, goalSetAt: true,
      currentStreak: true, lastActiveDate: true, level: true, totalXp: true,
    },
  });
  if (!p) return null;
  // Chuỗi chỉ còn sống nếu học hôm nay hoặc hôm qua — cột current_streak chỉ
  // được cập nhật lúc có hoạt động nên có thể đã cũ.
  const today = vnDateKey();
  const last = p.lastActiveDate ? vnDateKey(p.lastActiveDate) : null;
  const alive = last === today || last === addDays(today, -1);
  return {
    name: p.displayName ?? fallbackName,
    paid: isUsageExempt(p),
    freeSecondsLeft: Math.max(0, FREE_LIMIT_SECONDS - p.freeUsageSeconds),
    premiumUntil: p.premiumUntil,
    target: p.toeicTarget,
    examMonth: p.goalExamMonth,
    minutesPerDay: p.goalMinutesPerDay,
    startScore: p.goalStartScore,
    goalSet: p.goalSetAt !== null,
    streak: alive ? p.currentStreak : 0,
    level: p.level,
    totalXp: p.totalXp,
    xpPct: xpToNextLevel(p.totalXp).pct,
    xpToNext: Math.max(0, xpToNextLevel(p.totalXp).next - p.totalXp),
  };
}

export type WeekStrip = {
  days: { key: string; label: string; minutes: number; today: boolean; future: boolean }[];
  minutes: number;
  prevMinutes: number;
};

const WD = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];

export type SelfToday = {
  tasks: TodayTask[];
  week: WeekStrip;
  ability: Ability;
  topErrors: (ErrorRow & { group: string })[];
  milestones: Milestone[];
  recap: WeeklyRecap;
};

export async function loadSelfToday(userId: string, now = new Date()): Promise<SelfToday> {
  const today = vnDateKey(now);
  const monday = mondayOf(today);
  const prevMonday = addDays(monday, -7);
  const todayStart = new Date(`${today}T00:00:00+07:00`);

  const [ability, activity, errors, due, reviewedToday, weak, history, milestones, recap] = await Promise.all([
    loadAbility(userId, now),
    loadActivity(userId, new Date(`${prevMonday}T00:00:00+07:00`)),
    loadErrorLog(userId, 7, now),
    prisma.vocabProgress.count({ where: { userId, dueAt: { lte: now } } }),
    prisma.xpEvent.count({ where: { userId, createdAt: { gte: todayStart }, source: { in: ["vocab_review", "vocab_game"] } } }),
    loadWeaknesses(userId, now).catch(() => ({ state: "empty" as const })),
    loadAttemptHistory(userId).catch(() => []),
    loadMilestones(userId, now).catch(() => [] as Milestone[]),
    loadWeeklyRecap(userId, defaultRecapMonday(today), { withMilestones: false }),
  ]);

  // ── Tuần này ──
  const byDay = secondsByDay(activity);
  const days = weekDays(monday).map((key) => ({
    key,
    label: WD[new Date(`${key}T00:00:00Z`).getUTCDay()],
    minutes: Math.round((byDay.get(key) ?? 0) / 60),
    today: key === today,
    future: key > today,
  }));
  const prevMinutes = weekDays(prevMonday).reduce((a, k) => a + Math.round((byDay.get(k) ?? 0) / 60), 0);
  const week = { days, minutes: days.reduce((a, d) => a + d.minutes, 0), prevMinutes };

  // ── Việc hôm nay ──
  const tasks: TodayTask[] = [];
  if (due > 0) {
    tasks.push({ key: "vocab", title: `Ôn ${due} từ đến hạn`, meta: `~${Math.max(2, Math.ceil((due * 15) / 60))} phút`, reason: "Ôn đúng hạn thì nhớ lâu hơn nhiều", href: "/journal/vocab", done: false });
  } else if (reviewedToday > 0) {
    tasks.push({ key: "vocab", title: "Ôn từ vựng hôm nay", href: "/journal/vocab", done: true });
  }

  const used = new Set<string>();
  if (weak.state === "ok") {
    const item = weak.items.find((i) => !i.improving) ?? weak.items[0];
    if (item) {
      used.add(item.subskill.href);
      tasks.push({ key: `weak-${item.key}`, title: `${item.area} · ${item.subskill.title}`, meta: "~10 phút", reason: `vì ${item.evidence.split(";")[0]}`, href: item.subskill.href, done: false });
    }
  }

  const topListening = errors.listening[0];
  if (topListening && topListening.count >= 3 && !used.has(topListening.fixHref)) {
    tasks.push({ key: `lis-${topListening.key}`, title: topListening.fixLabel, meta: "~10 phút", reason: `vì ${topListening.label.toLowerCase()} ${topListening.count} lần tuần này`, href: topListening.fixHref, done: false });
  }

  const unfinished = history.find((a) => a.status === "in_progress" && now.getTime() - a.at.getTime() < 14 * DAY);
  if (unfinished) {
    tasks.push({ key: `resume-${unfinished.id}`, title: `Làm tiếp: ${unfinished.groupLabel} · ${unfinished.testTitle}`, meta: `đã trả lời ${unfinished.answered} câu`, href: unfinished.testHref, done: false });
  }

  // Chưa có dữ liệu gì: vài việc mở đầu
  if (!ability.hasData && tasks.filter((t) => !t.done).length < 2) {
    tasks.push(
      { key: "start-dict", title: "Chép chính tả Part 1 · bài đầu tiên", meta: "~10 phút", reason: "Nhật ký bắt đầu ghi lỗi nghe của bạn", href: "/dictation", done: false },
      { key: "start-p2", title: "Luyện đề Part 2", meta: "~10 phút", reason: "Để nhật ký đo được năng lực nghe", href: "/skills/listening/part2", done: false },
    );
  }

  const topErrors = [
    ...errors.listening.map((r) => ({ ...r, group: "Nghe" })),
    ...errors.grammar.map((r) => ({ ...r, group: "Ngữ pháp" })),
    ...errors.reading.map((r) => ({ ...r, group: "Đọc" })),
  ].filter((r) => r.count > 0).sort((a, b) => b.count - a.count).slice(0, 4);

  return { tasks: tasks.slice(0, 5), week, ability, topErrors, milestones, recap };
}
