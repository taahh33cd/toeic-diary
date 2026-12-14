/**
 * Cột mốc của nhật ký — mỗi mốc có ngày thật, suy ra từ dữ liệu làm bài, không
 * lưu riêng. Chạy ở server.
 */

import { prisma } from "@/lib/db/prisma";
import { classifyMistake, MISTAKE_CATEGORIES, type MistakeCategoryId } from "@/lib/dictation/mistakes";
import { accuracy, estimateFrom, loadRuns } from "./data";

const DAY = 86_400_000;
const WEEK = 7 * DAY;

export type MilestoneKind = "start" | "test" | "part" | "streak" | "estimate" | "mistake" | "count";

export type Milestone = {
  key: string;
  at: Date;
  kind: MilestoneKind;
  title: string;
  detail?: string;
  /** Lộ điểm ước tính/phân tích sâu — ẩn với tài khoản dùng thử */
  deep?: boolean;
};

const COUNT_STEPS = {
  dictation: [10, 50, 100, 200, 500],
  grammar: [100, 500, 1000, 2000, 5000],
  vocab: [10, 50, 100, 200, 500],
};

/** Mốc thứ n trong danh sách ngày (đã sắp tăng dần). */
function nthDates(dates: Date[], steps: number[]): { n: number; at: Date }[] {
  return steps.filter((n) => dates.length >= n).map((n) => ({ n, at: dates[n - 1] }));
}

export async function loadMilestones(userId: string, now = new Date()): Promise<Milestone[]> {
  const t = now.getTime();
  const out: Milestone[] = [];

  const [profile, fullTests, streaks, dictDone, grammarDates, vocabMastered, dict, runsData] = await Promise.all([
    prisma.profile.findUnique({ where: { id: userId }, select: { createdAt: true, goalSetAt: true, toeicTarget: true, goalStartScore: true } }),
    prisma.fullTestAttempt.findMany({
      where: { userId, status: "done", total: { not: null } },
      select: { id: true, total: true, completedAt: true, updatedAt: true },
      orderBy: { completedAt: "asc" },
    }),
    prisma.xpEvent.findMany({ where: { userId, source: { in: ["streak_7", "streak_30", "streak_100"] } }, select: { source: true, createdAt: true } }),
    prisma.userProgress.findMany({
      where: { userId, bestScore: { gte: 70 }, completedAt: { not: null } },
      select: { completedAt: true }, orderBy: { completedAt: "asc" },
    }),
    prisma.grammarAttempt.findMany({ where: { userId }, select: { createdAt: true }, orderBy: { createdAt: "asc" } }),
    prisma.xpEvent.findMany({ where: { userId, source: "vocab_master" }, select: { createdAt: true }, orderBy: { createdAt: "asc" } }),
    prisma.dictationAttempt.findMany({
      where: { userId, attemptNo: 1, createdAt: { gte: new Date(t - 16 * WEEK) } },
      select: { createdAt: true, mistakes: true, total: true },
    }),
    loadRuns(userId, new Date(t - 400 * DAY)),
  ]);

  // ── Bắt đầu ──
  if (profile?.goalSetAt) {
    out.push({
      key: "start", at: profile.goalSetAt, kind: "start", title: "Mở nhật ký",
      detail: [profile.toeicTarget ? `mục tiêu ${profile.toeicTarget}` : null, profile.goalStartScore ? `bắt đầu ~${profile.goalStartScore}` : null].filter(Boolean).join(" · ") || undefined,
    });
  } else if (profile) {
    out.push({ key: "start", at: profile.createdAt, kind: "start", title: "Bắt đầu học trên TOEIC Diary" });
  }

  // ── Đề full: lần đầu + kỷ lục ──
  let best = 0;
  fullTests.forEach((f, i) => {
    const at = f.completedAt ?? f.updatedAt;
    const total = f.total as number;
    if (i === 0) out.push({ key: `full-first`, at, kind: "test", title: `Đề full đầu tiên: ${total} điểm` });
    else if (total > best) out.push({ key: `full-best-${f.id}`, at, kind: "test", title: `Kỷ lục mới: ${total} điểm`, detail: `+${total - best} so với kỷ lục cũ` });
    best = Math.max(best, total);
  });

  // ── Part lần đầu đạt 80% (lượt có ≥ 5 câu chấm) ──
  const partRuns = runsData.runs.filter((r) => r.gradable >= 5).sort((a, b) => a.at.getTime() - b.at.getTime());
  for (let p = 1; p <= 7; p++) {
    const hit = partRuns.find((r) => r.part === p && r.correct / r.gradable >= 0.8);
    if (hit) out.push({ key: `part80-${p}`, at: hit.at, kind: "part", title: `Part ${p} lần đầu đạt 80%` });
  }

  // ── Chuỗi ngày ──
  const STREAK_LABEL: Record<string, string> = { streak_7: "Chuỗi 7 ngày học", streak_30: "Chuỗi 30 ngày học", streak_100: "Chuỗi 100 ngày học" };
  for (const s of streaks) out.push({ key: `${s.source}-${s.createdAt.getTime()}`, at: s.createdAt, kind: "streak", title: STREAK_LABEL[s.source] });

  // ── Điểm ước tính vượt mốc trăm (tính lại theo từng tuần, cửa sổ 30 ngày) ──
  const firstRun = runsData.runs.reduce((m, r) => Math.min(m, r.at.getTime()), t);
  let prevEst: number | null = null;
  for (let end = firstRun + 30 * DAY; end <= t + WEEK; end += WEEK) {
    const e = Math.min(end, t);
    const acc = Object.fromEntries([1, 2, 3, 4, 5, 6, 7].map((p) => [p, accuracy(runsData.runs, p, e - 30 * DAY, e + 1)]));
    const est = estimateFrom(acc)?.total ?? null;
    if (est !== null && prevEst !== null) {
      for (let step = Math.floor(prevEst / 100) * 100 + 100; step <= est; step += 100) {
        out.push({ key: `est-${step}`, at: new Date(e), kind: "estimate", title: `Điểm ước tính vượt ${step}`, deep: true });
      }
    }
    if (est !== null) prevEst = prevEst === null ? est : Math.max(prevEst, est);
    if (e === t) break;
  }

  // ── Lỗi nghe giảm mạnh: 2 tuần gần so với 2 tuần trước đó ──
  const weekly = new Map<MistakeCategoryId, number[]>(); // index 0 = cũ nhất
  const weekItems = Array(16).fill(0); // số chỗ đã chép mỗi tuần — mẫu số
  for (const d of dict) {
    const w = 15 - Math.floor((t - d.createdAt.getTime()) / WEEK);
    if (w < 0 || w > 15) continue;
    weekItems[w] += d.total;
    if (!Array.isArray(d.mistakes)) continue;
    for (const m of d.mistakes as { e?: unknown; g?: unknown }[]) {
      if (typeof m?.e !== "string" || !m.e.trim()) continue;
      const id = classifyMistake(m.e, typeof m.g === "string" ? m.g : "");
      const arr = weekly.get(id) ?? Array(16).fill(0);
      arr[w]++;
      weekly.set(id, arr);
    }
  }
  for (const [id, arr] of weekly) {
    let found: { w: number; drop: number } | null = null;
    for (let w = 3; w < 16; w++) {
      // So TỈ LỆ lỗi, không so số lỗi: tuần học ít thì đương nhiên ít lỗi.
      const before = arr[w - 3] + arr[w - 2], after = arr[w - 1] + arr[w];
      const nBefore = weekItems[w - 3] + weekItems[w - 2], nAfter = weekItems[w - 1] + weekItems[w];
      if (before < 8 || nBefore < 30 || nAfter < 30) continue;
      const ratio = (after / nAfter) / (before / nBefore);
      if (ratio <= 0.6) found = { w, drop: Math.round((1 - ratio) * 100) };
    }
    if (found) {
      const label = MISTAKE_CATEGORIES.find((c) => c.id === id)!.label;
      out.push({ key: `mistake-${id}`, at: new Date(t - (15 - found.w) * WEEK), kind: "mistake", title: `Lỗi “${label.toLowerCase()}” giảm ${found.drop}%`, detail: "tỉ lệ lỗi so với 2 tuần trước đó", deep: true });
    }
  }

  // ── Số bài / câu / từ ──
  for (const { n, at } of nthDates(dictDone.map((d) => d.completedAt as Date), COUNT_STEPS.dictation)) {
    out.push({ key: `dict-${n}`, at, kind: "count", title: `Hoàn thành ${n} bài chép chính tả` });
  }
  for (const { n, at } of nthDates(grammarDates.map((g) => g.createdAt), COUNT_STEPS.grammar)) {
    out.push({ key: `gram-${n}`, at, kind: "count", title: `Làm ${n.toLocaleString("vi-VN")} câu ngữ pháp` });
  }
  for (const { n, at } of nthDates(vocabMastered.map((v) => v.createdAt), COUNT_STEPS.vocab)) {
    out.push({ key: `vocab-${n}`, at, kind: "count", title: `Thuộc ${n} từ vựng` });
  }

  return out.sort((a, b) => b.at.getTime() - a.at.getTime());
}

/** "hôm nay", "3 ngày trước", "2 tuần trước", "12/10/2026" */
export function relativeDay(at: Date, now = new Date()): string {
  const days = Math.floor((now.getTime() - at.getTime()) / DAY);
  if (days <= 0) return "hôm nay";
  if (days === 1) return "hôm qua";
  if (days < 7) return `${days} ngày trước`;
  if (days < 35) return `${Math.floor(days / 7)} tuần trước`;
  return at.toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
}
