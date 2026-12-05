import { prisma } from "@/lib/db/prisma";
import { addDays, vnDateKey } from "@/lib/roadmap/vn-date";
import { PASS, stepOf, stepsOf, type LevelStep } from "./levels";
import { MIN_ATTEMPTS, MIN_TOTAL, summarizeMistakes, type MistakeSummary } from "./mistakes";

const DAY = 86_400_000;
const PART2_PRACTICE = "part2-practice";
/** Lỗi nghe: chỉ tính 60 ngày gần nhất, lần nộp đầu của mỗi bài × level (làm lại thì đã thuộc đáp án). */
const MISTAKE_WINDOW_DAYS = 60;

export type StepCount = { step: LevelStep; done: number; total: number };

export type TestSetCell = { id: string; name: string; href: string; steps: StepCount[] };
export type SeriesBlock = { id: string; name: string; sets: TestSetCell[] };
export type PartBlock = { part: number; steps: StepCount[]; series: SeriesBlock[] };

export type ContinueTarget = { href: string; title: string; sub: string; part: number; step: LevelStep; resume: boolean };

export type DictationDashboard = {
  week: { minutes: number; lessonsDone: number; streak: number; days: { key: string; active: boolean }[] };
  continueTo: ContinueTarget | null;
  parts: PartBlock[];
  /** null = chưa đủ dữ liệu lần đầu (xem MIN_*). */
  mistakes: (MistakeSummary & { firstTry: number }) | null;
  /** Đã làm bao nhiêu chỗ/từ ở lần đầu kể từ khi bắt đầu ghi — để báo "còn thiếu bao nhiêu". */
  mistakeProgress: { attempts: number; total: number };
};

type LessonRow = {
  id: string;
  title: string;
  orderIndex: number;
  part: {
    partNumber: number;
    testSet: { id: string; name: string; slug: string; orderIndex: number; series: { id: string; name: string; slug: string; orderIndex: number } };
  };
};

const lessonSelect = {
  id: true,
  title: true,
  orderIndex: true,
  part: {
    select: {
      partNumber: true,
      testSet: {
        select: {
          id: true, name: true, slug: true, orderIndex: true,
          series: { select: { id: true, name: true, slug: true, orderIndex: true } },
        },
      },
    },
  },
} as const;

export async function loadDictationDashboard(userId: string, now = new Date()): Promise<DictationDashboard> {
  const today = vnDateKey(now);
  const since14 = new Date(now.getTime() - 14 * DAY);
  const since7 = new Date(now.getTime() - 7 * DAY);
  const sinceMistakes = new Date(now.getTime() - MISTAKE_WINDOW_DAYS * DAY);

  const [timed, p2practice, progress, attempts, profile] = await Promise.all([
    // Giống trang Part: chỉ bài đã có mốc thời gian câu.
    prisma.lesson.findMany({
      where: {
        part: { partNumber: { lte: 4 }, testSet: { series: { slug: { not: PART2_PRACTICE } } } },
        sentences: { some: { startTime: { gt: 0 } } },
      },
      select: lessonSelect,
    }),
    prisma.lesson.findMany({
      where: { part: { testSet: { series: { slug: PART2_PRACTICE } } } },
      select: lessonSelect,
    }),
    prisma.userProgress.findMany({
      where: { userId },
      select: { lessonId: true, level: true, bestScore: true, status: true, timeSpentSeconds: true, completedAt: true, updatedAt: true },
    }),
    prisma.dictationAttempt.findMany({
      where: { userId, createdAt: { gte: sinceMistakes } },
      select: { attemptNo: true, total: true, mistakes: true, timeSpentSeconds: true, createdAt: true },
    }),
    prisma.profile.findUnique({ where: { id: userId }, select: { currentStreak: true } }),
  ]);

  const lessons: LessonRow[] = [...timed, ...p2practice];
  const lessonById = new Map(lessons.map((l) => [l.id, l]));
  const passed = new Set(progress.filter((p) => p.bestScore >= PASS).map((p) => `${p.lessonId}:${p.level}`));

  // ── Tuần này ──────────────────────────────────────────────────────────────
  const activeDays = new Set<string>();
  for (const p of progress) if (p.updatedAt >= since14) activeDays.add(vnDateKey(p.updatedAt));
  for (const a of attempts) if (a.createdAt >= since14) activeDays.add(vnDateKey(a.createdAt));
  const days = Array.from({ length: 14 }, (_, i) => {
    const key = addDays(today, i - 13);
    return { key, active: activeDays.has(key) };
  });
  // user_progress chỉ giữ thời gian lần nộp cuối; nhật ký lần nộp đầy đủ hơn — lấy số lớn hơn.
  const secFromProgress = progress.filter((p) => p.updatedAt >= since7).reduce((s, p) => s + (p.timeSpentSeconds ?? 0), 0);
  const secFromLog = attempts.filter((a) => a.createdAt >= since7).reduce((s, a) => s + (a.timeSpentSeconds ?? 0), 0);
  const lessonsDone = progress.filter((p) => p.bestScore >= PASS && p.completedAt && p.completedAt >= since7).length;

  // ── Tiến độ Part × level + lưới bộ đề ────────────────────────────────────
  const parts: PartBlock[] = [1, 2, 3, 4].map((part) => {
    const steps = stepsOf(part);
    const inPart = lessons.filter((l) => l.part.partNumber === part);
    const count = (ls: LessonRow[]): StepCount[] =>
      steps.map((step) => ({ step, total: ls.length, done: ls.filter((l) => passed.has(`${l.id}:${step.level}`)).length }));

    const bySeries = new Map<string, { s: LessonRow["part"]["testSet"]["series"]; sets: Map<string, LessonRow[]> }>();
    for (const l of inPart) {
      const ts = l.part.testSet;
      const sr = bySeries.get(ts.series.id) ?? { s: ts.series, sets: new Map() };
      sr.sets.set(ts.id, [...(sr.sets.get(ts.id) ?? []), l]);
      bySeries.set(ts.series.id, sr);
    }
    const series: SeriesBlock[] = [...bySeries.values()]
      .sort((a, b) => a.s.orderIndex - b.s.orderIndex)
      .map(({ s, sets }) => ({
        id: s.id,
        name: s.name,
        sets: [...sets.values()]
          .sort((a, b) => a[0].part.testSet.orderIndex - b[0].part.testSet.orderIndex)
          .map((ls) => {
            const ts = ls[0].part.testSet;
            return {
              id: ts.id,
              name: shortSetName(ts.name, s.name),
              href: s.slug === PART2_PRACTICE ? `/test/${ts.slug}` : `/practice/part-${part}?set=${ts.slug}`,
              steps: count(ls),
            };
          }),
      }));
    return { part, steps: count(inPart), series };
  });

  // ── Tiếp tục ──────────────────────────────────────────────────────────────
  const continueTo = pickContinue(progress, lessonById, lessons, passed);

  // ── Lỗi nghe ──────────────────────────────────────────────────────────────
  const first = attempts.filter((a) => a.attemptNo === 1);
  const summary = summarizeMistakes(first);
  const enough = summary.attempts >= MIN_ATTEMPTS && summary.total >= MIN_TOTAL;

  return {
    week: { minutes: Math.round(Math.max(secFromProgress, secFromLog) / 60), lessonsDone, streak: profile?.currentStreak ?? 0, days },
    continueTo,
    parts,
    mistakes: enough ? { ...summary, firstTry: summary.total ? 1 - summary.wrong / summary.total : 0 } : null,
    mistakeProgress: { attempts: summary.attempts, total: summary.total },
  };
}

/** "EST 2026 Test 1" trong bộ "EST 2026" → "Test 1". */
function shortSetName(name: string, seriesName: string): string {
  return name.startsWith(seriesName) ? name.slice(seriesName.length).replace(/^[\s·:–-]+/, "") || name : name;
}

function pickContinue(
  progress: { lessonId: string; level: number; bestScore: number; updatedAt: Date }[],
  lessonById: Map<string, LessonRow>,
  lessons: LessonRow[],
  passed: Set<string>,
): ContinueTarget | null {
  const last = [...progress].filter((p) => lessonById.has(p.lessonId)).sort((a, b) => +b.updatedAt - +a.updatedAt)[0];
  if (!last) return null;
  const lesson = lessonById.get(last.lessonId)!;
  const part = lesson.part.partNumber;
  // Tóm tắt AI (L4) là bước tuỳ chọn — "tiếp tục" chỉ dẫn tới hết chép cả câu.
  const topLevel = part <= 2 ? 2 : 3;

  let target: { lesson: LessonRow; level: number; resume: boolean } | null = null;
  if (last.bestScore < PASS) target = { lesson, level: last.level, resume: true };
  else {
    const nextLevel = [last.level + 1, last.level + 2].find((lv) => lv <= topLevel && !passed.has(`${lesson.id}:${lv}`));
    if (nextLevel) target = { lesson, level: nextLevel, resume: false };
    else {
      const next = lessons
        .filter((l) => l.part.testSet.id === lesson.part.testSet.id && l.part.partNumber === part && l.orderIndex > lesson.orderIndex)
        .sort((a, b) => a.orderIndex - b.orderIndex)
        .find((l) => !passed.has(`${l.id}:1`));
      if (next) target = { lesson: next, level: 1, resume: false };
    }
  }
  if (!target) return null;
  const step = stepOf(part, target.level)!;
  const ts = target.lesson.part.testSet;
  return {
    href: `/practice/part-${part}/${target.lesson.id}?level=${target.level}`,
    title: `${ts.name} · Part ${part}`,
    sub: target.lesson.title,
    part,
    step,
    resume: target.resume,
  };
}
