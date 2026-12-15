import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/supabase/server";
import { prisma } from "@/lib/db/prisma";
import { PageHeading } from "@/components/journal/paper/PageHeading";
import { Sheet } from "@/components/journal/paper/Sheet";
import { GoalForm } from "@/components/journal/self/GoalForm";
import { hasActiveSubscription, FREE_LIMIT_SECONDS } from "@/lib/access";
import { vnDateKey } from "@/lib/roadmap/vn-date";

export const metadata = { title: "Gói & mục tiêu" };

/** Số ngày còn lại tới một mốc (làm tròn lên). */
function daysUntil(d: Date): number {
  return Math.ceil((d.getTime() - Date.now()) / 86_400_000);
}

/** Tài khoản tự học: tình trạng Gói Tự luyện + sửa mục tiêu của nhật ký. */
export default async function AccountPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/auth/login?next=/journal/account");
  const p = await prisma.profile.findUnique({
    where: { id: user.id },
    select: {
      role: true, studentCode: true, enrolledCourses: true, premiumUntil: true, freeUsageSeconds: true,
      toeicTarget: true, goalExamMonth: true, goalMinutesPerDay: true, goalStartScore: true,
    },
  });
  if (!p) redirect("/auth/onboarding-incomplete");
  // Học viên có mã: mục tiêu nằm trên Firebase, gói do khoá học quản lý.
  if (p.studentCode) redirect("/journal/settings");

  const todayKey = vnDateKey();
  const lifetime = p.enrolledCourses.includes(0);
  const active = hasActiveSubscription(p);
  const until = p.premiumUntil ? new Date(p.premiumUntil) : null;
  const daysLeft = until ? daysUntil(until) : 0;
  const freeLeft = Math.max(0, Math.ceil((FREE_LIMIT_SECONDS - p.freeUsageSeconds) / 60));

  return (
    <div className="space-y-5 max-w-[1000px]">
      <PageHeading title="Gói & mục tiêu" />

      <Sheet className="p-5 md:p-6">
        <h2 className="hand text-xl m-0 mb-2">Gói của tôi</h2>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="text-sm" style={{ color: "var(--text-secondary)" }}>
            {lifetime ? (
              <><strong style={{ color: "var(--text-primary)" }}>Gói Tự luyện trọn đời</strong> · mở toàn bộ bài luyện và nhật ký</>
            ) : active && until ? (
              <><strong style={{ color: "var(--text-primary)" }}>Gói Tự luyện còn {daysLeft} ngày</strong> · đến {until.toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}</>
            ) : (
              <><strong style={{ color: "var(--text-primary)" }}>Dùng thử</strong> · còn {freeLeft}/120 phút luyện bài. Nhật ký vẫn ghi đủ; phần phân tích sâu mở khi có gói.</>
            )}
          </div>
          {!lifetime && (
            <Link href="/course/khoa-0" className="paper-btn paper-btn--primary" style={{ borderRadius: 10, minHeight: 40 }}>
              {active ? "Gia hạn" : "Mở Gói Tự luyện"}
            </Link>
          )}
        </div>
        {active && !lifetime && (
          <p className="text-xs mt-3 mb-0" style={{ color: "var(--text-muted)" }}>Gia hạn sớm được cộng nối tiếp, không mất ngày còn lại. Không tự động trừ tiền.</p>
        )}
      </Sheet>

      <Sheet className="p-5 md:p-6">
        <h2 className="hand text-xl m-0 mb-4">Mục tiêu</h2>
        <GoalForm
          todayKey={todayKey}
          initial={{ target: p.toeicTarget ?? undefined, examMonth: p.goalExamMonth ?? undefined, minutesPerDay: p.goalMinutesPerDay ?? undefined, startScore: p.goalStartScore }}
        />
      </Sheet>
    </div>
  );
}
