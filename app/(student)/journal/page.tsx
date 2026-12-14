import { getCurrentUser } from "@/lib/supabase/server";
import { prisma } from "@/lib/db/prisma";
import { xpToNextLevel } from "@/lib/xp";
import DashboardClient from "./_dashboard-client";
import type { OnlineLatest } from "@/components/journal/GoalHero";
import { redirect } from "next/navigation";
import { vnDateKey } from "@/lib/roadmap/vn-date";
import { loadSelfProfile, loadSelfToday } from "@/lib/journal/self/today";
import { SelfToday } from "@/components/journal/self/SelfToday";
import { Onboarding } from "@/components/journal/self/Onboarding";

export interface XpStats {
  totalXp: number;
  level: number;
  currentStreak: number;
  xpCurrent: number;
  xpNext: number;
  xpPct: number;
}

/** Tóm tắt bài Speaking/Writing đã lưu — hiện trên tile sổ tay. */
export interface SwWorkStats {
  pending: number;
  graded: number;
  latest: { id: string; title: string; status: string } | null;
}

/**
 * Nhật ký tự học — tài khoản chưa có mã học viên. Lần đầu (chưa có mục tiêu)
 * hiện màn chào 3 bước; `?welcome=2|3` giữ màn chào sau khi đã lưu mục tiêu.
 */
async function SelfStudyPage({ userId, fallbackName, welcome }: { userId: string; fallbackName: string; welcome?: string }) {
  const profile = await loadSelfProfile(userId, fallbackName);
  if (!profile) redirect("/auth/onboarding-incomplete");
  const todayKey = vnDateKey();
  const step = welcome === "2" || welcome === "3" ? (Number(welcome) as 2 | 3) : welcome === "1" ? 1 : null;
  if (!profile.goalSet || step !== null) {
    return <Onboarding step={profile.goalSet ? (step ?? 1) : 1} profile={profile} todayKey={todayKey} />;
  }
  const now = new Date();
  const data = await loadSelfToday(userId, now);
  return <SelfToday profile={profile} data={data} todayKey={todayKey} now={now} />;
}

export default async function JournalDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const me = await getCurrentUser();
  if (!me) redirect("/auth/login?next=/journal");
  const codeRow = await prisma.profile.findUnique({ where: { id: me.id }, select: { studentCode: true } });
  if (!codeRow?.studentCode) {
    const { welcome } = await searchParams;
    return (
      <SelfStudyPage
        userId={me.id}
        fallbackName={me.email?.split("@")[0] ?? "bạn"}
        welcome={typeof welcome === "string" ? welcome : undefined}
      />
    );
  }

  let xpStats: XpStats | null = null;
  let swWork: SwWorkStats | null = null;
  let onlineLatest: OnlineLatest | null = null;
  try {
    const user = await getCurrentUser();
    if (user) {
      const [submissions, latest, lastFull] = await Promise.all([
        prisma.skillSubmission.groupBy({
          by: ["status"],
          where: { userId: user.id },
          _count: { _all: true },
        }),
        prisma.skillSubmission.findFirst({
          where: { userId: user.id },
          orderBy: { updatedAt: "desc" },
          select: { id: true, title: true, status: true },
        }),
        // Điểm thi thử trọn đề gần nhất — dải mục tiêu so cùng điểm tự nhập.
        prisma.fullTestAttempt.findFirst({
          where: { userId: user.id, status: "done", total: { not: null } },
          orderBy: { completedAt: "desc" },
          select: { total: true, completedAt: true, updatedAt: true },
        }),
      ]);
      if (lastFull?.total != null) {
        const at = lastFull.completedAt ?? lastFull.updatedAt;
        // Ngày theo giờ VN để so với ngày HV nhập tay.
        onlineLatest = { total: lastFull.total, date: new Date(at.getTime() + 7 * 3_600_000).toISOString().slice(0, 10) };
      }
      const countOf = (s: string) => submissions.find((g) => g.status === s)?._count._all ?? 0;
      swWork = { pending: countOf("submitted"), graded: countOf("graded"), latest };

      const profile = await prisma.profile.findUnique({
        where: { id: user.id },
        select: { totalXp: true, level: true, currentStreak: true },
      });
      if (profile) {
        const { current, next, pct } = xpToNextLevel(profile.totalXp);
        xpStats = {
          totalXp: profile.totalXp,
          level: profile.level,
          currentStreak: profile.currentStreak,
          xpCurrent: current,
          xpNext: next,
          xpPct: pct,
        };
      }
    }
  } catch {
    // XP stats không ảnh hưởng đến page render
  }

  return <DashboardClient xpStats={xpStats} swWork={swWork} onlineLatest={onlineLatest} />;
}
