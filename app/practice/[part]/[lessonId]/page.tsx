import { getCurrentUser } from "@/lib/supabase/server";
import { prisma } from "@/lib/db/prisma";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { PracticeClient } from "@/components/practice/PracticeClient";
import { joinLabel } from "@/lib/vocab/save-source";
import { isUsageExempt } from "@/lib/access";
import { findDictationLesson, lessonKeyVocab, toPracticeLessonData } from "@/lib/dictation/lesson-data";
import { UsageGate } from "@/components/shared/UsageGate";

const PART_INFO: Record<string, { label: string; partNumber: number }> = {
  "part-1": { label: "Part 1", partNumber: 1 },
  "part-2": { label: "Part 2", partNumber: 2 },
  "part-3": { label: "Part 3", partNumber: 3 },
  "part-4": { label: "Part 4", partNumber: 4 },
};

export default async function PartLessonPage({
  params,
  searchParams,
}: {
  params: Promise<{ part: string; lessonId: string }>;
  searchParams: Promise<{ level?: string }>;
}) {
  const { part, lessonId } = await params;
  const { level: levelParam } = await searchParams;
  const info = PART_INFO[part];
  if (!info) notFound();

  const user = await getCurrentUser();
  if (!user) redirect(`/auth/login?next=/practice/${part}/${lessonId}`);

  const [lesson, profile] = await Promise.all([
    findDictationLesson(lessonId),
    prisma.profile
      .findUnique({ where: { id: user.id }, select: { displayName: true, role: true, studentCode: true, enrolledCourses: true, premiumUntil: true, freeUsageSeconds: true } })
      .catch(() => null),
  ]);

  if (!lesson) notFound();
  if (lesson.part.partNumber !== info.partNumber) notFound();

  const [progressRows, nextLesson] = await Promise.all([
    prisma.userProgress.findMany({
      where: { userId: user.id, lessonId },
      select: { level: true, status: true, score: true, bestScore: true, attempts: true },
    }),
    prisma.lesson.findFirst({
      where: { partId: lesson.partId, orderIndex: { gt: lesson.orderIndex } },
      orderBy: { orderIndex: "asc" },
      select: { id: true },
    }),
  ]);
  const nextLessonUrl = nextLesson ? `/practice/${part}/${nextLesson.id}` : null;
  const progressByLevel = Object.fromEntries(progressRows.map((p) => [p.level, p])) as Record<
    number,
    { status: string; score: number; bestScore: number; attempts: number }
  >;

  const lessonData = toPracticeLessonData(lesson, info.partNumber);

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", background: "#f8f9ff" }}>
      <UsageGate initialSeconds={profile?.freeUsageSeconds ?? 0} isExempt={isUsageExempt(profile)} />
      <Header userEmail={user.email} userDisplayName={profile?.displayName} />

      <main style={{ flex: 1, maxWidth: 1120, margin: "0 auto", width: "100%", padding: "32px 24px" }}>
        {/* Breadcrumb */}
        <nav style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 14, color: "#3e4850", marginBottom: 24 }}>
          <Link href="/practice" style={{ color: "#3e4850", textDecoration: "none" }}
            className="hover:text-[var(--practice-accent)] transition-colors">
            Luyện tập
          </Link>
          <span style={{ color: "#bec8d2" }}>›</span>
          <Link href={`/practice/${part}`} style={{ color: "#3e4850", textDecoration: "none" }}
            className="hover:text-[var(--practice-accent)] transition-colors">
            {info.label}
          </Link>
          <span style={{ color: "#bec8d2" }}>›</span>
          <span style={{ color: "#006591", fontWeight: 600 }}>{lesson.title}</span>
        </nav>

        {/* Title block */}
        <div style={{ marginBottom: 40 }}>
          <h1 style={{ fontSize: 30, fontWeight: 600, lineHeight: "38px", letterSpacing: "-0.01em", color: "#0b1c30", marginBottom: 4 }}>
            {lesson.title}
          </h1>
          <p style={{ fontSize: 14, color: "#3e4850" }}>
            {lesson.part.testSet.name} · {info.label}
            {lesson.questionStart && lesson.questionEnd
              ? ` · Q${lesson.questionStart}–${lesson.questionEnd}`
              : ""}
          </p>
        </div>

        <PracticeClient
          lesson={lessonData}
          userId={user.id}
          progressByLevel={progressByLevel}
          nextLessonUrl={nextLessonUrl}
          initialLevel={Number(levelParam) || 1}
          vocabLabel={joinLabel("Dictation", lesson.part.testSet.name, `Part ${lesson.part.partNumber}`, lesson.title)}
          keyVocab={lessonKeyVocab(lesson)}
        />
      </main>

      <Footer />
    </div>
  );
}
