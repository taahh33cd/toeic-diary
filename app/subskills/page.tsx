import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/db/prisma";
import { getCurrentUser } from "@/lib/supabase/server";
import { PART2_SETS } from "@/lib/subskills";
import { TENSES } from "@/lib/subskills/reading";
import { CONTAINER_MAX, FILL_SCREEN, FS, PAD_X, PAD_Y } from "@/lib/ui/scale";

export const metadata: Metadata = { title: "Subskills — TOEIC" };

const SKILLS = [
  {
    key: "ipa",
    emoji: "🔤",
    label: "IPA / Pronunciation",
    href: "/subskills/ipa",
    description: "Bảng phiên âm tương tác + bài tập vowel, diphthong, consonant · 3 cấp độ",
    comingSoon: false,
  },
  {
    key: "listening",
    emoji: "🎧",
    label: "Listening",
    href: "/subskills/listening",
    description: "Part 2 theo loại câu hỏi · Part 3, 4: drill câu hỏi + nghe sâu đoạn hội thoại",
    comingSoon: false,
  },
  {
    key: "chunking",
    emoji: "✂️",
    label: "Chunking",
    href: "/subskills/chunking",
    description:
      "Cắt câu thành cụm nghĩa · nhánh Nói đo nhịp ngắt bản thu, nhánh Nghe bám cụm trong Part 3, 4",
    comingSoon: false,
  },
  {
    key: "reading",
    emoji: "📖",
    label: "Reading",
    href: "/subskills/reading",
    description: `Part 5: ${TENSES.filter((t) => t.levels.length > 0).length}/${TENSES.length} thì có bài, 6 levels mỗi thì · Từ nối · Part 7 đọc & dịch, đọc câu hỏi`,
    comingSoon: false,
  },
  {
    key: "translation",
    emoji: "🌐",
    label: "Dịch Anh–Việt",
    href: "/subskills/translation",
    description: "Chữa 11 phản xạ dịch hỏng · 6 levels mỗi nhóm · level cao có AI chấm",
    comingSoon: false,
  },
  {
    key: "verbs",
    emoji: "🔁",
    label: "Động từ bất quy tắc",
    href: "/subskills/verbs",
    description: "120 từ trọng tâm · học theo quy luật biến đổi · tự gõ V2/V3",
    comingSoon: false,
  },
  {
    key: "sentence-sprint",
    emoji: "⚡",
    label: "Đặt câu nhanh",
    href: "/subskills/sentence-sprint",
    description:
      "Có từ mà không bật ra câu · cho sẵn từ, dựng câu trong thời gian đếm ngược · nhánh Viết gõ, nhánh Nói ghi âm",
    comingSoon: false,
  },
  {
    key: "speaking",
    emoji: "🗣",
    label: "Speaking",
    href: "/subskills/speaking",
    description: "Part 1 phát âm–ngữ điệu · Part 2 miêu tả ảnh · Part 4 bảng biểu",
    comingSoon: false,
  },
  {
    key: "writing",
    emoji: "✍️",
    label: "Writing",
    href: "/subskills/writing",
    description: "Part 1 câu tả ảnh · Part 2 e-mail · Part 3 bài luận",
    comingSoon: false,
  },
];

export default async function SubskillsPage() {
  const user = await getCurrentUser();

  const [profile, easyAttempts, mediumAttempts, hardAttempts] = await Promise.all([
    user
      ? prisma.profile.findUnique({ where: { id: user.id }, select: { displayName: true } })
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
            Luyện từng kỹ năng TOEIC theo từng loại câu hỏi — chọn kỹ năng để bắt đầu.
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

      {/* Section divider */}
      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", color: "var(--text-muted)", marginBottom: "1.5rem" }}>
        <div style={{ flex: 1, height: 1, background: "var(--border)" }} />
        <span style={{ fontSize: FS.xs, letterSpacing: "0.15em", textTransform: "uppercase", whiteSpace: "nowrap" }}>
          Chọn kỹ năng luyện tập
        </span>
        <div style={{ flex: 1, height: 1, background: "var(--border)" }} />
      </div>

      {/* Skill cards */}
      <div
        className="stagger-children animate-slide-up"
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
          gap: "1rem",
        }}
      >
        {SKILLS.map((skill) => {
          if (skill.comingSoon) {
            return (
              <div
                key={skill.key}
                style={{
                  padding: "1.5rem",
                  borderRadius: "var(--radius-lg, 12px)",
                  border: "1px solid var(--border)",
                  background: "var(--bg-secondary)",
                  opacity: 0.55,
                  cursor: "not-allowed",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "0.75rem" }}>
                  <span style={{ fontSize: FS.lg }}>{skill.emoji}</span>
                  <span style={{ fontSize: FS.md, fontWeight: 700, color: "var(--text-primary)" }}>{skill.label}</span>
                </div>
                <span style={{
                  display: "inline-block",
                  fontSize: FS.xs,
                  fontWeight: 600,
                  letterSpacing: "0.08em",
                  textTransform: "uppercase",
                  color: "var(--text-muted)",
                  background: "var(--bg-elevated)",
                  border: "1px solid var(--border)",
                  borderRadius: 4,
                  padding: "2px 8px",
                }}>
                  Coming soon
                </span>
              </div>
            );
          }

          // Active skill — full card is a link
          const statLine = skill.key === "listening"
            ? `Easy: ${part2PassedSets}/${PART2_SETS.length} nhóm pass · ${part2DoneExercises}/${part2TotalExercises} bài (E+M+H)`
            : null;

          return (
            <Link
              key={skill.key}
              href={skill.href!}
              className="skill-card-link"
              style={{
                display: "flex",
                flexDirection: "column",
                padding: "1.5rem",
                borderRadius: "var(--radius-lg, 12px)",
                border: "1px solid var(--border)",
                background: "var(--bg-elevated)",
                boxShadow: "var(--shadow-sm)",
                textDecoration: "none",
                transition: "border-color 0.15s, box-shadow 0.15s",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.75rem" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "0.6rem" }}>
                  <span style={{ fontSize: FS.lg }}>{skill.emoji}</span>
                  <span style={{ fontSize: FS.md, fontWeight: 700, color: "var(--text-primary)" }}>{skill.label}</span>
                </div>
                <span style={{ fontSize: FS.sm, color: "var(--accent-primary)" }}>→</span>
              </div>
              <div style={{ fontSize: FS.xs, color: "var(--text-muted)", lineHeight: 1.5 }}>
                {skill.description}
              </div>
              {statLine && (
                <div style={{ marginTop: "0.5rem", fontSize: FS.xs, color: "var(--text-secondary)", paddingTop: "0.5rem", borderTop: "1px solid var(--border)" }}>
                  {statLine}
                </div>
              )}
            </Link>
          );
        })}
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
