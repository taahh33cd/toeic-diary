import type { Metadata } from "next";
import { PageHeading } from "@/components/journal/paper/PageHeading";
import { getCurrentUser } from "@/lib/supabase/server";
import { prisma } from "@/lib/db/prisma";
import { isUsageExempt } from "@/lib/access";
import { AppearanceSettings } from "@/components/journal/settings/AppearanceSettings";
import { LanguageSettings } from "@/components/journal/settings/LanguageSettings";
import { PushTestButton } from "./_push-test";

export const metadata: Metadata = { title: "Cài đặt" };

export default async function SettingsPage() {
  const user = await getCurrentUser();
  const profile = user
    ? await prisma.profile.findUnique({
        where: { id: user.id },
        select: { studentCode: true, displayName: true, role: true, enrolledCourses: true, premiumUntil: true },
      })
    : null;
  // Từng có Gói Tự luyện nhưng đã hết hạn → nhắc gia hạn thay vì mời mua
  const expired = !!profile?.premiumUntil && !isUsageExempt(profile);
  const studentName = profile?.displayName ?? user?.email?.split("@")[0] ?? "bạn";

  return (
    <div className="space-y-8 max-w-xl">
      <PageHeading title="Cài đặt" note="Tuỳ chỉnh trải nghiệm học tập của bạn." />

      <LanguageSettings />

      <AppearanceSettings studentName={studentName} expired={expired} />

      <div className="space-y-2">
        <h2 className="text-base font-semibold" style={{ color: "var(--text-primary)" }}>
          Thông báo
        </h2>
        <p className="text-sm" style={{ color: "var(--text-secondary)" }}>
          Kiểm tra xem thông báo push có hoạt động trên thiết bị này không.
        </p>
        <PushTestButton studentCode={profile?.studentCode ?? undefined} />
      </div>
    </div>
  );
}
