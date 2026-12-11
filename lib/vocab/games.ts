import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { recordXp } from "@/lib/xp";

/**
 * Game ôn từ vựng: XP, kỷ lục, bảng xếp hạng.
 *
 * XP do SERVER tính từ kết quả client gửi lên (dãy đúng/sai, thời gian), có
 * trần mỗi ngày — client không tự khai số XP. Kỷ lục và lịch sử nằm trong
 * metadata của xp_events (source "vocab_game"), không cần bảng riêng.
 */

/** Mục tiêu XP từ vựng mỗi ngày. */
export const DAILY_GOAL = 50;
/** Trần XP game mỗi ngày, chống bấm cày. */
export const DAILY_GAME_CAP = 400;
/** Nguồn XP tính vào bảng xếp hạng từ vựng. */
export const VOCAB_SOURCES = ["vocab_review", "vocab_master", "vocab_game"];

export type GameKind = "session" | "match" | "synonym";

export type FinishInput =
  | { kind: "session"; results: boolean[]; preset?: "normal" | "quick" }
  | { kind: "match"; timeMs: number; pairs: number; misses: number }
  | { kind: "synonym"; correct: number; total: number; leftSec: number };

// ── Thời gian theo giờ Việt Nam (UTC+7, không đổi giờ) ───────────────────────

const VN = 7 * 3600_000;

function vnParts(d = new Date()) {
  const v = new Date(d.getTime() + VN);
  return { y: v.getUTCFullYear(), m: v.getUTCMonth(), d: v.getUTCDate(), dow: v.getUTCDay() };
}

export function startOfToday(now = new Date()): Date {
  const p = vnParts(now);
  return new Date(Date.UTC(p.y, p.m, p.d) - VN);
}

/** Thứ Hai 00:00 giờ VN của tuần chứa `now`. */
export function startOfWeek(now = new Date()): Date {
  const p = vnParts(now);
  return new Date(Date.UTC(p.y, p.m, p.d - ((p.dow + 6) % 7)) - VN);
}

export function startOfMonth(now = new Date()): Date {
  const p = vnParts(now);
  return new Date(Date.UTC(p.y, p.m, 1) - VN);
}

// ── XP ──────────────────────────────────────────────────────────────────────

/** Combo theo dãy đúng/sai: mỗi câu đúng 10 XP × min(combo, 3). */
export function sessionXp(results: boolean[]): { xp: number; bestCombo: number; correct: number } {
  let combo = 0;
  let best = 0;
  let xp = 0;
  let correct = 0;
  for (const ok of results) {
    if (ok) {
      combo++;
      correct++;
      best = Math.max(best, combo);
      xp += 10 * Math.min(combo, 3);
    } else combo = 0;
  }
  return { xp, bestCombo: best, correct };
}

async function sumXp(userId: string, from: Date, sources: string[]): Promise<number> {
  const r = await prisma.xpEvent.aggregate({
    where: { userId, source: { in: sources }, createdAt: { gte: from } },
    _sum: { xp: true },
  });
  return r._sum.xp ?? 0;
}

export async function bestMatchMs(userId: string): Promise<number | null> {
  const rows = await prisma.$queryRaw<{ best: number | null }[]>`
    SELECT MIN((metadata->>'timeMs')::int) AS best FROM xp_events
    WHERE user_id = ${userId} AND source = 'vocab_game' AND metadata->>'kind' = 'match'`;
  return rows[0]?.best ?? null;
}

export async function bestCombo(userId: string): Promise<number> {
  const rows = await prisma.$queryRaw<{ best: number | null }[]>`
    SELECT MAX((metadata->>'bestCombo')::int) AS best FROM xp_events
    WHERE user_id = ${userId} AND source = 'vocab_game' AND metadata->>'kind' = 'session'`;
  return rows[0]?.best ?? 0;
}

export interface FinishResult {
  xp: number;
  capped: boolean;
  record: boolean;
  previousBest: number | null;
  bestCombo?: number;
  todayXp: number;
  goal: number;
  streak: number;
  rank: number | null;
}

export async function finishGame(userId: string, input: FinishInput): Promise<FinishResult> {
  let xp = 0;
  let record = false;
  let previousBest: number | null = null;
  let combo: number | undefined;
  const meta: Record<string, unknown> = { kind: input.kind };

  if (input.kind === "session") {
    const r = sessionXp(input.results);
    xp = r.xp;
    combo = r.bestCombo;
    previousBest = await bestCombo(userId);
    record = r.bestCombo >= 3 && r.bestCombo > previousBest;
    Object.assign(meta, { bestCombo: r.bestCombo, correct: r.correct, total: input.results.length, preset: input.preset ?? "normal" });
  } else if (input.kind === "match") {
    previousBest = await bestMatchMs(userId);
    const xong = input.pairs >= 6;
    record = xong && (previousBest === null || input.timeMs < previousBest);
    xp = xong ? 25 + (record ? 15 : 0) : 0;
    if (xong) Object.assign(meta, { timeMs: input.timeMs, misses: input.misses });
  } else {
    xp = 15 * input.correct + Math.min(15, Math.round(Math.max(0, input.leftSec) / 3));
    Object.assign(meta, { correct: input.correct, total: input.total });
  }

  const daChoi = await sumXp(userId, startOfToday(), ["vocab_game"]);
  const capped = daChoi + xp > DAILY_GAME_CAP;
  if (capped) xp = Math.max(0, DAILY_GAME_CAP - daChoi);

  // Luôn ghi (kể cả 0 XP): giữ chuỗi ngày và lưu kỷ lục
  const r = await recordXp(userId, "vocab_game", xp, meta);
  const [todayXp, board] = await Promise.all([sumXp(userId, startOfToday(), VOCAB_SOURCES), leaderboard("week", userId)]);

  return {
    xp,
    capped,
    record,
    previousBest,
    bestCombo: combo,
    todayXp,
    goal: DAILY_GOAL,
    streak: r.streak,
    rank: board.me?.rank ?? null,
  };
}

// ── Bảng xếp hạng ───────────────────────────────────────────────────────────

/** "Nguyễn Văn Minh" → "Minh N." — tên gọi + chữ cái đầu của họ. */
export function tenNgan(displayName: string | null): string {
  const parts = (displayName ?? "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "Học viên";
  if (parts.length === 1) return parts[0];
  return `${parts[parts.length - 1]} ${parts[0][0].toUpperCase()}.`;
}

export interface BoardRow {
  rank: number;
  name: string;
  xp: number;
  /** Đổi hạng so với kỳ trước: dương = lên; null = kỳ trước chưa có mặt */
  move: number | null;
  isMe: boolean;
}

async function tongTheoKy(from: Date, to: Date) {
  return prisma.$queryRaw<{ user_id: string; display_name: string | null; xp: number }[]>`
    SELECT x.user_id, p.display_name, SUM(x.xp)::int AS xp
    FROM xp_events x JOIN profiles p ON p.id = x.user_id
    WHERE x.source IN (${Prisma.join(VOCAB_SOURCES)})
      AND x.created_at >= ${from} AND x.created_at < ${to}
      AND p.role = 'student' AND p.student_code IS NOT NULL AND p.student_code <> 'TEST'
    GROUP BY x.user_id, p.display_name
    HAVING SUM(x.xp) > 0
    ORDER BY xp DESC, x.user_id`;
}

export async function leaderboard(period: "week" | "month", userId: string, limit = 20) {
  const now = new Date();
  const start = period === "week" ? startOfWeek(now) : startOfMonth(now);
  const prevStart =
    period === "week" ? new Date(start.getTime() - 7 * 86_400_000) : startOfMonth(new Date(start.getTime() - 86_400_000));
  const [cur, prev] = await Promise.all([tongTheoKy(start, new Date(now.getTime() + 60_000)), tongTheoKy(prevStart, start)]);
  const hangTruoc = new Map(prev.map((r, i) => [r.user_id, i + 1]));

  const all: BoardRow[] = cur.map((r, i) => {
    const truoc = hangTruoc.get(r.user_id);
    return { rank: i + 1, name: tenNgan(r.display_name), xp: r.xp, move: truoc ? truoc - (i + 1) : null, isMe: r.user_id === userId };
  });
  const meRow = all.find((r) => r.isMe) ?? null;
  const above = meRow && meRow.rank > 1 ? all[meRow.rank - 2] : null;
  return {
    period,
    reset: period === "week" ? "làm mới mỗi thứ Hai" : "làm mới ngày 1 hằng tháng",
    rows: all.slice(0, limit),
    me: meRow,
    above: above ? { name: above.name, gap: above.xp - meRow!.xp + 1 } : null,
    total: all.length,
  };
}

export async function gameStats(userId: string) {
  const [todayXp, profile, match, combo, board] = await Promise.all([
    sumXp(userId, startOfToday(), VOCAB_SOURCES),
    prisma.profile.findUnique({ where: { id: userId }, select: { currentStreak: true, lastActiveDate: true } }),
    bestMatchMs(userId),
    bestCombo(userId),
    leaderboard("week", userId, 3),
  ]);
  // Chuỗi chỉ còn sống nếu hôm qua hoặc hôm nay có học
  const last = profile?.lastActiveDate?.getTime() ?? 0;
  const streak = last >= startOfToday().getTime() - 86_400_000 ? profile?.currentStreak ?? 0 : 0;
  return { todayXp, goal: DAILY_GOAL, streak, bestMatchMs: match, bestCombo: combo, top: board.rows, me: board.me };
}
