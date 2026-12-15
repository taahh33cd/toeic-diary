import type { Metadata } from "next";
import { prisma } from "@/lib/db/prisma";
import { getCurrentUser } from "@/lib/supabase/server";
import { FS } from "@/lib/ui/scale";
import { buildReadingDashboard, categoryKey, PASSAGE_TYPES, type PassageType } from "@/lib/reading/dashboard";
import { categoryLabel } from "@/lib/reading/labels";
import { ActivityCard, KindsCard, Kpis, NextCard, reveal, SpeedCard } from "@/components/reading/ReadingDashboard";
import { PassageBrowser, type BrowserGroup } from "@/components/reading/PassageBrowser";

export const metadata: Metadata = { title: "Reading Practice" };

export default async function ReadingPracticePage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const [{ tab }, user] = await Promise.all([searchParams, getCurrentUser()]);
  if (!user) return null; // layout lo chuyển hướng

  const [profile, passages, attempts] = await Promise.all([
    prisma.profile.findUnique({ where: { id: user.id }, select: { displayName: true } }).catch(() => null),
    prisma.readingPassage.findMany({
      orderBy: { orderIndex: "asc" },
      select: {
        id: true,
        type: true,
        category: true,
        orderIndex: true,
        questions: { orderBy: { orderIndex: "asc" }, select: { text: true, correct: true } },
      },
    }),
    prisma.readingAttempt
      .findMany({
        where: { userId: user.id },
        select: { passageId: true, score: true, answers: true, durationSeconds: true, completedAt: true },
      })
      .catch(() => []),
  ]);

  const d = buildReadingDashboard({ passages, attempts });
  const displayName = profile?.displayName ?? user.email?.split("@")[0] ?? "bạn";
  const initialTab: PassageType = PASSAGE_TYPES.includes(tab as PassageType) ? (tab as PassageType) : "single";

  // Nhóm bài cho phần chọn bài: bài đơn theo loại văn bản (A → F), đôi/ba một nhóm
  const groups = Object.fromEntries(PASSAGE_TYPES.map((t) => [t, [] as BrowserGroup[]])) as Record<PassageType, BrowserGroup[]>;
  for (const p of passages) {
    const list = groups[p.type as PassageType];
    if (!list) continue;
    const category = p.type === "single" ? p.category ?? "Khác" : null;
    let g = list.find((x) => x.category === category);
    if (!g) {
      g = { category, label: categoryLabel(category), pct: d.categories[categoryKey(p)]?.pct ?? null, items: [] };
      list.push(g);
    }
    const b = d.best[p.id];
    g.items.push({ id: p.id, orderIndex: p.orderIndex, questionCount: p.questions.length, best: b?.score ?? null, secPerQ: b?.secPerQ ?? null });
  }
  groups.single.sort((a, b) => (a.category ?? "").localeCompare(b.category ?? ""));

  const hero = reveal(0);
  return (
    <main style={{ maxWidth: 1280, margin: "0 auto", width: "100%", padding: "clamp(1.25rem, 3vw, 2rem) clamp(1rem, 3vw, 1.75rem) 3.5rem", boxSizing: "border-box" }}>
      <section
        className={hero.className}
        style={{ ...hero.style, display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: "1.25rem", flexWrap: "wrap", marginBottom: "1.75rem" }}
      >
        <div style={{ minWidth: 0, flex: "1 1 320px" }}>
          <p style={{ margin: 0, fontSize: "0.7rem", fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--accent-primary)" }}>
            Reading · TOEIC Part 7
          </p>
          <h1 style={{ margin: "0.25rem 0 0.35rem", fontFamily: "var(--font-reading-display)", fontSize: FS.xl, fontWeight: 700, color: "var(--text-primary)", lineHeight: 1.15 }}>
            Xin chào, {displayName}!
          </h1>
          <p style={{ margin: 0, fontSize: FS.sm, color: "var(--text-secondary)", maxWidth: 540, lineHeight: 1.55 }}>
            Part 7 là cuộc đua với đồng hồ: 54 câu trong khoảng 55 phút. Đọc đúng dạng, đọc đủ nhanh.
          </p>
        </div>
        <div style={{ flex: "1 1 460px", maxWidth: 620 }}>
          <Kpis d={d} />
        </div>
      </section>

      {/* ≥1024px: cột trái dính (gợi ý + phân tích), cột phải chọn bài. Nhỏ hơn: xếp chồng. */}
      <div className="flex flex-col gap-7 lg:grid lg:grid-cols-[minmax(330px,380px)_minmax(0,1fr)] lg:gap-8 lg:items-start">
        <aside aria-label="Phân tích bài đọc" className="flex flex-col gap-4 lg:sticky lg:top-[84px] lg:max-h-[calc(100vh-100px)] lg:overflow-y-auto lg:pr-1">
          <NextCard d={d} i={1} />
          <SpeedCard d={d} i={2} />
          <KindsCard d={d} i={3} />
          {d.doneCount > 0 && <ActivityCard d={d} i={4} />}
        </aside>
        <section className="min-w-0">
          <PassageBrowser initialTab={initialTab} groups={groups} />
        </section>
      </div>
    </main>
  );
}
