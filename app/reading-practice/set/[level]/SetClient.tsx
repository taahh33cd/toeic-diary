"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import { VocabSaveProvider } from "@/components/vocab/save/VocabSave";
import { joinLabel } from "@/lib/vocab/save-source";
import { classifyQuestion, KIND_LABEL, type QuestionKind } from "@/lib/reading/question-kind";
import { categoryLabel } from "@/lib/reading/labels";
import { currentSetKey, type GradedPassage, type SetLevel } from "@/lib/reading/sets";
import {
  fontBtnStyle,
  formatClock,
  navBtnStyle,
  PassageTexts,
  QuestionCard,
  questionVocab,
  TYPE_LABEL,
  type PracticePassage,
} from "@/components/reading/practice/shared";

type Answers = Record<string, Record<number, string>>;
type Phase = "doing" | "submitting" | "result" | "review";
interface Saved {
  answers: Answers;
  elapsedMs: number;
  durations: Record<string, number>;
  idx: number;
}
interface Result {
  correct: number;
  total: number;
  perPassage: GradedPassage[];
  elapsed: number;
  timedOut: boolean;
}

const NAVY = "#0D3361";
const storeKey = (level: string, ids: string[]) => `reading-set:${level}:${ids.join(",")}`;

function load(key: string): Saved | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as Saved) : null;
  } catch {
    return null;
  }
}

export function SetClient(props: { level: SetLevel; label: string; passages: PracticePassage[]; timeLimit: number }) {
  return (
    <VocabSaveProvider source="reading" label={joinLabel("Reading", `Set ${props.label}`)}>
      <SetInner {...props} />
    </VocabSaveProvider>
  );
}

function SetInner({ level, label, passages, timeLimit }: { level: SetLevel; label: string; passages: PracticePassage[]; timeLimit: number }) {
  const router = useRouter();
  const ids = useMemo(() => passages.map((p) => p.id), [passages]);
  const key = storeKey(level, ids);

  const [answers, setAnswers] = useState<Answers>({});
  const [idx, setIdx] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [paused, setPaused] = useState(false);
  const [phase, setPhase] = useState<Phase>("doing");
  const [result, setResult] = useState<Result | null>(null);
  const [submitError, setSubmitError] = useState(false);
  const [fontSize, setFontSize] = useState(15);
  const [mobileTab, setMobileTab] = useState<"passage" | "questions">("passage");
  const [restored, setRestored] = useState(false);
  const elapsedMsRef = useRef(0);
  const durationsRef = useRef<Record<string, number>>({});
  const idxRef = useRef(0);
  idxRef.current = idx;

  // Làm tiếp nếu đã có bản lưu của đúng set này
  useEffect(() => {
    const s = load(key);
    if (s) {
      setAnswers(s.answers ?? {});
      elapsedMsRef.current = s.elapsedMs ?? 0;
      durationsRef.current = s.durations ?? {};
      setElapsed(Math.floor(elapsedMsRef.current / 1000));
      setIdx(Math.min(Math.max(0, s.idx ?? 0), passages.length - 1));
    }
    try {
      localStorage.setItem(currentSetKey(level), `/reading-practice/set/${level}?ids=${ids.join(",")}`);
    } catch { /* storage bị chặn */ }
    setRestored(true);
  }, [key, level, ids, passages.length]);

  const persist = useCallback(() => {
    if (!restored) return;
    try {
      const s: Saved = { answers, elapsedMs: elapsedMsRef.current, durations: durationsRef.current, idx: idxRef.current };
      localStorage.setItem(key, JSON.stringify(s));
    } catch { /* storage bị chặn */ }
  }, [answers, key, restored]);
  useEffect(persist, [persist, idx]);

  // Đồng hồ: cộng dồn theo từng nhịp, đồng thời ghi giờ cho bài đang mở
  const running = restored && phase === "doing" && !paused;
  useEffect(() => {
    if (!running) return;
    let last = Date.now();
    let sinceSave = 0;
    const id = setInterval(() => {
      const now = Date.now();
      const d = now - last;
      last = now;
      elapsedMsRef.current += d;
      const pid = passages[idxRef.current]?.id;
      if (pid) durationsRef.current[pid] = (durationsRef.current[pid] ?? 0) + d;
      setElapsed(Math.floor(elapsedMsRef.current / 1000));
      sinceSave += d;
      if (sinceSave > 5000) {
        sinceSave = 0;
        persist();
      }
    }, 250);
    return () => clearInterval(id);
  }, [running, passages, persist]);

  const totalQ = useMemo(() => passages.reduce((s, p) => s + p.questions.length, 0), [passages]);
  const answeredCount = useMemo(() => Object.values(answers).reduce((s, a) => s + Object.keys(a).length, 0), [answers]);
  const remaining = timeLimit - elapsed;

  const submit = useCallback(
    async (timedOut: boolean) => {
      if (phase === "submitting" || phase === "result" || phase === "review") return;
      setPhase("submitting");
      setSubmitError(false);
      setPaused(false);
      persist();
      const durations = Object.fromEntries(Object.entries(durationsRef.current).map(([k, v]) => [k, Math.round(v / 1000)]));
      const used = Math.min(Math.round(elapsedMsRef.current / 1000), timeLimit);
      try {
        const res = await fetch("/api/reading/set-attempt", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ level, passageIds: ids, answers, durations, elapsed: used, timedOut }),
        });
        if (!res.ok) throw new Error(String(res.status));
        const data = (await res.json()) as { correct: number; total: number; perPassage: GradedPassage[] };
        setResult({ ...data, elapsed: used, timedOut });
        setPhase("result");
        try {
          localStorage.removeItem(key);
          localStorage.removeItem(currentSetKey(level));
        } catch { /* storage bị chặn */ }
        window.scrollTo(0, 0);
      } catch {
        setSubmitError(true);
        setPhase("doing");
        setPaused(true); // dừng đồng hồ trong lúc chờ nộp lại
      }
    },
    [phase, persist, timeLimit, level, ids, answers, key],
  );

  // Hết giờ ⇒ tự nộp như thi thật
  useEffect(() => {
    if (restored && phase === "doing" && !submitError && remaining <= 0) void submit(true);
  }, [restored, phase, remaining, submit, submitError]);

  const onSubmitClick = () => {
    const left = totalQ - answeredCount;
    if (left > 0 && !window.confirm(`Còn ${left} câu chưa trả lời. Nộp bài luôn?`)) return;
    void submit(false);
  };

  const goTo = (i: number) => {
    setIdx(i);
    setMobileTab("passage");
    document.querySelector(".rs-passage")?.scrollTo(0, 0);
    document.querySelector(".rs-questions")?.scrollTo(0, 0);
  };

  const select = (pid: string, qi: number, opt: string) => {
    if (phase !== "doing") return;
    setAnswers((prev) => ({ ...prev, [pid]: { ...(prev[pid] ?? {}), [qi]: opt } }));
  };

  // Số câu chạy liên tục qua cả set (Question 1 … N)
  const offsets = useMemo(() => {
    const out: number[] = [];
    let n = 0;
    for (const p of passages) {
      out.push(n);
      n += p.questions.length;
    }
    return out;
  }, [passages]);

  if (phase === "result" && result) {
    return <ResultView label={label} level={level} passages={passages} answers={answers} result={result} timeLimit={timeLimit} onReview={(i) => { setIdx(i); setPhase("review"); }} />;
  }

  const p = passages[idx];
  const reviewing = phase === "review";
  const graded = result?.perPassage[idx];
  const passageAnswers = answers[p.id] ?? {};
  const low = remaining <= 60 && !reviewing;

  return (
    <div style={{ height: "100dvh", display: "flex", flexDirection: "column", fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif", background: "#F4F6F9", color: "#1a1a2e" }}>
      <style>{`
        @media (max-width: 768px) and (orientation: portrait) {
          .rs-tabs { display: flex !important; }
          .rs-split[data-tab="passage"] .rs-questions { display: none; }
          .rs-split[data-tab="questions"] .rs-passage { display: none; }
          .rs-split .rs-passage { border-right: none !important; padding: 16px !important; }
          .rs-split .rs-questions { padding: 16px !important; }
          .rs-split .rs-passage table { display: block; max-width: 100%; overflow-x: auto; }
        }
        @keyframes rs-blink { 50% { opacity: .45; } }
        @media (prefers-reduced-motion: reduce) { .rs-low { animation: none !important; } }
      `}</style>

      <header style={{ background: NAVY, color: "#fff", padding: "10px 16px", display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", boxShadow: "0 2px 8px rgba(0,0,0,0.25)", zIndex: 10, flexShrink: 0 }}>
        {reviewing ? (
          <button onClick={() => setPhase("result")} style={hdrBtn}>← Kết quả</button>
        ) : (
          <button
            onClick={() => {
              persist();
              router.push("/reading-practice");
            }}
            title="Bài làm được lưu trên máy này — quay lại là làm tiếp"
            style={hdrBtn}
          >
            ← Thoát
          </button>
        )}
        <span style={{ fontWeight: 700, fontSize: "0.92rem", whiteSpace: "nowrap" }}>Set · {label}</span>

        {/* Thanh chuyển bài */}
        <nav aria-label="Chuyển bài" style={{ display: "flex", gap: 4, flexWrap: "wrap", flex: "1 1 200px" }}>
          {passages.map((pp, i) => {
            const n = Object.keys(answers[pp.id] ?? {}).length;
            const full = n === pp.questions.length;
            const g = result?.perPassage[i];
            const bg = reviewing && g ? (g.score >= 80 ? "#16a34a" : g.score >= 50 ? "#d97706" : "#dc2626") : full ? "rgba(255,255,255,0.9)" : n > 0 ? "rgba(255,255,255,0.45)" : "transparent";
            return (
              <button
                key={pp.id}
                onClick={() => goTo(i)}
                aria-current={i === idx}
                title={`Bài ${i + 1}: ${TYPE_LABEL[pp.type] ?? pp.type} · ${n}/${pp.questions.length} câu đã chọn`}
                style={{
                  minWidth: 30,
                  height: 28,
                  borderRadius: 6,
                  border: `2px solid ${i === idx ? "#fbbf24" : "rgba(255,255,255,0.45)"}`,
                  background: bg,
                  color: bg === "transparent" || bg.startsWith("rgba(255,255,255,0.45") ? "#fff" : reviewing ? "#fff" : NAVY,
                  fontWeight: 700,
                  fontSize: "0.78rem",
                  cursor: "pointer",
                }}
              >
                {i + 1}
              </button>
            );
          })}
        </nav>

        <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
          <button onClick={() => setFontSize((s) => Math.max(11, s - 1))} title="Giảm cỡ chữ" style={fontBtnStyle}>A−</button>
          <button onClick={() => setFontSize((s) => Math.min(22, s + 1))} title="Tăng cỡ chữ" style={fontBtnStyle}>A+</button>
        </div>

        {reviewing && result ? (
          <span style={{ fontWeight: 700, fontSize: "0.88rem", background: "rgba(255,255,255,0.15)", padding: "5px 12px", borderRadius: 4 }}>
            {result.correct}/{result.total} · {Math.round((result.correct / result.total) * 100)}%
          </span>
        ) : (
          <>
            <span
              className={low ? "rs-low" : undefined}
              title={`Giờ cho phép: ${formatClock(timeLimit)} (1 phút/câu). Hết giờ sẽ tự nộp.`}
              style={{ fontVariantNumeric: "tabular-nums", fontWeight: 800, fontSize: "1.05rem", minWidth: 60, textAlign: "center", color: low ? "#fca5a5" : "#fff", opacity: paused ? 0.6 : 1, animation: low ? "rs-blink 1s step-end infinite" : undefined }}
            >
              {formatClock(Math.max(0, remaining))}
            </span>
            <button onClick={() => setPaused((x) => !x)} disabled={phase !== "doing"} title={paused ? "Làm tiếp" : "Tạm dừng"} style={fontBtnStyle}>
              {paused ? "▶" : "❚❚"}
            </button>
            <button
              onClick={onSubmitClick}
              disabled={phase !== "doing"}
              style={{ background: "#28a745", color: "#fff", border: "none", padding: "7px 18px", fontSize: "0.88rem", borderRadius: 4, fontWeight: 700, cursor: "pointer", opacity: phase === "submitting" ? 0.6 : 1 }}
            >
              {phase === "submitting" ? "Đang nộp…" : "Nộp bài"}
            </button>
          </>
        )}
      </header>

      {submitError && (
        <div role="alert" style={{ background: "#fef2f2", color: "#991b1b", padding: "8px 16px", fontSize: "0.88rem", display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          Chưa nộp được (mất mạng?). Bài làm vẫn được giữ trên máy này.
          <button onClick={() => void submit(remaining <= 0)} style={{ ...navBtnStyle, padding: "4px 12px" }}>Nộp lại</button>
        </div>
      )}

      <div className="rs-tabs" role="tablist" style={{ display: "none", flexShrink: 0, background: "#fff", borderBottom: "1px solid #d1d5db" }}>
        {(
          [
            ["passage", "📄 Bài đọc"],
            ["questions", `❓ Câu hỏi · ${Object.keys(passageAnswers).length}/${p.questions.length}`],
          ] as const
        ).map(([tab, text]) => (
          <button
            key={tab}
            role="tab"
            aria-selected={mobileTab === tab}
            onClick={() => setMobileTab(tab)}
            style={{ flex: 1, padding: "11px 8px", border: "none", borderBottom: `3px solid ${mobileTab === tab ? NAVY : "transparent"}`, background: "none", color: mobileTab === tab ? NAVY : "#6b7280", fontWeight: mobileTab === tab ? 700 : 500, fontSize: "0.9rem", cursor: "pointer" }}
          >
            {text}
          </button>
        ))}
      </div>

      <div className="rs-split" data-tab={mobileTab} style={{ display: "flex", flex: 1, overflow: "hidden", position: "relative" }}>
        {paused && phase === "doing" && (
          <div style={{ position: "absolute", inset: 0, zIndex: 5, background: "rgba(244,246,249,0.97)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 14 }}>
            <div style={{ fontSize: "1.05rem", fontWeight: 700, color: NAVY }}>Đang tạm dừng · còn {formatClock(Math.max(0, remaining))}</div>
            {!submitError && (
              <button onClick={() => setPaused(false)} style={{ ...navBtnStyle, background: NAVY, color: "#fff", borderColor: NAVY, padding: "9px 22px" }}>▶ Làm tiếp</button>
            )}
          </div>
        )}

        <div className="rs-passage" style={{ flex: 1, background: "#fff", padding: 20, overflowY: "auto", borderRight: "1px solid #d1d5db" }}>
          <div style={{ marginBottom: 16, paddingBottom: 10, borderBottom: `2px solid ${NAVY}`, display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
            <span style={{ fontWeight: 700, fontSize: "0.85rem", color: NAVY, letterSpacing: "0.04em", textTransform: "uppercase" }}>
              Bài {idx + 1}/{passages.length} · {TYPE_LABEL[p.type] ?? p.type}
              {p.category ? ` · ${categoryLabel(p.category)}` : ""}
            </span>
            <span style={{ fontSize: "0.8rem", color: "#6b7280" }}>
              Question {offsets[idx] + 1}–{offsets[idx] + p.questions.length}
            </span>
          </div>
          <PassageTexts texts={p.texts} fontSize={fontSize} />
        </div>

        <div className="rs-questions" style={{ flex: 1, padding: 20, overflowY: "auto", background: "#f9fafb", fontSize }}>
          {reviewing && graded && (
            <div style={{ marginBottom: 12, fontWeight: 700, color: NAVY, fontSize: "0.9rem" }}>
              Bài này: {graded.correct}/{graded.total} câu đúng
            </div>
          )}
          {p.questions.map((q, qi) => (
            <QuestionCard
              key={q.id}
              q={q}
              number={offsets[idx] + qi + 1}
              selected={passageAnswers[qi]}
              submitted={reviewing}
              active={false}
              onSelect={(opt) => select(p.id, qi, opt)}
              vocab={reviewing ? questionVocab(q, joinLabel("Reading", `Set ${label}`, `Bài ${idx + 1}`), qi) : []}
            />
          ))}
        </div>
      </div>

      <footer style={{ background: "#fff", padding: "10px 16px", borderTop: "1px solid #e5e7eb", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexShrink: 0 }}>
        <button onClick={() => goTo(idx - 1)} disabled={idx === 0} style={{ ...navBtnStyle, opacity: idx === 0 ? 0.4 : 1 }}>← Bài trước</button>
        <span style={{ fontSize: "0.85rem", color: "#4b5563" }}>
          {reviewing ? `Xem lại bài ${idx + 1}/${passages.length}` : `${answeredCount}/${totalQ} câu đã chọn`}
        </span>
        <button
          onClick={() => goTo(idx + 1)}
          disabled={idx === passages.length - 1}
          style={{ ...navBtnStyle, opacity: idx === passages.length - 1 ? 0.4 : 1, color: NAVY, borderColor: NAVY }}
        >
          Bài sau →
        </button>
      </footer>
    </div>
  );
}

const hdrBtn: CSSProperties = {
  background: "rgba(255,255,255,0.12)",
  border: "1px solid rgba(255,255,255,0.25)",
  color: "#fff",
  padding: "5px 12px",
  borderRadius: 4,
  cursor: "pointer",
  fontSize: "0.85rem",
};

// ── Màn kết quả ─────────────────────────────────────────────────────────────

function ResultView({
  label,
  level,
  passages,
  answers,
  result,
  timeLimit,
  onReview,
}: {
  label: string;
  level: SetLevel;
  passages: PracticePassage[];
  answers: Answers;
  result: Result;
  timeLimit: number;
  onReview: (i: number) => void;
}) {
  const pct = result.total ? Math.round((result.correct / result.total) * 100) : 0;
  const color = (x: number) => (x >= 80 ? "#16a34a" : x >= 50 ? "#d97706" : "#dc2626");

  // % theo dạng câu trong set (câu bỏ trống tính sai, như điểm set)
  const kinds = useMemo(() => {
    const acc = new Map<QuestionKind, { c: number; t: number }>();
    passages.forEach((p) =>
      p.questions.forEach((q, qi) => {
        const k = classifyQuestion(q.text);
        const a = acc.get(k) ?? { c: 0, t: 0 };
        a.t++;
        if (answers[p.id]?.[qi] === q.correct) a.c++;
        acc.set(k, a);
      }),
    );
    return [...acc.entries()].map(([k, v]) => ({ k, ...v, pct: Math.round((v.c / v.t) * 100) })).sort((a, b) => a.pct - b.pct);
  }, [passages, answers]);

  const card: CSSProperties = { background: "#fff", border: "1px solid #e5e7eb", borderRadius: 10, padding: "16px 18px", boxShadow: "0 1px 3px rgba(0,0,0,0.05)" };

  return (
    <div style={{ minHeight: "100dvh", background: "#F4F6F9", color: "#1a1a2e", fontFamily: "'Segoe UI', Tahoma, Geneva, Verdana, sans-serif", padding: "24px 16px 48px" }}>
      <div style={{ maxWidth: 760, margin: "0 auto", display: "flex", flexDirection: "column", gap: 14 }}>
        <div style={{ ...card, borderTop: `5px solid ${NAVY}`, display: "flex", flexWrap: "wrap", gap: 18, alignItems: "center", justifyContent: "space-between" }}>
          <div>
            <div style={{ fontSize: "0.75rem", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: NAVY }}>Kết quả set · {label}</div>
            <div style={{ fontSize: "2.4rem", fontWeight: 800, color: color(pct), lineHeight: 1.1, marginTop: 4 }}>
              {result.correct}/{result.total} <span style={{ fontSize: "1.2rem" }}>· {pct}%</span>
            </div>
            <div style={{ fontSize: "0.9rem", color: "#4b5563", marginTop: 4 }}>
              Thời gian {formatClock(result.elapsed)} / {formatClock(timeLimit)}
              {result.timedOut && (
                <span style={{ marginLeft: 8, background: "#fef2f2", color: "#991b1b", fontWeight: 700, fontSize: "0.75rem", padding: "2px 8px", borderRadius: 999 }}>Hết giờ · tự nộp</span>
              )}
            </div>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Link href={`/reading-practice/set/${level}`} style={{ ...navBtnStyle, background: NAVY, color: "#fff", borderColor: NAVY, textDecoration: "none" }}>
              Làm set mới cùng mức
            </Link>
            <Link href="/reading-practice" style={{ ...navBtnStyle, textDecoration: "none" }}>
              Về tổng quan
            </Link>
          </div>
        </div>

        <div style={card}>
          <h2 style={{ fontSize: "1rem", fontWeight: 700, margin: "0 0 10px" }}>Từng bài</h2>
          {passages.map((p, i) => {
            const g = result.perPassage[i];
            return (
              <div key={p.id} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 0", borderTop: i ? "1px solid #f0f0f0" : "none", flexWrap: "wrap" }}>
                <span style={{ fontWeight: 700, minWidth: 54 }}>Bài {i + 1}</span>
                <span style={{ flex: "1 1 160px", fontSize: "0.85rem", color: "#4b5563" }}>
                  {TYPE_LABEL[p.type] ?? p.type}
                  {p.category ? ` · ${categoryLabel(p.category)}` : ""} · Bài {p.orderIndex}
                </span>
                <span style={{ fontWeight: 800, color: color(g?.score ?? 0), minWidth: 56, textAlign: "right" }}>
                  {g?.correct ?? 0}/{g?.total ?? p.questions.length}
                </span>
                <button onClick={() => onReview(i)} style={{ ...navBtnStyle, padding: "4px 12px", color: NAVY, borderColor: NAVY }}>
                  Xem lại
                </button>
              </div>
            );
          })}
        </div>

        <div style={card}>
          <h2 style={{ fontSize: "1rem", fontWeight: 700, margin: "0 0 10px" }}>Theo dạng câu hỏi</h2>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {kinds.map(({ k, c, t, pct: kp }) => (
              <div key={k}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.85rem", marginBottom: 4 }}>
                  <span>{KIND_LABEL[k]}</span>
                  <b style={{ color: color(kp) }}>
                    {c}/{t}
                  </b>
                </div>
                <div style={{ height: 8, borderRadius: 999, background: "#eef1f5" }}>
                  <div style={{ width: `${kp}%`, height: "100%", borderRadius: 999, background: color(kp) }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
