import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { recordXp } from "@/lib/xp";
import { cham, dayKey, MAX_GUESSES, wordOfDay } from "./daily-word";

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

export type GameKind = "session" | "match" | "synonym" | "wordform" | "rain" | "daily";

export type FinishInput =
  | { kind: "session"; results: boolean[]; extra?: number; allMastered?: boolean; mastered?: number; preset?: "normal" | "quick" }
  | { kind: "match"; timeMs: number; pairs: number; misses: number }
  | { kind: "synonym"; correct: number; total: number; leftSec: number }
  | { kind: "wordform"; correct: number; total: number }
  | { kind: "rain"; cleared: number; level: number }
  | { kind: "daily"; guesses: string[] };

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

/** Phiên ôn thuộc hết từ chừng này từ trở lên mới được thưởng */
const SESSION_BONUS_MIN = 5;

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

/** Điểm cao nhất của một game tính theo metadata.score (chọn dạng từ, mưa từ). */
export async function bestScore(userId: string, kind: "wordform" | "rain"): Promise<number | null> {
  const rows = await prisma.$queryRaw<{ best: number | null }[]>`
    SELECT MAX((metadata->>'score')::int) AS best FROM xp_events
    WHERE user_id = ${userId} AND source = 'vocab_game' AND metadata->>'kind' = ${kind}`;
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
    // Hỏi lại đúng: 2 XP/câu; thuộc hết phiên đủ lớn: +20
    const extra = Math.min(input.extra ?? 0, 150);
    const bonus = input.allMastered && input.results.length >= SESSION_BONUS_MIN ? 20 : 0;
    xp = r.xp + 2 * extra + bonus;
    combo = r.bestCombo;
    previousBest = await bestCombo(userId);
    record = r.bestCombo >= 3 && r.bestCombo > previousBest;
    Object.assign(meta, { bestCombo: r.bestCombo, correct: r.correct, total: input.results.length, extra, bonus, mastered: input.mastered ?? null, preset: input.preset ?? "normal" });
  } else if (input.kind === "match") {
    previousBest = await bestMatchMs(userId);
    const xong = input.pairs >= 6;
    record = xong && (previousBest === null || input.timeMs < previousBest);
    xp = xong ? 25 + (record ? 15 : 0) : 0;
    if (xong) Object.assign(meta, { timeMs: input.timeMs, misses: input.misses });
  } else if (input.kind === "synonym") {
    xp = 15 * input.correct + Math.min(15, Math.round(Math.max(0, input.leftSec) / 3));
    Object.assign(meta, { correct: input.correct, total: input.total });
  } else if (input.kind === "wordform") {
    xp = 8 * input.correct;
    previousBest = await bestScore(userId, "wordform");
    record = input.correct > 0 && input.correct > (previousBest ?? 0);
    Object.assign(meta, { correct: input.correct, total: input.total, score: input.correct });
  } else if (input.kind === "rain") {
    xp = Math.min(120, 5 * input.cleared);
    previousBest = await bestScore(userId, "rain");
    record = input.cleared > 0 && input.cleared > (previousBest ?? 0);
    Object.assign(meta, { cleared: input.cleared, level: input.level, score: input.cleared });
  } else {
    // Từ của ngày: server tự chấm lại các lượt đoán, mỗi ngày chỉ thưởng một lần
    const { word } = wordOfDay();
    const g = input.guesses.slice(0, MAX_GUESSES).map((x) => x.toLowerCase());
    const n = g.findIndex((x) => x === word);
    const solved = n >= 0;
    const daChoi = await prisma.$queryRaw<{ c: number }[]>`
      SELECT COUNT(*)::int AS c FROM xp_events
      WHERE user_id = ${userId} AND source = 'vocab_game' AND metadata->>'kind' = 'daily' AND metadata->>'day' = ${dayKey()}`;
    xp = (daChoi[0]?.c ?? 0) > 0 ? 0 : solved ? Math.max(20, 70 - 10 * n) : g.length >= MAX_GUESSES ? 5 : 0;
    Object.assign(meta, { day: dayKey(), solved, tries: solved ? n + 1 : g.length });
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
  const [todayXp, profile, match, combo, board, wf, rain, daily] = await Promise.all([
    sumXp(userId, startOfToday(), VOCAB_SOURCES),
    prisma.profile.findUnique({ where: { id: userId }, select: { currentStreak: true, lastActiveDate: true } }),
    bestMatchMs(userId),
    bestCombo(userId),
    leaderboard("week", userId, 3),
    bestScore(userId, "wordform"),
    bestScore(userId, "rain"),
    dailyStats(userId),
  ]);
  // Chuỗi chỉ còn sống nếu hôm qua hoặc hôm nay có học
  const last = profile?.lastActiveDate?.getTime() ?? 0;
  const streak = last >= startOfToday().getTime() - 86_400_000 ? profile?.currentStreak ?? 0 : 0;
  return {
    todayXp, goal: DAILY_GOAL, streak, bestMatchMs: match, bestCombo: combo, top: board.rows, me: board.me,
    bestWordform: wf, bestRain: rain, daily,
  };
}

// ── Từ của ngày ─────────────────────────────────────────────────────────────

/** Ai đã chơi hôm nay: mình (đã xong chưa, mấy lượt) + cả trung tâm đoán đúng bao nhiêu. */
export async function dailyStats(userId: string) {
  const day = dayKey();
  const all = await prisma.$queryRaw<{ user_id: string; solved: boolean; tries: number; counted: boolean }[]>`
    SELECT DISTINCT ON (x.user_id) x.user_id, (x.metadata->>'solved')::boolean AS solved, (x.metadata->>'tries')::int AS tries,
      (p.role = 'student' AND p.student_code IS NOT NULL AND p.student_code <> 'TEST') AS counted
    FROM xp_events x JOIN profiles p ON p.id = x.user_id
    WHERE x.source = 'vocab_game' AND x.metadata->>'kind' = 'daily' AND x.metadata->>'day' = ${day}
    ORDER BY x.user_id, x.created_at`;
  const mine = all.find((r) => r.user_id === userId) ?? null;
  // Số liệu chung chỉ tính học viên thật (bỏ tài khoản TEST, giáo viên)
  const rows = all.filter((r) => r.counted);
  const solved = rows.filter((r) => r.solved);
  return {
    day,
    length: wordOfDay().word.length,
    played: rows.length,
    solvedCount: solved.length,
    avgTries: solved.length ? Math.round((solved.reduce((a, r) => a + r.tries, 0) / solved.length) * 10) / 10 : null,
    mine: mine ? { solved: mine.solved, tries: mine.tries } : null,
  };
}

/** Chấm các lượt đoán hôm nay. Lộ đáp án và nghĩa chỉ khi đã xong (đúng hoặc hết lượt). */
export function checkDaily(guesses: string[]) {
  const { word, meaning, level } = wordOfDay();
  const g = guesses.slice(0, MAX_GUESSES).map((x) => x.toLowerCase());
  const rows = g.map((x) => ({ guess: x, marks: cham(x, word) }));
  const solved = g.includes(word);
  const over = solved || g.length >= MAX_GUESSES;
  return {
    length: word.length,
    rows,
    solved,
    over,
    // Gợi ý nghĩa sau 3 lượt sai — đủ khó để vui, đủ dễ để không bỏ cuộc
    hint: !over && g.length >= 3 ? meaning : null,
    level,
    answer: over ? { word, meaning } : null,
  };
}
