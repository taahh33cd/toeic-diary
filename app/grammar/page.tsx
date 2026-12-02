import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/db/prisma";
import Link from "next/link";
import { TOPICS } from "@/lib/grammar/topics";
import { grammarQuestionIndex } from "@/lib/grammar/question-index.generated";
import { TEST_DIFFICULTY, DIFFICULTY_LABEL, type Difficulty } from "@/lib/grammar/test-difficulty";
import { buildGrammarDashboard } from "@/lib/grammar/dashboard";
import { GrammarDashboard, LevelChip, TrendMark } from "@/components/grammar/GrammarDashboard";
import { OpenTopicOnHash } from "@/components/grammar/OpenTopicOnHash";
import { ChevronRight, Flame, BookCheck, Sparkles } from "lucide-react";

export const metadata: Metadata = { title: "Ngữ pháp" };

const DIFFICULTY_COLOR: Record<Difficulty, string> = {
  easy: "var(--accent-green)",
  medium: "var(--accent-yellow)",
  hard: "var(--accent-red)",
};

/** Ngày theo giờ Việt Nam, dạng YYYY-MM-DD */
const vnDay = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });

/** Số câu đã làm mỗi ngày trong 28 ngày gần nhất, cũ → mới */
function last28Days(attempts: { createdAt: Date }[]) {
  const byDay: Record<string, number> = {};
  for (const a of attempts) {
    const day = vnDay(a.createdAt);
    byDay[day] = (byDay[day] || 0) + 1;
  }
  const now = Date.now();
  return Array.from({ length: 28 }, (_, i) => {
    const key = vnDay(new Date(now - (27 - i) * 86400000));
    return { key, count: byDay[key] ?? 0 };
  });
}

function calcStreak(dates: string[]): number {
  if (dates.length === 0) return 0;
  const today = new Date().toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  if (dates[0] !== today && dates[0] !== yesterday) return 0;
  let streak = 0;
  const cursor = new Date(dates[0] + "T00:00:00Z");
  for (const d of dates) {
    if (d === cursor.toISOString().slice(0, 10)) {
      streak++;
      cursor.setUTCDate(cursor.getUTCDate() - 1);
    } else break;
  }
  return streak;
}

export default async function GrammarPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null; // layout handles redirect

  const [profile, attempts] = await Promise.all([
    prisma.profile
      .findUnique({ where: { id: user.id }, select: { displayName: true } })
      .catch(() => null),
    prisma.grammarAttempt
      .findMany({
        where: { userId: user.id },
        select: { questionId: true, isCorrect: true, topicSlug: true, userAnswer: true, createdAt: true, kind: true },
      })
      .catch(() => []),
  ]);

  const correctSet = new Set(attempts.filter((a) => a.isCorrect).map((a) => a.questionId));

  // Streak
  const dateSet = new Set(attempts.map((a) => a.createdAt.toISOString().slice(0, 10)));
  const sortedDates = [...dateSet].sort().reverse();
  const streak = calcStreak(sortedDates);

  const dash = buildGrammarDashboard(attempts);
  const totalQs = grammarQuestionIndex.length;
  const totalCorrect = correctSet.size;

  // Completed tests = tests where every question has been seen
  const completedTests = dash.topics.reduce((sum, t) => sum + t.testsDone, 0);

  const activity = last28Days(attempts.filter((a) => a.userAnswer !== ""));

  const displayName =
    profile?.displayName ?? user.email?.split("@")[0] ?? "bạn";

  return (
    <div style={{ padding: "clamp(1rem, 4vw, 2rem) clamp(1rem, 4vw, 2rem) 3rem", maxWidth: 1200, margin: "0 auto" }}>

      {/* Hero banner — tropical retro green */}
      <section
        style={{
          background: "#4DA86A",
          borderRadius: "var(--radius-xl)",
          padding: "clamp(1.5rem, 4vw, 2.5rem) clamp(1.5rem, 4vw, 2.5rem)",
          marginBottom: "1.5rem",
          display: "flex",
          flexDirection: "column",
          gap: "1rem",
        }}
      >
        <div>
          <p style={{ fontSize: "0.72rem", color: "rgba(255,255,255,0.75)", marginBottom: "0.5rem", letterSpacing: "0.05em", textTransform: "uppercase", fontWeight: 600 }}>
            Ngữ pháp TOEIC
          </p>
          <h1 style={{ fontSize: "clamp(1.6rem, 4vw, 2.2rem)", fontWeight: 700, color: "#fff", letterSpacing: "-0.02em", lineHeight: 1.2, marginBottom: "0.4rem" }}>
            Xin chào, {displayName}! 👋
          </h1>
          <p style={{ fontSize: "0.9rem", color: "rgba(255,255,255,0.85)", lineHeight: 1.6 }}>
            Luyện ngữ pháp mỗi ngày — nền tảng vững chắc cho điểm TOEIC.
          </p>
        </div>

        <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: "0.75rem 1rem", borderRadius: "var(--radius-lg)", border: "1px solid rgba(255,255,255,0.3)", background: "rgba(255,255,255,0.12)", flex: "1 1 70px", minWidth: 0 }}>
            <Flame size={18} style={{ color: "#FFD66B", marginBottom: "0.2rem" }} />
            <span style={{ fontSize: "1.5rem", fontWeight: 700, color: "#fff", lineHeight: 1 }}>{streak}</span>
            <span style={{ fontSize: "0.65rem", color: "rgba(255,255,255,0.8)", marginTop: "0.2rem" }}>Ngày streak</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", padding: "0.75rem 1rem", borderRadius: "var(--radius-lg)", border: "1px solid rgba(255,255,255,0.3)", background: "rgba(255,255,255,0.12)", flex: "1 1 70px", minWidth: 0 }}>
            <BookCheck size={18} style={{ color: "#FFD66B", marginBottom: "0.2rem" }} />
            <span style={{ fontSize: "1.5rem", fontWeight: 700, color: "#fff", lineHeight: 1 }}>{completedTests}</span>
            <span style={{ fontSize: "0.65rem", color: "rgba(255,255,255,0.8)", marginTop: "0.2rem" }}>Bài hoàn thành</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", padding: "0.75rem 1rem", borderRadius: "var(--radius-lg)", border: "1px solid rgba(255,255,255,0.3)", background: "rgba(255,255,255,0.12)", flex: "1 1 70px", minWidth: 0 }}>
            <span style={{ fontSize: "1.5rem", fontWeight: 700, color: "#fff", lineHeight: 1 }}>{totalQs.toLocaleString()}</span>
            <span style={{ fontSize: "0.65rem", color: "rgba(255,255,255,0.8)", marginTop: "0.4rem" }}>Câu hỏi</span>
          </div>
        </div>
      </section>

      <OpenTopicOnHash />

      {attempts.length > 0 ? (
        <GrammarDashboard dash={dash} activity={activity} />
      ) : (
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "0.75rem",
            padding: "1rem 1.1rem",
            marginBottom: "2rem",
            background: "var(--bg-elevated)",
            border: "1px solid var(--border)",
            borderRadius: "var(--radius-md)",
            boxShadow: "var(--shadow-sm)",
          }}
        >
          <Sparkles size={20} style={{ color: "#4DA86A", flexShrink: 0 }} />
          <p style={{ fontSize: "0.85rem", color: "var(--text-secondary)" }}>
            Làm đề đầu tiên để xem bạn mạnh, yếu chủ điểm nào và nên ôn gì tiếp.
          </p>
        </div>
      )}

      {/* Page heading */}
      <div style={{ marginBottom: "1rem", display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: "1rem", flexWrap: "wrap" }}>
        <h2 style={{ fontSize: "1.1rem", fontWeight: 700, color: "var(--text-primary)", letterSpacing: "-0.01em" }}>
          Danh sách đề
        </h2>
        <span style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>
          {TOPICS.length} chủ điểm
          {totalCorrect > 0 && (
            <>
              {" · "}đã làm đúng {totalCorrect.toLocaleString()}/{totalQs.toLocaleString()} câu
            </>
          )}
        </span>
      </div>

      {/* Topic list */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fill, minmax(min(480px, 100%), 1fr))",
          gap: "0.75rem",
          alignItems: "start",
        }}
      >
        {dash.topics.map(({ topic, tests: cells, testsDone, accuracy, level, trend, trendDelta }) => {
          const tQs = cells.reduce((n, c) => n + c.size, 0);
          const tests = cells.map((c) => ({
            ...c,
            difficulty: (TEST_DIFFICULTY[topic.id]?.[c.testNumber - 1] ?? "medium") as Difficulty,
          }));
          const hasProgress = level !== "none" || testsDone > 0;
          const donePct = cells.length > 0 ? Math.round((testsDone / cells.length) * 100) : 0;

          return (
            <details
              key={topic.slug}
              id={topic.slug}
              style={{
                background: "var(--bg-elevated)",
                border: "1px solid var(--border)",
                borderTop: "2px solid #4DA86A",
                borderRadius: "var(--radius-md)",
                boxShadow: "var(--shadow-sm)",
                overflow: "hidden",
              }}
            >
              <summary
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "0.75rem",
                  padding: "0.85rem 1rem",
                  cursor: "pointer",
                  listStyle: "none",
                  userSelect: "none",
                }}
              >
                {/* Color dot */}
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: "50%",
                    background: topic.color,
                    flexShrink: 0,
                  }}
                />

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "0.6rem",
                      flexWrap: "wrap",
                    }}
                  >
                    <span
                      style={{
                        fontSize: "0.88rem",
                        fontWeight: 600,
                        color: "var(--text-primary)",
                      }}
                    >
                      {topic.name}
                    </span>
                    <span
                      style={{
                        fontSize: "0.65rem",
                        fontWeight: 600,
                        color: "var(--text-muted)",
                        background: "var(--bg-secondary)",
                        padding: "2px 7px",
                        borderRadius: 999,
                      }}
                    >
                      {tests.length} đề · {tQs} câu
                    </span>
                    {level !== "none" && <LevelChip level={level} pct={accuracy} />}
                    <TrendMark trend={trend} delta={trendDelta} />
                  </div>

                  {hasProgress && (
                    <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginTop: 6 }}>
                      <div
                        style={{
                          flex: "0 1 200px",
                          height: 3,
                          background: "var(--bg-secondary)",
                          borderRadius: 999,
                          overflow: "hidden",
                        }}
                      >
                        <div
                          style={{
                            height: "100%",
                            width: `${donePct}%`,
                            background: "#4DA86A",
                            borderRadius: 999,
                            transition: "width 0.6s ease",
                          }}
                        />
                      </div>
                      <span style={{ fontSize: "0.65rem", color: "var(--text-muted)", whiteSpace: "nowrap" }}>
                        đã làm {testsDone}/{tests.length} đề
                      </span>
                    </div>
                  )}
                </div>

                <ChevronRight
                  size={15}
                  style={{
                    color: "var(--text-muted)",
                    flexShrink: 0,
                    transition: "transform 0.2s ease",
                  }}
                  className="group-open:rotate-90"
                />
              </summary>

              {/* Test grid */}
              <div
                style={{
                  padding: "0.65rem 1rem 0.85rem",
                  borderTop: "1px solid var(--border)",
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(120px, 1fr))",
                  gap: "0.5rem",
                }}
              >
                {tests.map((t) => {
                  const tPct =
                    t.size > 0 ? Math.round((t.correctCount / t.size) * 100) : 0;
                  const status =
                    t.done && tPct >= 80
                      ? "hi"
                      : t.done
                      ? "lo"
                      : "untouched";

                  return (
                    <Link
                      key={t.testNumber}
                      href={`/grammar/${topic.slug}/${t.testNumber}`}
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "0.3rem",
                        padding: "0.5rem 0.7rem",
                        borderRadius: "var(--radius-sm)",
                        border: `1px solid ${
                          status === "hi"
                            ? "rgba(52,211,153,0.3)"
                            : status === "lo"
                            ? "rgba(251,191,36,0.3)"
                            : "var(--border)"
                        }`,
                        background:
                          status === "hi"
                            ? "rgba(52,211,153,0.07)"
                            : status === "lo"
                            ? "rgba(251,191,36,0.07)"
                            : "var(--bg-secondary)",
                        textDecoration: "none",
                        transition: "border-color 0.12s, box-shadow 0.12s",
                      }}
                    >
                      <span
                        style={{
                          fontSize: "0.78rem",
                          fontWeight: 500,
                          color: "var(--text-primary)",
                          whiteSpace: "nowrap",
                        }}
                      >
                        Test {t.testNumber}
                        <span
                          style={{ fontSize: "0.65rem", color: "var(--text-muted)", marginLeft: 4 }}
                        >
                          ({t.size})
                        </span>
                      </span>

                      <span
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: "0.4rem",
                        }}
                      >
                        {/* Độ khó trung bình của cả đề — xem lib/grammar/test-difficulty.ts */}
                        <span
                          style={{
                            fontSize: "0.62rem",
                            fontWeight: 700,
                            padding: "1px 7px",
                            borderRadius: 99,
                            whiteSpace: "nowrap",
                            color: DIFFICULTY_COLOR[t.difficulty],
                            background: `color-mix(in srgb, ${DIFFICULTY_COLOR[t.difficulty]} 13%, transparent)`,
                          }}
                        >
                          {DIFFICULTY_LABEL[t.difficulty]}
                        </span>
                        {t.done ? (
                          <span
                            style={{
                              fontSize: "0.72rem",
                              fontWeight: 700,
                              color:
                                tPct >= 80
                                  ? "var(--accent-green)"
                                  : "var(--accent-yellow)",
                            }}
                          >
                            {tPct}%
                          </span>
                        ) : (
                          <ChevronRight
                            size={12}
                            style={{ color: "var(--text-muted)", opacity: 0.5, flexShrink: 0 }}
                          />
                        )}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </details>
          );
        })}
      </div>
    </div>
  );
}
