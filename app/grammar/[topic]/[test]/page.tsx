import { getCurrentUser } from "@/lib/supabase/server";
import { prisma } from "@/lib/db/prisma";
import { redirect, notFound } from "next/navigation";
import { TOPICS, getTestSlice } from "@/lib/grammar/topics";
import { grammarQuestions } from "@/lib/grammar/questions";
import { withRewrite } from "@/lib/grammar/explanation-rewrites";
import { TEST_DIFFICULTY } from "@/lib/grammar/test-difficulty";
import { buildGrammarDashboard } from "@/lib/grammar/dashboard";
import type { QuizHistory } from "@/lib/grammar/types";
import { QuizClient } from "@/components/grammar/QuizClient";
import type { Metadata } from "next";

interface Params { topic: string; test: string }

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { topic, test } = await params;
  const topicConfig = TOPICS.find((t) => t.slug === topic);
  if (!topicConfig) return { title: "Ngữ pháp" };
  return { title: `${topicConfig.name} — Test ${test}` };
}

export default async function GrammarTestPage({
  params,
}: {
  params: Promise<Params>;
}) {
  const { topic, test } = await params;

  const user = await getCurrentUser();
  if (!user) redirect(`/auth/login?next=/grammar/${topic}/${test}`);

  const topicConfig = TOPICS.find((t) => t.slug === topic);
  if (!topicConfig) notFound();

  const testNumber = parseInt(test, 10);
  if (isNaN(testNumber) || testNumber < 1) notFound();

  const testIndex = testNumber - 1; // 0-based
  const testQuestions = getTestSlice(
    grammarQuestions,
    topicConfig.id,
    testIndex,
    topicConfig.testSizes
  ).map(withRewrite);
  if (testQuestions.length === 0) notFound();

  // Lịch sử của thẻ này cho màn hình kết quả (so lần trước, % chủ điểm)
  const attempts = await prisma.grammarAttempt
    .findMany({
      where: { userId: user.id, topicSlug: topic },
      select: { questionId: true, topicSlug: true, isCorrect: true, userAnswer: true, createdAt: true, kind: true },
    })
    .catch(() => []);
  const dash = buildGrammarDashboard(attempts);
  const insight = dash.topics.find((t) => t.topic.slug === topic);
  const previous = dash.sessions.filter((s) => s.topic.slug === topic && s.testNumber === testNumber);
  const correctIds = new Set(attempts.filter((a) => a.isCorrect).map((a) => a.questionId));

  const history: QuizHistory = {
    testDifficulty: TEST_DIFFICULTY[topicConfig.id]?.[testIndex],
    totalTests: insight?.tests.length ?? 0,
    prevPct: previous.at(-1)?.pct ?? null,
    attemptsBefore: previous.length,
    topicCorrect: insight?.topicCorrect ?? 0,
    topicAnswered: insight?.topicAnswered ?? 0,
    everCorrectIds: testQuestions.filter((q) => correctIds.has(q.id)).map((q) => q.id),
  };

  return (
    <QuizClient
      questions={testQuestions}
      topicSlug={topic}
      topicName={topicConfig.name}
      testIndex={testIndex}
      testNumber={testNumber}
      history={history}
    />
  );
}
