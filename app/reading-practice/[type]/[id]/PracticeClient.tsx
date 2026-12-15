"use client";

import { useState, useCallback, useMemo, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { getStaticExercises, RichExplanation } from "./exercises";
import { PostReadingModal } from "./PostReadingModal";
import { PreReadingVocabQuiz } from "./PreReadingVocabQuiz";
import {
  InBookBadge,
  ReviewNowBar,
  SaveAllButton,
  SaveWordButton,
  SuggestBadge,
  VocabSaveProvider,
} from "@/components/vocab/save/VocabSave";
import { joinLabel } from "@/lib/vocab/save-source";
import type { SaveItemInput } from "@/lib/vocab/save-client";

type Question = {
  id: string;
  text: string;
  options: { A: string; B: string; C: string; D: string };
  correct: string;
  explanation: string;
};

type Passage = {
  id: string;
  type: string;
  category: string | null;
  orderIndex: number;
  texts: string[];
  questions: Question[];
};

const TYPE_LABEL: Record<string, string> = { single: "Đoạn đơn", double: "Đoạn đôi", triple: "Đoạn ba" };

/** Tên bài đọc: chữ in đậm đầu tiên, không có thì dòng đầu — để nhãn nguồn dễ nhận ra. */
function passageTitle(texts: string[]): string {
  const html = texts[0] ?? "";
  const bold = html.match(/<b>(.*?)<\/b>/i)?.[1];
  const raw = (bold ?? html.split(/<br\s*\/?>/i)[0] ?? "").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&");
  const t = raw.replace(/\s+/g, " ").trim();
  return t.length > 48 ? `${t.slice(0, 46).trim()}…` : t;
}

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
  const vocabByQ = useMemo<SaveItemInput[][]>(() => {
    return passage.questions.map((q, qi) => {
      try {
        const p = JSON.parse(q.explanation);
        if (!p || typeof p !== "object" || !Array.isArray(p.tu_vung)) return [];
        return (p.tu_vung as { tu?: string; nghia?: string }[])
          .filter((v) => v?.tu && v.tu.trim())
          .map((v) => ({
            word: v.tu!.trim(),
            vi: v.nghia?.trim() || undefined,
            context: typeof p.dan_chung === "string" ? p.dan_chung : undefined,
            label: joinLabel(vocabLabel, `Câu ${qi + 1}`),
          }));
      } catch {
        return [];
      }
    });
  }, [passage.questions, vocabLabel]);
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
      richExplanations
    );
  }, [passage.type, passage.orderIndex, richExplanations, passage.questions]);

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

          {passage.texts.map((html, i) => (
            <div
              key={i}
              style={{
                background: "#f9fafb",
                border: "1px solid #e5e7eb",
                padding: "16px 18px",
                marginBottom: i < passage.texts.length - 1 ? 14 : 0,
                borderRadius: 6,
                lineHeight: 1.75,
                fontSize: fontSize,
                color: "#111827",
              }}
              dangerouslySetInnerHTML={{ __html: html }}
            />
          ))}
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
            <div
              key={q.id}
              id={`q-${qi}`}
              style={{
                background: "#ffffff",
                padding: "16px",
                marginBottom: 12,
                borderRadius: 6,
                border: `1px solid ${activeQ === qi && !submitted ? "#0D3361" : "#e5e7eb"}`,
                boxShadow:
                  activeQ === qi && !submitted
                    ? "0 0 0 2px rgba(13,51,97,0.12)"
                    : "0 1px 3px rgba(0,0,0,0.05)",
                transition: "0.2s",
              }}
            >
              {/* Question label */}
              <div
                style={{
                  fontWeight: 600,
                  marginBottom: 12,
                  fontSize: "0.95rem",
                  color: "#111827",
                  lineHeight: 1.5,
                }}
              >
                <span style={{ color: "#0D3361", marginRight: 6 }}>
                  Question {qi + 1}:
                </span>
                {q.text}
              </div>

              {(["A", "B", "C", "D"] as const).map((opt) => {
                const selected = answers[qi] === opt;
                const isCorrect = opt === q.correct;
                let bg = "transparent";
                let border = "#d1d5db";
                let color = "#374151";
                let radioColor = "#9ca3af";

                if (submitted) {
                  if (isCorrect) {
                    bg = "#f0fdf4"; border = "#4ade80"; color = "#166534"; radioColor = "#16a34a";
                  } else if (selected && !isCorrect) {
                    bg = "#fef2f2"; border = "#fca5a5"; color = "#991b1b"; radioColor = "#dc2626";
                  }
                } else if (selected) {
                  bg = "#eff6ff"; border = "#3b82f6"; color = "#1d4ed8"; radioColor = "#2563eb";
                }

                return (
                  <label
                    key={opt}
                    onClick={() => handleSelect(qi, opt)}
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      gap: 10,
                      padding: "9px 12px",
                      marginBottom: 8,
                      border: `1px solid ${border}`,
                      borderRadius: 5,
                      cursor: submitted ? "default" : "pointer",
                      background: bg,
                      color,
                      fontWeight: submitted && isCorrect ? 600 : "normal",
                      transition: "0.15s",
                      lineHeight: 1.5,
                      fontSize: "0.9rem",
                    }}
                  >
                    {/* Radio circle */}
                    <span
                      style={{
                        flexShrink: 0,
                        width: 16,
                        height: 16,
                        marginTop: 2,
                        borderRadius: "50%",
                        border: `2px solid ${radioColor}`,
                        background: selected || (submitted && isCorrect) ? radioColor : "transparent",
                        display: "inline-flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      {(selected || (submitted && isCorrect)) && (
                        <span
                          style={{
                            width: 6,
                            height: 6,
                            borderRadius: "50%",
                            background: "#ffffff",
                            display: "block",
                          }}
                        />
                      )}
                    </span>
                    {/* Option letter */}
                    <span style={{ fontWeight: 700, minWidth: 20, color: submitted && isCorrect ? "#166534" : "#374151" }}>
                      {opt}.
                    </span>
                    {q.options[opt]}
                  </label>
                );
              })}

              {/* Explanation */}
              {submitted && (
                <div
                  style={{
                    marginTop: 10,
                    padding: "10px 12px",
                    background: "#eff6ff",
                    color: "#1e40af",
                    borderLeft: "3px solid #3b82f6",
                    fontSize: "0.875rem",
                    lineHeight: 1.6,
                    borderRadius: "0 4px 4px 0",
                  }}
                  dangerouslySetInnerHTML={{ __html: renderExplanation(q.explanation) }}
                />
              )}
              {submitted && vocabByQ[qi].length > 0 && (
                <div
                  data-vsave-theme="light"
                  style={{
                    marginTop: 8,
                    padding: "8px 12px",
                    background: "#f8fbff",
                    border: "1px solid #dbeafe",
                    borderRadius: 4,
                    display: "flex",
                    flexDirection: "column",
                    gap: 6,
                    fontSize: "0.85rem",
                    color: "#374151",
                  }}
                >
                  {vocabByQ[qi].map((v) => (
                    <div key={v.word} style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                      <span style={{ flex: "1 1 180px", minWidth: 0 }}>
                        <b style={{ color: "#111827" }}>{v.word}</b>
                        {v.vi ? `: ${v.vi}` : ""}
                      </span>
                      {answers[qi] !== q.correct && <SuggestBadge word={v.word} reason="câu làm sai" />}
                      <InBookBadge word={v.word} />
                      <SaveWordButton item={v} size="sm" />
                    </div>
                  ))}
                </div>
              )}
            </div>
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
// Nhịp thi thật Part 7: 54 câu / ~55 phút → 1 phút mỗi câu
const SECONDS_PER_QUESTION = 60;

function formatClock(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const sec = totalSeconds % 60;
  return `${m}:${String(sec).padStart(2, "0")}`;
}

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

// ─── Explanation renderer ────────────────────────────────────────────────────
function renderExplanation(raw: string): string {
  try {
    const e = JSON.parse(raw);
    if (!e || typeof e !== "object" || !("dan_chung" in e)) throw new Error();

    return `
      <div style="font-size:0.85rem;line-height:1.7">
        <div style="margin-bottom:8px">
          <span style="font-weight:700;color:#1e40af">Dẫn chứng:</span>
          <span style="font-style:italic"> "${e.dan_chung}"</span>
        </div>
        <div style="margin-bottom:8px">
          <span style="font-weight:700;color:#1e40af">Phân tích:</span>
          <span> ${e.ham_y}</span>
        </div>
        ${e.lien_he ? `<div style="margin-bottom:8px"><span style="font-weight:700;color:#1e40af">Liên hệ:</span> ${e.lien_he}</div>` : ""}
      </div>
    `.trim();
  } catch {
    // Old plain-string format
    return raw;
  }
}

const navBtnStyle: React.CSSProperties = {
  padding: "7px 14px",
  border: "1px solid #d1d5db",
  background: "#ffffff",
  color: "#374151",
  cursor: "pointer",
  borderRadius: 4,
  fontWeight: "bold",
  fontSize: "0.85rem",
};

const fontBtnStyle: React.CSSProperties = {
  background: "rgba(255,255,255,0.12)",
  border: "1px solid rgba(255,255,255,0.3)",
  color: "#ffffff",
  padding: "3px 9px",
  borderRadius: 3,
  cursor: "pointer",
  fontSize: "0.8rem",
  fontWeight: 600,
  lineHeight: 1.4,
};
