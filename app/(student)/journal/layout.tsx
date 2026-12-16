import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ViewTransition } from "react";
import { getCurrentUser } from "@/lib/supabase/server";
import { prisma } from "@/lib/db/prisma";
import { JournalAreaBrand } from "@/components/journal/JournalAreaBrand";
import { AreaNav } from "@/components/shared/AreaNav";
import { JOURNAL_AREA_COLORS } from "@/components/journal/area-colors";
import { UserAvatarMenu } from "@/components/layout/UserAvatarMenu";
import { ChapterTabs } from "@/components/journal/paper/ChapterTabs";
import { JournalMobileNav } from "@/components/journal/MobileNav";
import { JournalNotificationBell } from "@/components/journal/JournalNotificationBell";
import { MobileBottomNav } from "@/components/journal/MobileBottomNav";
import { NotificationWatcher } from "@/components/shared/NotificationWatcher";
import { InstallBanner } from "@/components/shared/InstallBanner";
import { PushPromptBanner } from "@/components/shared/PushPromptBanner";
import { LocaleProvider } from "@/hooks/useLocale";
import { JournalThemeWrapper } from "@/components/journal/ThemeProvider";
import { isUsageExempt } from "@/lib/access";
import { effectivePrefs } from "@/lib/journal/prefs";
import { getLocaleState } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: {
    default: "Nhật ký học tập",
    template: "%s | TOEIC Diary",
  },
  description: "Theo dõi tiến trình TOEIC — điểm số, từ vựng, nhiệm vụ hàng ngày",
};

export default async function JournalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/auth/login?next=/journal");

  // Tài khoản email/Google mới chưa có hồ sơ cho tới bài làm đầu tiên — tạo
  // luôn ở đây để lần đầu đăng nhập vào thẳng nhật ký tự học.
  const meta = (user.user_metadata ?? {}) as { display_name?: string; full_name?: string; name?: string };
  const profile = await prisma.profile.upsert({
    where: { id: user.id },
    create: {
      id: user.id,
      displayName: meta.display_name ?? meta.full_name ?? meta.name ?? user.email?.split("@")[0] ?? null,
    },
    update: {},
    select: {
      studentCode: true, displayName: true, journalTheme: true, journalPrefs: true,
      role: true, enrolledCourses: true, premiumUntil: true, uiLocale: true,
    },
  });
  // Chưa có mã học viên (Gói Tự luyện, tài khoản dùng thử): nhật ký tự học —
  // cùng cuốn sổ nhưng bộ chương riêng, không có phần cần giáo viên.
  const studentCode = profile.studentCode ?? "";
  const enrolled = studentCode !== "";
  // Tuỳ chỉnh giao diện: chỉ Khoá 0 trở lên; không có quyền thì hiện mặc định
  // (dữ liệu đã lưu vẫn giữ, gia hạn là hiện lại).
  const canCustomize = isUsageExempt(profile);
  const prefs = effectivePrefs(profile.journalPrefs, profile.journalTheme, canCustomize);
  const lang = await getLocaleState("journal", profile.uiLocale);

  return (
    <LocaleProvider locale={lang.locale} pref={lang.pref} switchable={lang.switchable}>
    <JournalThemeWrapper
      className="theme-journal journal-paper min-h-screen flex flex-col"
      initialPrefs={prefs}
      canCustomize={canCustomize}
    >
      {/* ── Skip to main content ── */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[100] focus:px-4 focus:py-2 focus:rounded-lg focus:text-sm focus:font-medium focus:bg-[var(--accent-primary)] focus:text-white focus:outline-none"
      >
        Chuyển đến nội dung chính
      </a>

      {/* ── Bìa sổ: dính trên đầu, luôn hiện ── */}
      <header
        className="journal-cover sticky top-0 z-40 border-b"
        style={{
          background: "var(--journal-header-bg, #3D2B1F)",
          borderColor: "var(--journal-header-border, #2A1F15)",
          boxShadow: "var(--shadow-sm)",
          viewTransitionName: "journal-header",
          ["--text-primary" as string]: "#FFFFFF",
          ["--text-secondary" as string]: "rgba(255,255,255,0.72)",
          ["--bg-secondary" as string]: "rgba(255,255,255,0.08)",
          ["--accent-primary" as string]: "var(--accent-on-dark)",
          ["--orange-faint" as string]: "color-mix(in srgb, var(--accent-on-dark) 18%, transparent)",
        }}
      >
        {/* Ba vùng chia bằng flex, không canh giữa bằng absolute:
            tên học viên dài bao nhiêu cũng không bị nav đè lên. */}
        <div className="max-w-[1400px] mx-auto px-4 md:px-6 h-14 flex items-center gap-3">
          {/* whitespace-nowrap: tên học viên dài thì cắt gọn, không xuống dòng
              làm thanh bìa cao gấp đôi trên điện thoại */}
          <div className="flex-1 min-w-0 overflow-hidden whitespace-nowrap">
            <div style={{ color: "var(--text-primary)" }}>
              <JournalAreaBrand name={profile?.displayName ?? user.email?.split("@")[0]} />
            </div>
          </div>

          {/* Chuyển khu (≥1024px; dưới đó là nút ☰) */}
          <AreaNav colors={JOURNAL_AREA_COLORS} role={profile.role} />

          {/* Chuông thông báo + tài khoản (mọi cỡ) + menu cho màn hẹp */}
          <div className="flex items-center justify-end gap-1.5 shrink-0">
            {profile.studentCode && (
              <JournalNotificationBell studentCode={profile.studentCode} />
            )}
            {/* Menu nổi nền giấy: trả lại màu chữ giấy mà bìa đã ghi đè */}
            <span style={{
              display: "contents",
              ["--text-primary" as string]: "var(--sheet-text-primary)",
              ["--text-secondary" as string]: "var(--sheet-text-secondary)",
              ["--bg-secondary" as string]: "var(--sheet-bg-secondary)",
            }}>
              <UserAvatarMenu userEmail={user.email ?? ""} userDisplayName={profile.displayName} />
            </span>
            <div className="lg:hidden">
              <JournalMobileNav role={profile.role} />
            </div>
          </div>
        </div>
      </header>

      {/* ── Tab chỉ mục 5 chương (desktop) + dải trang con (mọi cỡ) ── */}
      {enrolled ? (
        <>
          <ChapterTabs studentCode={profile.studentCode} />

          {/* ── Push notification prompt ── */}
          <PushPromptBanner
            studentCode={studentCode}
            description="Bật thông báo để nhận lịch học, nhận xét và bài tập mới từ thầy"
          />
        </>
      ) : (
        <>
          <ChapterTabs set="self" />
          <PushPromptBanner description="Bật thông báo để biết khi có bộ từ vựng mới" />
        </>
      )}

      {/* ── Page content ── */}
      <main id="main-content" className="journal-canvas flex-1 max-w-[1400px] mx-auto w-full px-4 md:px-6 py-4 md:py-6">
        <ViewTransition enter="journal-page" exit="journal-page">
          {children}
        </ViewTransition>
      </main>

      {/* ── Realtime notification watcher ── */}
      {enrolled && <NotificationWatcher studentCode={studentCode} />}

      {/* ── PWA install banner ── */}
      <InstallBanner />

      {/* ── Mobile bottom nav ── */}
      <MobileBottomNav studentCode={profile.studentCode} set={enrolled ? "enrolled" : "self"} />
      {/* Spacer for mobile nav */}
      <div className="md:hidden h-16" aria-hidden="true" />
    </JournalThemeWrapper>
    </LocaleProvider>
  );
}
