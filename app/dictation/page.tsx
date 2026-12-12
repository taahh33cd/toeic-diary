import { getCurrentUser } from "@/lib/supabase/server";
import { prisma } from "@/lib/db/prisma";
import { redirect } from "next/navigation";
import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { isUsageExempt } from "@/lib/access";
import { UsageGate } from "@/components/shared/UsageGate";
import { FS } from "@/lib/ui/scale";
import { loadDictationDashboard, type DictationDashboard as Data } from "@/lib/dictation/dashboard-server";
import { ContinueCard, MistakeCard, ProgressCard } from "@/components/dictation/DictationDashboard";
import PartBrowser from "@/components/dictation/PartBrowser";

const h2 = { fontSize: FS.lg, fontWeight: 700, color: "var(--text-primary)", margin: "0 0 0.9rem" } as const;

export default async function DictationPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/auth/login");

  const profile = await prisma.profile
    .findUnique({
      where: { id: user.id },
      select: { displayName: true, role: true, studentCode: true, enrolledCourses: true, premiumUntil: true, freeUsageSeconds: true },
    })
    .catch(() => null);

  let data: Data | null = null;
  try {
    data = await loadDictationDashboard(user.id);
  } catch (err) {
    console.error("dictation dashboard failed:", err);
  }

  const displayName = profile?.displayName ?? user.email?.split("@")[0] ?? "bạn";
  const exempt = isUsageExempt(profile);

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-primary)]">
      <UsageGate initialSeconds={profile?.freeUsageSeconds ?? 0} isExempt={exempt} />
      <Header userEmail={user.email} userDisplayName={profile?.displayName} />

      <main className="flex-1 max-w-[1440px] mx-auto w-full px-4 md:px-8 py-6 md:py-10" style={{ display: "flex", flexDirection: "column", gap: "1.75rem" }}>
        <section>
          <p style={{ margin: "0 0 0.3rem", fontSize: FS.xs, fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--skill-listening)" }}>
            Nghe chép chính tả
          </p>
          <h1 style={{ margin: 0, fontSize: FS.xl, fontWeight: 700, color: "var(--text-primary)", lineHeight: 1.15 }}>
            Xin chào, {displayName}!
          </h1>
          <p style={{ margin: "0.4rem 0 0", fontSize: FS.sm, color: "var(--text-secondary)", maxWidth: 640 }}>
            Nghe từng câu, gõ lại từng chữ. Leo dần từ điền từ lên chép cả câu — tai sẽ quen tốc độ và âm nối của đề thật.
          </p>
        </section>

        {data ? (
          // ≥1024px: cột trái dính (tiếp tục + tiến độ + lỗi nghe), cột phải chọn bài. Nhỏ hơn: xếp chồng.
          <div className="flex flex-col gap-7 lg:grid lg:grid-cols-[minmax(320px,380px)_minmax(0,1fr)] lg:gap-8 lg:items-start">
            <aside
              aria-label="Tiến độ nghe chép"
              className="flex flex-col gap-4 lg:sticky lg:top-[84px] lg:max-h-[calc(100vh-100px)] lg:overflow-y-auto lg:pr-1"
            >
              <ContinueCard target={data.continueTo} />
              <ProgressCard parts={data.parts} />
              <MistakeCard data={data} locked={!exempt} />
            </aside>
            <section className="min-w-0">
              <h2 style={h2}>Chọn bài theo Part</h2>
              <PartBrowser parts={data.parts} />
            </section>
          </div>
        ) : (
          <section style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            {[1, 2, 3, 4].map((p) => (
              <Link key={p} href={`/practice/part-${p}`} style={{ padding: "0.6rem 1rem", borderRadius: 10, border: "1px solid var(--border)", color: "var(--text-primary)", textDecoration: "none", fontWeight: 600 }}>
                Part {p}
              </Link>
            ))}
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
}
