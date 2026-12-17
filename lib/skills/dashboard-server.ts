/**
 * Nạp dữ liệu cho dashboard khu Luyện đề rồi gọi buildSkillsDashboard.
 * Chỉ dùng ở server (đọc catalog JSON + Prisma). Mỗi truy vấn nuốt lỗi riêng:
 * hỏng một nguồn thì thẻ đó trống, trang vẫn hiện.
 */
import { prisma } from "@/lib/db/prisma";
import { listPracticeTests, practiceTestTitle } from "@/lib/listening-practice";
import { parsePracticeAttemptSlug } from "@/lib/listening-practice/adapt";
import { PART_SETS } from "@/lib/listening-practice/part-sets";
import { EXAM_SETS, getCatalogEntry, getExamSet, listTests } from "@/lib/full-tests";
import { fullTestNumber, shortTestTitle } from "@/lib/journal/attempts";
import { Q12_TESTS } from "@/lib/skills/speaking-q1-2";
import { SPEAKING_Q34_TESTS } from "@/lib/skills/speaking-q3-4";
import { Q57_TESTS } from "@/lib/skills/speaking-q5-7";
import { SPEAKING_Q810_TESTS } from "@/lib/skills/speaking-q8-10";
import { Q11_TESTS } from "@/lib/skills/speaking-q11";
import { Q15_LEVELS, Q15_PART_KEY, Q15_TEST_SIZE, exercisesByLevel } from "@/lib/skills/writing-q1-5";
import { Q67_TESTS } from "@/lib/skills/writing-q6-7";
import { Q8_PROMPTS } from "@/lib/skills/writing-q8";
import {
  buildSkillsDashboard,
  type FullRun,
  type PartRun,
  type SkillsCatalog,
  type SkillsDashboard,
  type SwSub,
} from "./dashboard";

const countAnswers = (a: unknown) => (a && typeof a === "object" && !Array.isArray(a) ? Object.keys(a).length : 0);
const status = (s: string) => (s === "in_progress" ? "in_progress" : "done") as PartRun["status"];
const runMode = (config: unknown): PartRun["mode"] => ((config as { mode?: string } | null)?.mode === "real" ? "real" : "practice");
const shortExam = (title: string) => title.replace(/^PRACTICE TEST\s+/i, "");

/** Danh mục đề: số đề mỗi part Listening, bộ Full Test đang mở, số bộ đề Speaking/Writing. */
export function skillsCatalog(): SkillsCatalog {
  const href = (part: number, n: number) => `/skills/listening/part${part}/${n}`;
  const ca = listPracticeTests();
  const sets = (p: 1 | 2 | 3 | 4) => PART_SETS[p].map((s) => ({ slug: s.slug, href: href(p, s.testNumber), questions: s.questions }));
  const caTests = (p: 1 | 2) => ca.map((t) => ({ slug: `ca-test-${t.testNumber}-part${p}`, href: href(p, t.testNumber), questions: p === 1 ? t.part1 : t.part2 }));
  return {
    listening: { 1: [...sets(1), ...caTests(1)], 2: [...sets(2), ...caTests(2)], 3: sets(3), 4: sets(4) },
    fullSets: EXAM_SETS.filter((e) => e.available).map((e) => ({ slug: e.slug, title: shortExam(e.title), tests: listTests(e.slug).length })),
    sw: {
      speaking: {
        "q1-2": Q12_TESTS.length,
        "q3-4": SPEAKING_Q34_TESTS.length,
        "q5-7": Q57_TESTS.length,
        "q8-10": SPEAKING_Q810_TESTS.length,
        q11: Q11_TESTS.length,
      },
      writing: {
        // Bộ 5 câu theo từng mức, như WritingSentenceClient chia đề
        "q1-5": Q15_LEVELS.reduce((a, l) => a + Math.ceil(exercisesByLevel(l.value).length / Q15_TEST_SIZE), 0),
        "q6-7": Q67_TESTS.length,
        q8: Q8_PROMPTS.length,
      },
    },
  };
}

export async function loadSkillsDashboard(userId: string): Promise<SkillsDashboard> {
  const [partRows, fullRows, subRows, q15Rows] = await Promise.all([
    prisma.partPracticeAttempt
      .findMany({
        where: { userId },
        orderBy: { updatedAt: "desc" },
        take: 300,
        select: { skill: true, part: true, testSlug: true, status: true, config: true, answers: true, correct: true, gradable: true, completedAt: true, updatedAt: true },
      })
      .catch((e) => (console.error("[skills/dashboard] part", e), [])),
    prisma.fullTestAttempt
      .findMany({
        where: { userId },
        orderBy: { updatedAt: "desc" },
        take: 100,
        select: {
          examSlug: true, testSlug: true, status: true, config: true, answers: true, correct: true, gradable: true,
          total: true, listening: true, reading: true, partScores: true, completedAt: true, updatedAt: true,
        },
      })
      .catch((e) => (console.error("[skills/dashboard] full", e), [])),
    prisma.skillSubmission
      .findMany({
        where: { userId },
        orderBy: { updatedAt: "desc" },
        take: 200,
        select: { skill: true, unit: true, testKey: true, title: true, status: true, band: true, updatedAt: true },
      })
      .catch((e) => (console.error("[skills/dashboard] submissions", e), [])),
    prisma.subskillAttempt
      .findMany({ where: { userId, part: Q15_PART_KEY }, select: { questionWord: true, score: true } })
      .catch((e) => (console.error("[skills/dashboard] q1-5", e), [])),
  ]);

  const parts: PartRun[] = partRows.map((a) => {
    const parsed = parsePracticeAttemptSlug(a.testSlug);
    const skill = a.skill === "reading" ? "reading" : "listening";
    return {
      skill,
      part: a.part,
      testSlug: a.testSlug,
      title: (parsed && practiceTestTitle(parsed.testNumber, parsed.part)) ?? a.testSlug,
      href: parsed ? `/skills/${skill}/part${a.part}/${parsed.testNumber}` : `/skills/${skill}`,
      status: status(a.status),
      mode: runMode(a.config),
      correct: a.correct,
      gradable: a.gradable,
      answered: countAnswers(a.answers),
      at: a.completedAt ?? a.updatedAt,
    };
  });

  const fulls: FullRun[] = fullRows.map((a) => {
    const n = fullTestNumber(a.testSlug);
    const exam = getExamSet(a.examSlug);
    const entry = n ? getCatalogEntry(a.examSlug, n) : undefined;
    const cfgParts = (a.config as { parts?: unknown } | null)?.parts;
    const ps = Array.isArray(a.partScores) ? (a.partScores as FullRun["partScores"]) : null;
    return {
      examSlug: a.examSlug,
      testNumber: n,
      title: shortTestTitle(entry?.title ?? a.testSlug, exam?.title),
      href: n ? `/skills/full-tests/${a.examSlug}/${n}` : "/skills/full-tests",
      status: status(a.status),
      mode: runMode(a.config),
      correct: a.correct,
      gradable: a.gradable,
      total: a.total,
      listening: a.listening,
      reading: a.reading,
      partScores: ps,
      parts: Array.isArray(cfgParts) ? cfgParts.filter((p): p is number => typeof p === "number") : [],
      answered: countAnswers(a.answers),
      at: a.completedAt ?? a.updatedAt,
    };
  });

  const subs: SwSub[] = subRows
    .filter((s) => s.skill === "speaking" || s.skill === "writing")
    .map((s) => ({
      skill: s.skill as SwSub["skill"],
      unit: s.unit,
      testKey: s.testKey,
      title: s.title,
      status: s.status === "graded" || s.status === "submitted" ? s.status : "draft",
      band: s.band,
      at: s.updatedAt,
    }));

  const q15Best: Record<string, number> = {};
  for (const a of q15Rows) q15Best[a.questionWord] = Math.max(q15Best[a.questionWord] ?? 0, a.score);

  return buildSkillsDashboard({ parts, fulls, subs, q15Best, catalog: skillsCatalog(), now: new Date() });
}
