import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db/prisma";
import { getCurrentUser } from "@/lib/supabase/server";
import { PART2_SETS } from "@/lib/subskills";
import { isUsageExempt } from "@/lib/access";
import { loadWeaknesses } from "@/lib/subskills/weakness-server";
import WeaknessPanel from "@/components/subskills/WeaknessPanel";
import { SYMPTOMS, subskillsBySymptom, partsLabel, bandLabel } from "@/lib/subskills/registry";
import { CONTAINER_MAX, FILL_SCREEN, FS, PAD_X, PAD_Y } from "@/lib/ui/scale";

export const metadata: Metadata = { title: "Subskills — TOEIC" };

/** Lối vào cũ theo kỹ năng — giữ cho ai quen đường. */
const SKILL_LINKS = [
  { label: "🔤 IPA", href: "/subskills/ipa" },
  { label: "🎧 Listening", href: "/subskills/listening" },
  { label: "✂️ Chunking", href: "/subskills/chunking" },
  { label: "📖 Reading", href: "/subskills/reading" },
  { label: "🌐 Dịch", href: "/subskills/translation" },
  { label: "🔁 Động từ BQT", href: "/subskills/verbs" },
  { label: "⚡ Đặt câu nhanh", href: "/subskills/sentence-sprint" },
  { label: "🗣 Speaking", href: "/subskills/speaking" },
  { label: "✍️ Writing", href: "/subskills/writing" },
];

const chip: React.CSSProperties = {
  fontSize: FS.xs, color: "var(--text-secondary)", background: "var(--bg-secondary)",
  border: "1px solid var(--border)", borderRadius: 999, padding: "1px 8px", whiteSpace: "nowrap",
};

export default async function SubskillsPage() {
  const user = await getCurrentUser();

  const [profile, easyAttempts, mediumAttempts, hardAttempts] = await Promise.all([
    user
      ? prisma.profile.findUnique({ where: { id: user.id }, select: { displayName: true, role: true, studentCode: true, enrolledCourses: true, premiumUntil: true } })
      : Promise.resolve(null),
    user
      ? prisma.subskillAttempt.findMany({ where: { userId: user.id, part: "part2" },        select: { questionWord: true, exerciseIndex: true, score: true, passed: true } }).catch(() => [])
      : Promise.resolve([]),
    user
      ? prisma.subskillAttempt.findMany({ where: { userId: user.id, part: "part2-medium" }, select: { questionWord: true, exerciseIndex: true, score: true, passed: true } }).catch(() => [])
      : Promise.resolve([]),
    user
      ? prisma.subskillAttempt.findMany({ where: { userId: user.id, part: "part2-hard" },   select: { questionWord: true, exerciseIndex: true, score: true, passed: true } }).catch(() => [])
      : Promise.resolve([]),
  ]);

  // Best score per difficulty tier, keyed by "questionWord:exerciseIndex"
  function buildBest(attempts: { questionWord: string; exerciseIndex: number; score: number; passed: boolean }[]) {
    const best: Record<string, { score: number; passed: boolean }> = {};
    for (const a of attempts) {
      const key = `${a.questionWord}:${a.exerciseIndex}`;
      if (!best[key] || a.score > best[key].score) best[key] = { score: a.score, passed: a.passed };
    }
    return best;
  }
  const easyBest   = buildBest(easyAttempts);
  const mediumBest = buildBest(mediumAttempts);
  const hardBest   = buildBest(hardAttempts);

  const exempt = isUsageExempt(profile);
  const weakness = user && exempt ? await loadWeaknesses(user.id).catch(() => null) : null;

  const displayName = profile?.displayName ?? user?.email?.split("@")[0] ?? "bạn";

  // Easy: a "set" is passed when all 4 Easy exercises are passed
  const part2PassedSets = PART2_SETS.filter((s) =>
    [0, 1, 2, 3].every((i) => easyBest[`${s.questionWord}:${i}`]?.passed)
  ).length;

  // Total done = unique exercises done across all 3 difficulties
  const allKeys = new Set([...Object.keys(easyBest), ...Object.keys(mediumBest), ...Object.keys(hardBest)]);
  const part2DoneExercises  = allKeys.size;
  const part2TotalExercises = PART2_SETS.length * 4 * 3; // 10 sets × 4 exercises × 3 difficulties

  return (
    <div
      className="page-enter"
      style={{
        ...FILL_SCREEN,
        background: "var(--bg-primary)",
        padding: `${PAD_Y} ${PAD_X}`,
        maxWidth: CONTAINER_MAX,
        margin: "0 auto",
        width: "100%",
        boxSizing: "border-box",
      }}
    >
      {/* Hero banner */}
      <section
        className="animate-slide-up"
        style={{
          background: "#1E5F8E",
          borderRadius: "var(--radius-xl, 16px)",
          padding: "clamp(1.5rem, 4vw, 2.5rem)",
          marginBottom: "2rem",
          display: "flex",
          flexDirection: "row",
          alignItems: "flex-end",
          justifyContent: "space-between",
          gap: "1.5rem",
          flexWrap: "wrap",
        }}
      >
        <div>
          <p style={{
            fontSize: FS.xs,
            color: "rgba(255,255,255,0.65)",
            marginBottom: "0.5rem",
            letterSpacing: "0.05em",
            textTransform: "uppercase",
            fontWeight: 600,
          }}>
            Subskills · TOEIC
          </p>
          <h1 style={{
            fontSize: "clamp(1.6rem, 4vw, 2.2rem)",
            fontWeight: 700,
            color: "#fff",
            letterSpacing: "-0.02em",
            lineHeight: 1.2,
            marginBottom: "0.4rem",
          }}>
            Xin chào, {displayName}! 👋
          </h1>
          <p style={{ fontSize: FS.sm, color: "rgba(255,255,255,0.75)", lineHeight: 1.6 }}>
            Chọn đúng vấn đề bạn đang gặp — mỗi nhóm là các bài chữa đúng chỗ đó.
          </p>
        </div>

        {/* Stat cards */}
        <div style={{ display: "flex", gap: "0.75rem", flexShrink: 0, flexWrap: "wrap" }}>
          {[
            { value: `${part2PassedSets}/${PART2_SETS.length}`, label: "L. Part 2 pass (Easy)" },
            { value: `${part2DoneExercises}/${part2TotalExercises}`, label: "Bài xong (E+M+H)" },
          ].map(({ value, label }) => (
            <div
              key={label}
              style={{
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                padding: "0.75rem 1.25rem",
                borderRadius: "var(--radius-lg, 12px)",
                border: "1px solid rgba(255,255,255,0.25)",
                background: "rgba(255,255,255,0.12)",
                minWidth: 90,
              }}
            >
              <span style={{ fontSize: FS.lg, fontWeight: 700, color: "#fff", lineHeight: 1 }}>{value}</span>
              <span style={{ fontSize: FS.xs, color: "rgba(255,255,255,0.7)", marginTop: "0.3rem", textAlign: "center" }}>{label}</span>
            </div>
          ))}
        </div>
      </section>

      <WeaknessPanel result={weakness} locked={!exempt} />

      {/* Theo triệu chứng */}
      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", color: "var(--text-muted)", marginBottom: "1.25rem" }}>
        <div style={{ flex: 1, height: 1, background: "var(--border)" }} />
        <span style={{ fontSize: FS.xs, letterSpacing: "0.15em", textTransform: "uppercase", whiteSpace: "nowrap" }}>
          Bạn đang gặp vấn đề gì?
        </span>
        <div style={{ flex: 1, height: 1, background: "var(--border)" }} />
      </div>

      <nav style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap", marginBottom: "1.5rem" }}>
        {SYMPTOMS.map((sym) => (
          <a key={sym.id} href={`#${sym.id}`} style={{ ...chip, textDecoration: "none", padding: "4px 10px" }}>
            {sym.emoji} {sym.label}
          </a>
        ))}
      </nav>

      <div style={{ display: "flex", flexDirection: "column", gap: "1.75rem" }}>
        {SYMPTOMS.map((sym) => (
          <section key={sym.id} id={sym.id} style={{ scrollMarginTop: "4.5rem" }}>
            <h2 style={{ fontSize: FS.md, fontWeight: 700, color: "var(--text-primary)", margin: "0 0 0.6rem", display: "flex", alignItems: "baseline", gap: "0.5rem", flexWrap: "wrap" }}>
              <span>{sym.emoji} {sym.label}</span>
              <span style={{ fontSize: FS.xs, fontWeight: 500, color: "var(--text-muted)" }}>{sym.hint}</span>
            </h2>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))", gap: "0.75rem" }}>
              {subskillsBySymptom(sym.id).map((sk) => (
                <Link
                  key={sk.id}
                  href={sk.href}
                  className="skill-card-link"
                  style={{
                    display: "flex", flexDirection: "column", gap: "0.4rem", padding: "1rem 1.1rem",
                    borderRadius: "var(--radius-lg, 12px)", border: "1px solid var(--border)",
                    background: "var(--bg-elevated)", boxShadow: "var(--shadow-sm)", textDecoration: "none",
                    transition: "border-color 0.15s, box-shadow 0.15s",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem" }}>
                    <span style={{ fontSize: FS.sm, fontWeight: 700, color: "var(--text-primary)" }}>{sk.emoji} {sk.title}</span>
                    <span style={{ fontSize: FS.sm, color: "var(--accent-primary)" }}>→</span>
                  </div>
                  <span style={{ fontSize: FS.xs, color: "var(--text-muted)", lineHeight: 1.5 }}>{sk.benefit}</span>
                  <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: "auto" }}>
                    <span style={chip}>{partsLabel(sk.parts)}</span>
                    <span style={chip}>{bandLabel(sk)}</span>
                  </div>
                  {sk.id === "part2" && (
                    <span style={{ fontSize: FS.xs, color: "var(--text-secondary)", paddingTop: "0.4rem", borderTop: "1px solid var(--border)" }}>
                      Easy: {part2PassedSets}/{PART2_SETS.length} nhóm pass · {part2DoneExercises}/{part2TotalExercises} bài (E+M+H)
                    </span>
                  )}
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>

      {/* Theo kỹ năng */}
      <div style={{ marginTop: "2.25rem", display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "center" }}>
        <span style={{ fontSize: FS.xs, color: "var(--text-muted)", marginRight: "0.25rem" }}>Hoặc xem theo kỹ năng:</span>
        {SKILL_LINKS.map((l) => (
          <Link key={l.href} href={l.href} style={{ ...chip, textDecoration: "none", padding: "4px 12px" }}>{l.label}</Link>
        ))}
      </div>

      {/* Footer */}
      <div style={{ width: "100%", marginTop: "auto", paddingTop: "3rem" }}>
        <div style={{ height: 1, background: "var(--border)" }} />
        <p style={{ marginTop: "0.75rem", textAlign: "center", fontSize: FS.xs, color: "var(--text-muted)", letterSpacing: "0.08em" }}>
          TOEIC DICTATION DIARY
        </p>
      </div>
    </div>
  );
}
