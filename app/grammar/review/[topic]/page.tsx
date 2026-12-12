import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/supabase/server";
import { prisma } from "@/lib/db/prisma";
import { redirect, notFound } from "next/navigation";
import { getTopicBySlug } from "@/lib/grammar/topics";
import { grammarQuestions } from "@/lib/grammar/questions";
import { withRewrite } from "@/lib/grammar/explanation-rewrites";
import { buildGrammarDashboard } from "@/lib/grammar/dashboard";
import { QuizClient } from "@/components/grammar/QuizClient";

/** Mỗi lượt ôn tối đa bấy nhiêu câu, câu sai gần đây nhất trước. */
const REVIEW_BATCH = 20;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ topic: string }>;
}): Promise<Metadata> {
  const { topic } = await params;
  const t = getTopicBySlug(topic);
  return { title: t ? `Ôn câu sai — ${t.name}` : "Ôn câu sai" };
}

export default async function GrammarReviewQuizPage({
  params,
}: {
  params: Promise<{ topic: string }>;
}) {
  const { topic } = await params;
  const topicConfig = getTopicBySlug(topic);
  if (!topicConfig) notFound();

  const user = await getCurrentUser();
  if (!user) redirect(`/auth/login?next=/grammar/review/${topic}`);

  // Câu chưa từng đúng của thẻ này. Lấy hết lượt của user (không lọc theo thẻ)
  // để khớp đúng cách trang Câu sai và dashboard xếp câu vào thẻ.
  const attempts = await prisma.grammarAttempt
    .findMany({
      where: { userId: user.id },
      select: { questionId: true, topicSlug: true, isCorrect: true, userAnswer: true, createdAt: true, kind: true },
    })
    .catch(() => []);

  const ids = buildGrammarDashboard(attempts).openWrongByTopic[topic] ?? [];
  if (ids.length === 0) redirect("/grammar/review");

  const qMap = new Map(grammarQuestions.map((q) => [q.id, q]));
  const questions = ids
    .map((id) => qMap.get(id))
    .filter((q) => q !== undefined)
    .slice(0, REVIEW_BATCH)
    .map(withRewrite);
  if (questions.length === 0) redirect("/grammar/review");

  return (
    <QuizClient
      questions={questions}
      topicSlug={topic}
      topicName={topicConfig.name}
      testIndex={-1}
      testNumber={0}
      mode="review"
      history={{ bankOpen: ids.length }}
    />
  );
}
