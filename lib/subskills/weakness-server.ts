import { prisma } from "@/lib/db/prisma";
import { baseUnit, scaleFor, type SubmissionFeedback } from "@/lib/submissions";
import type { PartNumber } from "@/lib/roadmap/types";
import { subskillOfAttempt } from "./registry";
import { rankWeaknesses, type LrRun, type PracticeRun, type SwRun, type WeaknessResult } from "./weakness";

const DAY = 86_400_000;

/** Số câu đầu–cuối của từng part trong đề full (đánh số 1–200). */
const PART_RANGE: Record<PartNumber, [number, number]> = {
  1: [1, 6], 2: [7, 31], 3: [32, 70], 4: [71, 100], 5: [101, 130], 6: [131, 146], 7: [147, 200],
};
/** Part trả lời dưới nửa số câu = nộp dở/bỏ trống, không phải yếu — bỏ qua. */
const MIN_ANSWERED = 0.5;

function answeredNumbers(answers: unknown): number[] {
  if (!answers || typeof answers !== "object") return [];
  return Object.entries(answers as Record<string, unknown>)
    .filter(([, v]) => typeof v === "string" && v.trim() !== "")
    .map(([k]) => Number(k))
    .filter(Number.isFinite);
}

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
      select: { partScores: true, total: true, completedAt: true, answers: true },
      orderBy: { completedAt: "desc" },
    }),
    prisma.partPracticeAttempt.findMany({
      where: { userId, status: "done", completedAt: { gte: since } },
      select: { part: true, correct: true, gradable: true, completedAt: true, answers: true },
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
    const answered = answeredNumbers(f.answers);
    for (const ps of f.partScores as unknown[]) {
      const { part, correct, gradable } = (ps ?? {}) as Record<string, unknown>;
      const p = toPart(part);
      if (!p || typeof correct !== "number" || typeof gradable !== "number" || gradable <= 0) continue;
      const [lo, hi] = PART_RANGE[p];
      if (answered.filter((n) => n >= lo && n <= hi).length < gradable * MIN_ANSWERED) continue;
      lr.push({ part: p, correct, gradable, at: f.completedAt });
    }
  }
  for (const a of practices) {
    const p = toPart(a.part);
    if (!p || a.correct == null || !a.gradable || !a.completedAt) continue;
    if (answeredNumbers(a.answers).length < a.gradable * MIN_ANSWERED) continue;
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
