"use client";

import { useState, useCallback, useMemo, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { getStaticExercises, RichExplanation } from "./exercises";
import { PostReadingModal } from "./PostReadingModal";
import { PreReadingVocabQuiz } from "./PreReadingVocabQuiz";
import { ReviewNowBar, SaveAllButton, VocabSaveProvider } from "@/components/vocab/save/VocabSave";
import { joinLabel } from "@/lib/vocab/save-source";
import type { SaveItemInput } from "@/lib/vocab/save-client";
import {
  fontBtnStyle,
  formatClock,
  navBtnStyle,
  passageTitle,
  PassageTexts,
  QuestionCard,
  questionVocab,
  SECONDS_PER_QUESTION,
  TYPE_LABEL,
  type PracticePassage as Passage,
} from "@/components/reading/practice/shared";

type Props = { passage: Passage; nextHref: string | null; backHref: string };

export function PracticeClient(props: Props) {
  const { passage } = props;
  const title = passageTitle(passage.texts);
  const label = joinLabel(
    "Reading",
    TYPE_LABEL[passage.type] ?? null,
    `Bài ${passage.orderIndex}`,
    title ? `“${title}”` : null,
  );
  return (
    <VocabSaveProvider source="reading" label={label}>
      <PracticeClientInner {...props} vocabLabel={label} />
    </VocabSaveProvider>
  );
}

function PracticeClientInner({
  passage,
  nextHref,
  backHref,
  vocabLabel,
}: Props & { vocabLabel: string }) {
  const router = useRouter();
  const [answers, setAnswers]             = useState<Record<number, string>>({});
  const [submitted, setSubmitted]         = useState(false);
  const [activeQ, setActiveQ]             = useState(0);
  const [saving, setSaving]               = useState(false);
  const [fontSize, setFontSize]           = useState(15);
  const [showVocab, setShowVocab]               = useState(true);
  const [vocabRun, setVocabRun]                 = useState(0);
  const [showPostReading, setShowPostReading]   = useState(false);
  const [postReadingPassed, setPostReadingPassed] = useState(false);
  const [showNextHint, setShowNextHint]         = useState(false);
  const [timerMode, setTimerMode]               = useState<TimerMode>("up");
  const [paused, setPaused]                     = useState(false);
  const [elapsed, setElapsed]                   = useState(0); // giây
  // Điện thoại dọc: bài đọc và câu hỏi là hai tab (CSS chỉ áp khi dọc ≤768px;
  // màn ngang/desktop vẫn chia đôi như màn thi). Nhớ vị trí cuộn từng tab.
  const [mobileTab, setMobileTab]               = useState<"passage" | "questions">("passage");
  const passagePaneRef = useRef<HTMLDivElement>(null);
  const questionsPaneRef = useRef<HTMLDivElement>(null);
  const paneScroll = useRef({ passage: 0, questions: 0 });
  const switchTab = useCallback((tab: "passage" | "questions", then?: () => void) => {
    setMobileTab((cur) => {
      if (cur !== tab) {
        const from = cur === "passage" ? passagePaneRef.current : questionsPaneRef.current;
        if (from) paneScroll.current[cur] = from.scrollTop;
      }
      return tab;
    });
    requestAnimationFrame(() => {
      const to = tab === "passage" ? passagePaneRef.current : questionsPaneRef.current;
      if (to && !then) to.scrollTop = paneScroll.current[tab];
      then?.();
    });
  }, []);
  const elapsedMsRef = useRef(0); // ms đã tích luỹ trước đoạn đang chạy

  const total = passage.questions.length;
  const timeLimit = total * SECONDS_PER_QUESTION;

  useEffect(() => {
    try {
      const saved = localStorage.getItem(TIMER_MODE_KEY);
      if (saved === "up" || saved === "down") setTimerMode(saved);
    } catch { /* storage bị chặn */ }
  }, []);

  const changeTimerMode = (mode: TimerMode) => {
    setTimerMode(mode);
    try { localStorage.setItem(TIMER_MODE_KEY, mode); } catch { /* storage bị chặn */ }
  };

  // Parse rich explanations from JSON (graceful fallback for old string format)
  const richExplanations = useMemo<RichExplanation[]>(() => {
    return passage.questions.flatMap(q => {
      try {
        const p = JSON.parse(q.explanation);
        if (p && typeof p === "object" && "dan_chung" in p) return [p as RichExplanation];
      } catch { /* old string format */ }
      return [];
    });
  }, [passage.questions]);

  // Từ vựng của TỪNG câu (theo đúng thứ tự câu) — để lưu vào sổ ghi rõ "Câu N"
  const vocabByQ = useMemo<SaveItemInput[][]>(
    () => passage.questions.map((q, qi) => questionVocab(q, vocabLabel, qi)),
    [passage.questions, vocabLabel],
  );
  const allVocab = useMemo(() => {
    const seen = new Set<string>();
    return vocabByQ.flat().filter((v) => {
      const k = v.word.toLowerCase();
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }, [vocabByQ]);

  // Post-reading exercises: prefer curated static JSON, fallback to auto-generated
  const exercises = useMemo(() => {
    return getStaticExercises(
      passage.type,
      passage.orderIndex,
      passage.questions.map(q => ({
        text: q.text,
        options: q.options,
        correct: q.correct,
      })),
      richExplanations,
      passage.id
    );
  }, [passage.type, passage.orderIndex, richExplanations, passage.questions, passage.id]);

  const hasExercises = Object.values(exercises).some(arr => arr.length > 0);
  // Pre-reading vocab is optional: user can skip it or reopen it from the header
  const hasVocab     = exercises.vocab.length > 0;
  const vocabOpen    = hasVocab && showVocab;

  // Chỉ tính giờ đọc + trả lời: không tính quiz từ vựng, lúc tạm dừng, hay sau khi nộp
  const timerRunning = !vocabOpen && !submitted && !paused;
  useEffect(() => {
    if (!timerRunning) return;
    const start = Date.now();
    const id = setInterval(() => {
      setElapsed(Math.floor((elapsedMsRef.current + Date.now() - start) / 1000));
    }, 250);
    return () => {
      clearInterval(id);
      elapsedMsRef.current += Date.now() - start;
      setElapsed(Math.floor(elapsedMsRef.current / 1000));
    };
  }, [timerRunning]);

  const openVocab = useCallback(() => {
    setVocabRun(r => r + 1);
    setShowVocab(true);
  }, []);

  const handleSelect = useCallback(
    (qIdx: number, option: string) => {
      if (submitted) return;
      setAnswers((prev) => ({ ...prev, [qIdx]: option }));
      setActiveQ(qIdx);
    },
    [submitted]
  );

  const handleSubmit = useCallback(async () => {
    if (submitted) return;
    setSubmitted(true);
    setPaused(false);
    setMobileTab("questions");

    const correctCount = passage.questions.filter(
      (q, i) => answers[i] === q.correct
    ).length;
    const score = Math.round((correctCount / total) * 100);

    setSaving(true);
    try {
      const answerMap: Record<string, string> = {};
      passage.questions.forEach((q, i) => {
        if (answers[i]) answerMap[String(i)] = answers[i];
      });
      await fetch("/api/reading/attempt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passageId: passage.id, answers: answerMap, score, durationSeconds: elapsed }),
      });
    } catch (_) {
      // non-fatal
    } finally {
      setSaving(false);
    }
  }, [submitted, answers, passage, total, elapsed]);

  const correctCount = passage.questions.filter(
    (q, i) => answers[i] === q.correct
  ).length;
  const score = submitted ? Math.round((correctCount / total) * 100) : null;

  const typeLabel: Record<string, string> = {
    single: "Đoạn đơn",
    double: "Đoạn đôi",
    triple: "Đoạn ba",
  };

  // Category header text for left pane
  const categoryHeader = passage.category
    ? `${passage.category} (Questions 1–${total})`
    : null;

  return (
    <div
      style={{
        height: "100dvh",
        display: "flex",
        flexDirection: "column",
        fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif",
        background: "#F4F6F9",
        color: "#1a1a2e",
      }}
    >
      {/* Pre-reading vocab quiz (optional) */}
      {hasVocab && showVocab && (
        <PreReadingVocabQuiz
          key={vocabRun}
          items={exercises.vocab}
          passageTitle={passage.category ?? `Bài ${passage.orderIndex}`}
          onComplete={() => setShowVocab(false)}
          onSkip={() => setShowVocab(false)}
        />
      )}

      {/* Post-reading modal */}
      {showPostReading && (
        <PostReadingModal
          exercises={exercises}
          passageId={passage.id}
          onClose={() => setShowPostReading(false)}
          onComplete={() => setPostReadingPassed(true)}
        />
      )}

      {/* Điện thoại dọc: hai tab thay cho chia đôi (mỗi bên chỉ ~155px) */}
      <style>{`
        @media (max-width: 768px) and (orientation: portrait) {
          .rp-tabs { display: flex !important; }
          .rp-split[data-tab="passage"] .rp-questions { display: none; }
          .rp-split[data-tab="questions"] .rp-passage { display: none; }
          .rp-split .rp-passage { border-right: none !important; padding: 16px !important; }
          .rp-split .rp-questions { padding: 16px !important; }
          .rp-split .rp-passage table { display: block; max-width: 100%; overflow-x: auto; }
        }
      `}</style>
      {/* Header */}
      <header
        style={{
          background: "#0D3361",
          color: "#ffffff",
          padding: "12px 20px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 8,
          boxShadow: "0 2px 8px rgba(0,0,0,0.25)",
          zIndex: 10,
          flexShrink: 0,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <button
            onClick={() => router.push(backHref)}
            style={{
              background: "rgba(255,255,255,0.12)",
              border: "1px solid rgba(255,255,255,0.25)",
              color: "#ffffff",
              padding: "5px 12px",
              borderRadius: 4,
              cursor: "pointer",
              fontSize: "0.85rem",
            }}
          >
            ← Quay lại
          </button>
          <span style={{ fontWeight: 700, fontSize: "0.95rem", letterSpacing: "0.01em" }}>
            {passage.category
              ? passage.category.toUpperCase()
              : `${typeLabel[passage.type] ?? "Reading"} · Bài ${passage.orderIndex}`}
          </span>
        </div>

        {/* Font size controls + reopen vocab */}
        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
          {hasVocab && !showVocab && (
            <button
              onClick={openVocab}
              title="Xem lại từ vựng của bài"
              style={{ ...fontBtnStyle, marginRight: 8 }}
            >
              📖 Từ vựng
            </button>
          )}
          <button
            onClick={() => setFontSize((s) => Math.max(11, s - 1))}
            title="Giảm cỡ chữ"
            style={fontBtnStyle}
          >
            A−
          </button>
          <span style={{ color: "rgba(255,255,255,0.7)", fontSize: "0.75rem", minWidth: 28, textAlign: "center" }}>
            {fontSize}
          </span>
          <button
            onClick={() => setFontSize((s) => Math.min(22, s + 1))}
            title="Tăng cỡ chữ"
            style={fontBtnStyle}
          >
            A+
          </button>
        </div>

        <ReadingTimer
          mode={timerMode}
          onModeChange={changeTimerMode}
          elapsed={elapsed}
          limit={timeLimit}
          paused={paused}
          onTogglePause={() => setPaused(p => !p)}
          started={!vocabOpen || elapsed > 0}
          submitted={submitted}
        />

        {!submitted ? (
          <button
            onClick={handleSubmit}
            disabled={Object.keys(answers).length === 0}
            style={{
              background: Object.keys(answers).length === 0 ? "rgba(255,255,255,0.2)" : "#28a745",
              color: "#ffffff",
              border: "none",
              padding: "7px 20px",
              fontSize: "0.88rem",
              cursor: Object.keys(answers).length === 0 ? "not-allowed" : "pointer",
              borderRadius: 4,
              fontWeight: 700,
              letterSpacing: "0.04em",
              opacity: Object.keys(answers).length === 0 ? 0.6 : 1,
            }}
          >
            Nộp bài
          </button>
        ) : (
          <div
            style={{
              background: "rgba(255,255,255,0.15)",
              border: "1px solid rgba(255,255,255,0.3)",
              color: "#ffffff",
              padding: "5px 14px",
              borderRadius: 4,
              fontWeight: 700,
              fontSize: "0.88rem",
              letterSpacing: "0.02em",
            }}
          >
            {correctCount}/{total} · {score}%
          </div>
        )}
      </header>

      <div
        className="rp-tabs"
        role="tablist"
        style={{ display: "none", flexShrink: 0, background: "#ffffff", borderBottom: "1px solid #d1d5db" }}
      >
        {([
          ["passage", "📄 Bài đọc"],
          ["questions", submitted ? "Kết quả & giải thích" : `❓ Câu hỏi · ${Object.keys(answers).length}/${total}`],
        ] as const).map(([tab, label]) => (
          <button
            key={tab}
            role="tab"
            aria-selected={mobileTab === tab}
            onClick={() => switchTab(tab)}
            style={{
              flex: 1,
              padding: "11px 8px",
              border: "none",
              borderBottom: `3px solid ${mobileTab === tab ? "#0D3361" : "transparent"}`,
              background: "none",
              color: mobileTab === tab ? "#0D3361" : "#6b7280",
              fontWeight: mobileTab === tab ? 700 : 500,
              fontSize: "0.9rem",
              cursor: "pointer",
            }}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Main split pane */}
      <div
        className="rp-split"
        data-tab={mobileTab}
        style={{
          display: "flex",
          flex: 1,
          overflow: "hidden",
          flexDirection: "row",
          position: "relative",
        }}
      >
        {/* Tạm dừng thì che bài đọc để thời gian phản ánh đúng */}
        {paused && !submitted && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              zIndex: 5,
              background: "rgba(244,246,249,0.97)",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              gap: 14,
            }}
          >
            <div style={{ fontSize: "1.05rem", fontWeight: 700, color: "#0D3361" }}>
              Đang tạm dừng · {formatClock(elapsed)}
            </div>
            <button
              onClick={() => setPaused(false)}
              style={{ ...navBtnStyle, background: "#0D3361", color: "#fff", borderColor: "#0D3361", padding: "9px 22px" }}
            >
              ▶ Làm tiếp
            </button>
          </div>
        )}
        {/* Left: passages */}
        <div
          ref={passagePaneRef}
          className="rp-passage"
          style={{
            flex: 1,
            background: "#ffffff",
            padding: "20px",
            overflowY: "auto",
            borderRight: "1px solid #d1d5db",
          }}
        >
          {/* Category section header */}
          {categoryHeader && (
            <div
              style={{
                marginBottom: 16,
                paddingBottom: 10,
                borderBottom: "2px solid #0D3361",
              }}
            >
              <span
                style={{
                  fontWeight: 700,
                  fontSize: "0.85rem",
                  color: "#0D3361",
                  letterSpacing: "0.04em",
                  textTransform: "uppercase",
                }}
              >
                {categoryHeader}
              </span>
            </div>
          )}

          <PassageTexts texts={passage.texts} fontSize={fontSize} />
        </div>

        {/* Right: questions */}
        <div
          ref={questionsPaneRef}
          className="rp-questions"
          style={{
            flex: 1,
            padding: "20px",
            overflowY: "auto",
            background: "#f9fafb",
            fontSize: fontSize,
          }}
        >
          {submitted && allVocab.length > 0 && (
            <div
              data-vsave-theme="light"
              style={{
                background: "#ffffff",
                border: "1px solid #e5e7eb",
                borderRadius: 6,
                padding: "12px 16px",
                marginBottom: 12,
                display: "flex",
                flexDirection: "column",
                gap: 10,
                fontSize: "0.875rem",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
                <span style={{ fontWeight: 700, color: "#0D3361" }}>Từ vựng bài đọc · {allVocab.length} từ</span>
                <SaveAllButton items={allVocab} noun="từ" />
              </div>
              <ReviewNowBar deckName="Từ Reading" />
            </div>
          )}

          {passage.questions.map((q, qi) => (
            <QuestionCard
              key={q.id}
              q={q}
              number={qi + 1}
              selected={answers[qi]}
              submitted={submitted}
              active={activeQ === qi}
              onSelect={(opt) => handleSelect(qi, opt)}
              vocab={vocabByQ[qi]}
            />
          ))}
        </div>
      </div>

      {/* Footer */}
      <footer
        style={{
          background: "#ffffff",
          padding: "10px 20px",
          borderTop: "1px solid #e5e7eb",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          zIndex: 10,
          flexShrink: 0,
          flexWrap: "wrap",
          gap: 10,
        }}
      >
        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={() => router.push(backHref)} style={navBtnStyle}>
            ← Danh sách
          </button>
          {submitted && (
            <button
              onClick={() => {
                setAnswers({}); setSubmitted(false); setActiveQ(0);
                elapsedMsRef.current = 0; setElapsed(0); setPaused(false);
              }}
              style={{ ...navBtnStyle, color: "#0D3361", borderColor: "#0D3361" }}
            >
              Làm lại
            </button>
          )}
          {submitted && hasExercises && (
            <button
              onClick={() => setShowPostReading(true)}
              style={{ ...navBtnStyle, background: "#0D3361", color: "#fff", borderColor: "#0D3361" }}
            >
              Luyện thêm
            </button>
          )}
        </div>

        {/* Question navigator dots */}
        <div style={{ display: "flex", gap: 5, flexWrap: "wrap", justifyContent: "center" }}>
          {passage.questions.map((q, qi) => {
            const answered = answers[qi] != null;
            const isCorrect = submitted && answers[qi] === q.correct;
            const isWrong = submitted && answered && answers[qi] !== q.correct;
            return (
              <button
                key={qi}
                onClick={() => {
                  setActiveQ(qi);
                  switchTab("questions", () =>
                    document.getElementById(`q-${qi}`)?.scrollIntoView({ behavior: "smooth", block: "center" }),
                  );
                }}
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: "50%",
                  border: `1px solid ${isCorrect ? "#16a34a" : isWrong ? "#dc2626" : answered ? "#0D3361" : "#d1d5db"}`,
                  background: isCorrect ? "#16a34a" : isWrong ? "#dc2626" : answered ? "#0D3361" : "#ffffff",
                  color: answered || isCorrect || isWrong ? "#ffffff" : "#6b7280",
                  display: "flex",
                  justifyContent: "center",
                  alignItems: "center",
                  fontSize: "0.8rem",
                  cursor: "pointer",
                  fontWeight: activeQ === qi ? 700 : 400,
                  outline: activeQ === qi ? "2px solid #0D3361" : "none",
                  outlineOffset: 2,
                }}
              >
                {qi + 1}
              </button>
            );
          })}
        </div>

        {submitted ? (
          nextHref ? (
            <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 4 }}>
              {showNextHint && (
                <span style={{
                  fontSize: "0.75rem", color: "#dc2626", fontWeight: 600,
                  background: "#fef2f2", border: "1px solid #fca5a5",
                  borderRadius: 4, padding: "3px 8px", whiteSpace: "nowrap",
                }}>
                  Hoàn thành &quot;Luyện thêm&quot; (≥60%) để tiếp tục
                </span>
              )}
              <button
                onClick={() => {
                  const canGoNext = !hasExercises || postReadingPassed;
                  if (canGoNext) {
                    router.push(nextHref);
                  } else {
                    setShowNextHint(true);
                    setTimeout(() => setShowNextHint(false), 3000);
                  }
                }}
                style={{
                  background: (!hasExercises || postReadingPassed) ? "#0D3361" : "#9ca3af",
                  color: "#ffffff",
                  border: "none",
                  padding: "8px 20px",
                  borderRadius: 4,
                  fontWeight: "bold",
                  fontSize: "0.9rem",
                  cursor: (!hasExercises || postReadingPassed) ? "pointer" : "not-allowed",
                  letterSpacing: "0.03em",
                }}
              >
                Bài tiếp theo →
              </button>
            </div>
          ) : (
            <span style={{ fontSize: "0.85rem", fontWeight: 600, color: "#16a34a" }}>
              Hoàn thành!
            </span>
          )
        ) : (
          <div style={{ fontSize: "0.8rem", color: "#6b7280" }}>
            {Object.keys(answers).length}/{total} đã chọn
          </div>
        )}
      </footer>
    </div>
  );
}

// ─── Timer ───────────────────────────────────────────────────────────────────
type TimerMode = "up" | "down";

const TIMER_MODE_KEY = "reading-practice:timer-mode";
function ReadingTimer({
  mode,
  onModeChange,
  elapsed,
  limit,
  paused,
  onTogglePause,
  started,
  submitted,
}: {
  mode: TimerMode;
  onModeChange: (m: TimerMode) => void;
  elapsed: number;
  limit: number;
  paused: boolean;
  onTogglePause: () => void;
  started: boolean;
  submitted: boolean;
}) {
  const over = elapsed > limit;

  // Sau khi nộp: báo tổng thời gian so với mức chuẩn
  if (submitted) {
    return (
      <div
        title={`Chuẩn thi thật: ${formatClock(limit)} (1 phút/câu)`}
        style={{
          color: over ? "#fca5a5" : "#86efac",
          fontWeight: 700,
          fontSize: "0.88rem",
          whiteSpace: "nowrap",
        }}
      >
        ⏱ {formatClock(elapsed)}
        <span style={{ fontWeight: 400, color: "rgba(255,255,255,0.75)", marginLeft: 6 }}>
          {over ? `chậm ${formatClock(elapsed - limit)}` : `/ ${formatClock(limit)}`}
        </span>
      </div>
    );
  }

  const display =
    mode === "up"
      ? formatClock(elapsed)
      : over
      ? `+${formatClock(elapsed - limit)}`
      : formatClock(limit - elapsed);

  const modeBtn = (m: TimerMode, label: string, hint: string) => (
    <button
      onClick={() => onModeChange(m)}
      title={hint}
      style={{
        ...fontBtnStyle,
        background: mode === m ? "rgba(255,255,255,0.3)" : "transparent",
        border: "none",
        borderRadius: 0,
        whiteSpace: "nowrap",
      }}
    >
      {label}
    </button>
  );

  return (
    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
      <div
        style={{
          display: "flex",
          border: "1px solid rgba(255,255,255,0.3)",
          borderRadius: 3,
          overflow: "hidden",
        }}
      >
        {modeBtn("up", "Bấm giờ", "Đếm thời gian đã làm")}
        {modeBtn("down", "Đếm ngược", `Đếm ngược ${formatClock(limit)} (1 phút/câu)`)}
      </div>
      <span
        title={started ? undefined : "Đồng hồ chạy sau khi xong phần từ vựng"}
        style={{
          fontVariantNumeric: "tabular-nums",
          fontWeight: 700,
          fontSize: "0.95rem",
          minWidth: 52,
          textAlign: "center",
          color: mode === "down" && over ? "#fca5a5" : "#ffffff",
          opacity: paused ? 0.6 : 1,
        }}
      >
        {display}
      </span>
      <button
        onClick={onTogglePause}
        disabled={!started}
        title={paused ? "Làm tiếp" : "Tạm dừng"}
        style={{ ...fontBtnStyle, opacity: started ? 1 : 0.4, cursor: started ? "pointer" : "default" }}
      >
        {paused ? "▶" : "❚❚"}
      </button>
    </div>
  );
}
