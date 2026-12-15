import { getCurrentUser } from "@/lib/supabase/server";
import { prisma } from "@/lib/db/prisma";
import DashboardClient from "./_dashboard-client";
import { redirect } from "next/navigation";
import { vnDateKey } from "@/lib/roadmap/vn-date";
import { loadSelfProfile, loadSelfToday, type SelfProfile, type SelfToday as SelfTodayData } from "@/lib/journal/self/today";
import { SelfToday } from "@/components/journal/self/SelfToday";
import { Onboarding } from "@/components/journal/self/Onboarding";

/** Tóm tắt bài Speaking/Writing đã lưu. */
export interface SwWorkStats {
  pending: number;
  graded: number;
}

/** Một lần thi thử trọn đề online (ngày theo giờ VN). */
export type OnlineFull = { score: number; l?: number; r?: number; date: string };

/** Dữ liệu học online của học viên có mã — cùng bộ nạp với nhật ký tự học. */
export type EnrolledSelf = { profile: SelfProfile; today: SelfTodayData; todayKey: string };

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

  let swWork: SwWorkStats | null = null;
  let onlineFulls: OnlineFull[] = [];
  let self: EnrolledSelf | null = null;
  try {
    const now = new Date();
    const [submissions, fulls, profile, today] = await Promise.all([
      prisma.skillSubmission.groupBy({ by: ["status"], where: { userId: me.id }, _count: { _all: true } }),
      // Điểm thi thử trọn đề online — gộp với điểm tự nhập để ra "điểm gần nhất".
      prisma.fullTestAttempt.findMany({
        where: { userId: me.id, status: "done", total: { not: null } },
        orderBy: { completedAt: "desc" },
        take: 10,
        select: { total: true, listening: true, reading: true, completedAt: true, updatedAt: true },
      }),
      loadSelfProfile(me.id, me.email?.split("@")[0] ?? "bạn"),
      loadSelfToday(me.id, now),
    ]);
    const countOf = (st: string) => submissions.find((g) => g.status === st)?._count._all ?? 0;
    swWork = { pending: countOf("submitted"), graded: countOf("graded") };
    // Ngày theo giờ VN để so với ngày HV nhập tay.
    onlineFulls = fulls.map((f) => ({
      score: f.total as number,
      l: f.listening ?? undefined,
      r: f.reading ?? undefined,
      date: vnDateKey(f.completedAt ?? f.updatedAt),
    }));
    if (profile) self = { profile, today, todayKey: vnDateKey(now) };
  } catch {
    // Phần dữ liệu học online lỗi thì trang vẫn hiện phần của giáo viên.
  }

  return <DashboardClient swWork={swWork} onlineFulls={onlineFulls} self={self} />;
}
