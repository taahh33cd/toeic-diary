import { prisma } from "@/lib/db/prisma";
import { baseUnit, scaleFor, type SubmissionFeedback } from "@/lib/submissions";
import type { PartNumber } from "@/lib/roadmap/types";
import { subskillOfAttempt } from "./registry";
import { rankWeaknesses, type LrRun, type PracticeRun, type SwRun, type WeaknessResult } from "./weakness";

const DAY = 86_400_000;

function toPart(v: unknown): PartNumber | null {
  const n = Number(v);
  return Number.isInteger(n) && n >= 1 && n <= 7 ? (n as PartNumber) : null;
}

/** Đọc mọi nguồn trong 180 ngày gần nhất rồi xếp hạng điểm yếu. */
export async function loadWeaknesses(userId: string, now = new Date()): Promise<WeaknessResult> {
  const since = new Date(now.getTime() - 180 * DAY);
  const [fulls, practices, subs, attempts, ipa] = await Promise.all([
    prisma.fullTestAttempt.findMany({
      where: { userId, status: "done", completedAt: { gte: since } },
      select: { partScores: true, total: true, completedAt: true },
      orderBy: { completedAt: "desc" },
    }),
    prisma.partPracticeAttempt.findMany({
      where: { userId, status: "done", completedAt: { gte: since } },
      select: { part: true, correct: true, gradable: true, completedAt: true },
    }),
    prisma.skillSubmission.findMany({
      where: { userId, status: "graded", updatedAt: { gte: since } },
      select: { skill: true, unit: true, feedback: true, gradedAt: true, updatedAt: true },
    }),
    prisma.subskillAttempt.findMany({
      where: { userId, itemIdx: null, completedAt: { gte: since } },
      select: { part: true, score: true, completedAt: true },
    }),
    prisma.ipaAttempt.findMany({
      where: { userId, itemIdx: null, completedAt: { gte: since } },
      select: { score: true, completedAt: true },
    }),
  ]);

  const lr: LrRun[] = [];
  for (const f of fulls) {
    if (!f.completedAt || !Array.isArray(f.partScores)) continue;
    for (const ps of f.partScores as unknown[]) {
      const { part, correct, gradable } = (ps ?? {}) as Record<string, unknown>;
      const p = toPart(part);
      if (p && typeof correct === "number" && typeof gradable === "number" && gradable > 0)
        lr.push({ part: p, correct, gradable, at: f.completedAt });
    }
  }
  for (const a of practices) {
    const p = toPart(a.part);
    if (p && a.correct != null && a.gradable && a.completedAt)
      lr.push({ part: p, correct: a.correct, gradable: a.gradable, at: a.completedAt });
  }

  const sw: SwRun[] = [];
  for (const s of subs) {
    if (s.skill !== "speaking" && s.skill !== "writing") continue;
    const fb = s.feedback as SubmissionFeedback | null;
    const scores = (fb?.items ?? []).map((i) => i.score).filter((x): x is number => typeof x === "number");
    if (!scores.length) continue;
    const unit = baseUnit(s.skill, s.unit);
    const scale = scaleFor(s.skill, unit);
    const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
    sw.push({ skill: s.skill, unit, ratio: avg / scale, avg, scale, at: s.gradedAt ?? s.updatedAt });
  }

  const practice: PracticeRun[] = [];
  for (const a of attempts) {
    const id = subskillOfAttempt(a.part);
    if (id) practice.push({ subskillId: id, score: a.score, at: a.completedAt });
  }
  for (const a of ipa) practice.push({ subskillId: "ipa", score: a.score, at: a.completedAt });

  const latestTotal = fulls.find((f) => typeof f.total === "number")?.total ?? null;
  return rankWeaknesses({ now, lr, sw, practice, latestTotal });
}
