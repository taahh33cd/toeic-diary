import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { prisma } from "@/lib/db/prisma";
import { getCurrentUser } from "@/lib/supabase/server";
import { isSetLevel, LEVELS, pickSet, SET_SECONDS_PER_QUESTION, validateSet } from "@/lib/reading/sets";
import { SetClient } from "./SetClient";

export async function generateMetadata({ params }: { params: Promise<{ level: string }> }): Promise<Metadata> {
  const { level } = await params;
  return { title: isSetLevel(level) ? `${LEVELS[level].label} — Luyện theo set` : "Luyện theo set" };
}

/**
 * Không có `ids` (hoặc `ids` bị sửa tay thành set không hợp lệ) ⇒ chọn set mới
 * và chuyển hướng, để tải lại trang vẫn giữ đúng set đang làm.
 */
export default async function ReadingSetPage({
  params,
  searchParams,
}: {
  params: Promise<{ level: string }>;
  searchParams: Promise<{ ids?: string }>;
}) {
  const [{ level }, { ids: idsParam }, user] = await Promise.all([params, searchParams, getCurrentUser()]);
  if (!isSetLevel(level)) notFound();
  if (!user) return null; // layout lo chuyển hướng đăng nhập

  const pool = await prisma.readingPassage.findMany({
    select: { id: true, type: true, _count: { select: { questions: true } } },
  });
  const poolItems = pool.map((p) => ({ id: p.id, type: p.type, questionCount: p._count.questions }));
  const ids = (idsParam ?? "").split(",").filter(Boolean);

  if (!validateSet(level, ids, poolItems)) {
    const done = await prisma.readingAttempt
      .findMany({ where: { userId: user.id }, select: { passageId: true }, distinct: ["passageId"] })
      .catch(() => []);
    const picked = pickSet(level, poolItems, new Set(done.map((d) => d.passageId)));
    redirect(`/reading-practice/set/${level}?ids=${picked.join(",")}`);
  }

  const rows = await prisma.readingPassage.findMany({
    where: { id: { in: ids } },
    include: { questions: { orderBy: { orderIndex: "asc" } } },
  });
  const byId = new Map(rows.map((r) => [r.id, r]));
  const passages = ids.map((id) => {
    const p = byId.get(id)!;
    return {
      id: p.id,
      type: p.type,
      category: p.category,
      orderIndex: p.orderIndex,
      texts: p.texts as string[],
      questions: p.questions.map((q) => ({
        id: q.id,
        text: q.text,
        options: { A: q.optionA, B: q.optionB, C: q.optionC, D: q.optionD },
        correct: q.correct,
        explanation: q.explanation,
      })),
    };
  });
  const totalQuestions = passages.reduce((s, p) => s + p.questions.length, 0);

  return (
    <SetClient
      level={level}
      label={LEVELS[level].label}
      passages={passages}
      timeLimit={totalQuestions * SET_SECONDS_PER_QUESTION}
    />
  );
}
