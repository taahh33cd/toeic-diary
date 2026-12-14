"use client";

import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { ArrowLeft, ArrowRight, Clock, RotateCcw, TrendingUp, TrendingDown, BookMarked, Info } from "lucide-react";
import type { GrammarQuestion, QuizHistory } from "@/lib/grammar/types";
import ExplanationBlock from "./ExplanationBlock";
import { ReviewNowBar, SaveAllButton, SaveWordButton, SuggestBadge } from "@/components/vocab/save/VocabSave";
import { joinLabel } from "@/lib/vocab/save-source";
import type { SaveItemInput } from "@/lib/vocab/save-client";

/** Nhãn độ khó — ngưỡng tính trên toàn bank nên "Khó" ở test nào cũng cùng nghĩa. */
export const DIFFICULTY = {
  easy: { label: "Dễ", color: "#2E7D32", bg: "rgba(46,125,50,0.10)" },
  medium: { label: "Trung bình", color: "#B26A00", bg: "rgba(178,106,0,0.10)" },
  hard: { label: "Khó", color: "#C0392B", bg: "rgba(192,57,43,0.10)" },
} as const;

/** Nhịp Part 5 thật: ~30 giây/câu */
const TOEIC_PACE = 30;

const GREEN = "var(--accent-green)";
const RED = "var(--accent-red)";
const YELLOW = "var(--accent-yellow)";
const MUTED = "var(--text-muted)";

const pctColor = (p: number) => (p >= 80 ? GREEN : p >= 50 ? YELLOW : RED);
const pct = (c: number, t: number) => (t > 0 ? Math.round((c / t) * 100) : 0);

function fmtTime(s: number) {
  return `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, "0")}`;
}

/** dd/mm · hh:mm — tự ghép vì "vi-VN" ở vài trình duyệt ra "02-12" */
function fmtStamp(d: Date) {
  const p2 = (n: number) => n.toString().padStart(2, "0");
  return `${p2(d.getDate())}/${p2(d.getMonth() + 1)} · ${p2(d.getHours())}:${p2(d.getMinutes())}`;
}

function Chip({ color, bg, children }: { color: string; bg: string; children: ReactNode }) {
  return (
    <span style={{ fontSize: "0.68rem", fontWeight: 700, color, background: bg, padding: "2px 8px", borderRadius: 999, whiteSpace: "nowrap" }}>
      {children}
    </span>
  );
}

function Delta({ value }: { value: number }) {
  if (value === 0) return <span style={{ color: MUTED, fontWeight: 600 }}>không đổi</span>;
  const up = value > 0;
  const Icon = up ? TrendingUp : TrendingDown;
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 3, color: up ? GREEN : RED, fontWeight: 700 }}>
      <Icon size={14} strokeWidth={2.5} aria-hidden />
      {up ? "+" : "−"}
      {Math.abs(value)}%
    </span>
  );
}

const section: CSSProperties = { padding: "1.1rem 1.25rem" };
const label: CSSProperties = { fontSize: "0.68rem", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: MUTED, marginBottom: "0.7rem" };

interface Props {
  questions: GrammarQuestion[];
  answers: Record<string, string>;
  elapsed: number;
  submittedAt: Date | null;
  topicSlug: string;
  topicName: string;
  testNumber: number;
  /** test = làm cả đề; retry = ôn câu sai ngay sau đề; review = ôn từ ngân hàng */
  mode: "test" | "retry" | "review";
  history?: QuizHistory;
  onRetryWrong: () => void;
  onOpenQuestion: (q: GrammarQuestion) => void;
  /** Nhãn nguồn khi lưu từ vào sổ, vd "Ngữ pháp · Câu bị động · Test 2" */
  vocabLabel: string;
}

export function QuizResult({
  questions,
  answers,
  elapsed,
  submittedAt,
  topicSlug,
  topicName,
  testNumber,
  mode,
  history,
  onRetryWrong,
  onOpenQuestion,
  vocabLabel,
}: Props) {
  const total = questions.length;
  const isBlank = (q: GrammarQuestion) => !answers[q.id];
  const isRight = (q: GrammarQuestion) => answers[q.id] === q.correct_answer;
  const correct = questions.filter(isRight).length;
  const blank = questions.filter(isBlank).length;
  const answered = total - blank;
  const wrong = answered - correct;
  const score = pct(correct, total);
  const color = pctColor(score);
  const toReview = questions.filter((q) => !isRight(q));

  const secPerQ = answered > 0 ? Math.round(elapsed / answered) : null;

  const title =
    mode === "review"
      ? `Ôn câu sai — ${topicName}`
      : mode === "retry"
      ? `Ôn câu sai — ${topicName} · Test ${testNumber}`
      : `${topicName} — Test ${testNumber}`;

  // So sánh (chỉ khi làm cả đề)
  const h = history ?? {};
  const firstTime = (h.attemptsBefore ?? 0) === 0;
  const prevPct = h.prevPct ?? null;
  const topicBefore = h.topicAnswered ? pct(h.topicCorrect ?? 0, h.topicAnswered) : null;
  const topicAfter = pct((h.topicCorrect ?? 0) + correct, (h.topicAnswered ?? 0) + answered);

  // Theo độ khó
  const byDiff = (["easy", "medium", "hard"] as const)
    .map((d) => {
      const qs = questions.filter((q) => q.difficulty === d);
      return { d, total: qs.length, correct: qs.filter(isRight).length };
    })
    .filter((x) => x.total > 0);

  // Ngân hàng câu sai
  const everCorrect = new Set(h.everCorrectIds ?? []);
  const newToBank = questions.filter((q) => !isBlank(q) && !isRight(q) && !everCorrect.has(q.id)).length;
  const bankLeft = Math.max((h.bankOpen ?? 0) - correct, 0);

  const totalTests = h.totalTests ?? 0;
  const nextTest = mode === "test" && testNumber < totalTests ? testNumber + 1 : null;

  return (
    <div className="max-w-[720px] mx-auto px-4 py-8 animate-slide-up" style={{ display: "flex", flexDirection: "column", gap: "0.9rem" }}>
      {/* ── Điểm ─────────────────────────────────────────────────── */}
      <div className="card" style={section}>
        <div style={{ fontSize: "0.68rem", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", color: MUTED }}>
          Kết quả
          {submittedAt &&
            ` · ${fmtStamp(submittedAt)}`}
        </div>
        <h1 style={{ fontSize: "1.15rem", fontWeight: 700, color: "var(--text-primary)", margin: "0.3rem 0 0.5rem", lineHeight: 1.35 }}>{title}</h1>
        <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap", marginBottom: "1rem" }}>
          {mode === "test" && h.testDifficulty && (
            <Chip color={DIFFICULTY[h.testDifficulty].color} bg={DIFFICULTY[h.testDifficulty].bg}>
              Đề {DIFFICULTY[h.testDifficulty].label.toLowerCase()}
            </Chip>
          )}
          <Chip color="var(--text-secondary)" bg="var(--bg-secondary)">{total} câu</Chip>
          {mode === "test" && (
            <Chip color="var(--text-secondary)" bg="var(--bg-secondary)">
              {firstTime ? "Lần đầu làm" : `Lần làm thứ ${(h.attemptsBefore ?? 0) + 1}`}
            </Chip>
          )}
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "1.25rem", flexWrap: "wrap" }}>
          <div style={{ minWidth: 110 }}>
            <div style={{ fontSize: "3rem", fontWeight: 800, color, lineHeight: 1 }}>{score}%</div>
            <div style={{ height: 6, borderRadius: 999, background: "var(--bg-secondary)", marginTop: 8, overflow: "hidden" }}>
              <div style={{ width: `${score}%`, height: "100%", background: color }} />
            </div>
          </div>
          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", flex: 1 }}>
            {[
              { n: correct, t: "đúng", c: GREEN },
              { n: wrong, t: "sai", c: RED },
              ...(blank > 0 ? [{ n: blank, t: "bỏ trống", c: MUTED }] : []),
            ].map(({ n, t, c }) => (
              <div key={t} style={{ flex: "1 1 70px", padding: "0.55rem 0.7rem", borderRadius: "var(--radius-md)", background: `color-mix(in srgb, ${c} 10%, transparent)`, border: `1px solid color-mix(in srgb, ${c} 25%, transparent)` }}>
                <div style={{ fontSize: "1.35rem", fontWeight: 800, color: c, lineHeight: 1 }}>{n}</div>
                <div style={{ fontSize: "0.7rem", color: "var(--text-secondary)", marginTop: 3 }}>câu {t}</div>
              </div>
            ))}
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap", marginTop: "0.9rem", fontSize: "0.8rem", color: "var(--text-secondary)" }}>
          <Clock size={14} aria-hidden />
          <span>
            {fmtTime(elapsed)}
            {secPerQ !== null && <> · ~{secPerQ} giây/câu</>}
          </span>
          {secPerQ !== null && (
            <Chip color={secPerQ <= TOEIC_PACE ? GREEN : YELLOW} bg={`color-mix(in srgb, ${secPerQ <= TOEIC_PACE ? GREEN : YELLOW} 12%, transparent)`}>
              {secPerQ <= TOEIC_PACE ? "Kịp nhịp thi thật (≤30s/câu)" : "Chậm hơn nhịp thi thật (~30s/câu)"}
            </Chip>
          )}
        </div>
        {blank > 0 && (
          <p style={{ display: "flex", gap: 6, alignItems: "flex-start", fontSize: "0.74rem", color: MUTED, marginTop: "0.6rem" }}>
            <Info size={13} style={{ flexShrink: 0, marginTop: 2 }} aria-hidden />
            Câu bỏ trống không tính vào % chủ điểm và không vào ngân hàng câu sai.
          </p>
        )}
      </div>

      {/* ── So sánh ──────────────────────────────────────────────── */}
      {mode === "test" && answered > 0 && (
        <div className="card" style={section}>
          <div style={label}>So với trước</div>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.55rem", fontSize: "0.85rem", color: "var(--text-primary)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: "1rem", flexWrap: "wrap" }}>
              <span>Đề này</span>
              {prevPct === null ? (
                <span style={{ color: MUTED }}>Lần đầu làm</span>
              ) : (
                <span style={{ display: "inline-flex", gap: 8, alignItems: "center" }}>
                  <span style={{ color: MUTED }}>lần trước {prevPct}%</span>→<b style={{ color }}>{score}%</b>
                  <Delta value={score - prevPct} />
                </span>
              )}
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", gap: "1rem", flexWrap: "wrap" }}>
              <span>% đúng chủ điểm {topicName}</span>
              {firstTime ? (
                <span style={{ display: "inline-flex", gap: 8, alignItems: "center" }}>
                  {topicBefore !== null && <span style={{ color: MUTED }}>{topicBefore}%</span>}
                  {topicBefore !== null && "→"}
                  <b style={{ color: pctColor(topicAfter) }}>{topicAfter}%</b>
                  {topicBefore !== null && <Delta value={topicAfter - topicBefore} />}
                </span>
              ) : (
                <span style={{ color: MUTED, fontSize: "0.78rem" }}>Làm lại không đổi % (chỉ tính lần đầu mỗi đề)</span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Theo độ khó ──────────────────────────────────────────── */}
      {byDiff.length > 1 && (
        <div className="card" style={section}>
          <div style={label}>Theo độ khó</div>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.55rem" }}>
            {byDiff.map(({ d, total: t, correct: c }) => {
              const p = pct(c, t);
              return (
                <div key={d} style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                  <span style={{ width: 82, flexShrink: 0 }}>
                    <Chip color={DIFFICULTY[d].color} bg={DIFFICULTY[d].bg}>{DIFFICULTY[d].label}</Chip>
                  </span>
                  <div style={{ flex: 1, height: 8, borderRadius: 999, background: "var(--bg-secondary)", overflow: "hidden" }}>
                    <div style={{ width: `${p}%`, height: "100%", background: pctColor(p) }} />
                  </div>
                  <span style={{ width: 52, textAlign: "right", fontSize: "0.8rem", fontWeight: 700, color: pctColor(p) }}>
                    {c}/{t}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Bước tiếp theo ───────────────────────────────────────── */}
      <div className="card" style={section}>
        <div style={label}>Bước tiếp theo</div>
        {mode === "review" ? (
          <p style={{ fontSize: "0.85rem", color: "var(--text-primary)", marginBottom: "0.8rem" }}>
            Sửa được <b style={{ color: GREEN }}>{correct} câu</b>
            {" · "}còn <b style={{ color: bankLeft > 0 ? RED : GREEN }}>{bankLeft} câu</b> trong ngân hàng của chủ điểm này.
          </p>
        ) : (
          newToBank > 0 && (
            <p style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "0.85rem", color: "var(--text-primary)", marginBottom: "0.8rem" }}>
              <BookMarked size={14} style={{ color: RED }} aria-hidden />
              <span>
                <b style={{ color: RED }}>{newToBank} câu sai</b> đã vào Ngân hàng câu sai để ôn sau.
              </span>
            </p>
          )
        )}
        <div className="flex flex-wrap gap-2">
          {mode === "test" && toReview.length > 0 && (
            <button className="btn btn-primary" onClick={onRetryWrong}>
              <RotateCcw size={15} /> Ôn ngay {toReview.length} câu sai
            </button>
          )}
          {mode === "review" && bankLeft > 0 && (
            // <a> để tải lại trang: server tính lại các câu còn sai
            <a href={`/grammar/review/${topicSlug}`} className="btn btn-primary">
              <RotateCcw size={15} /> Ôn tiếp
            </a>
          )}
          {nextTest !== null && (
            <a href={`/grammar/${topicSlug}/${nextTest}`} className={`btn ${toReview.length === 0 ? "btn-primary" : "btn-secondary"}`}>
              Làm Test {nextTest} <ArrowRight size={15} />
            </a>
          )}
          {mode !== "review" && (
            <a href={`/grammar/${topicSlug}/${testNumber}`} className="btn btn-secondary">
              Làm lại Test {testNumber}
            </a>
          )}
          {mode === "review" && (
            <Link href="/grammar/review" className="btn btn-secondary">
              <BookMarked size={15} /> Ngân hàng câu sai
            </Link>
          )}
          <Link href="/grammar" className="btn btn-secondary">
            <ArrowLeft size={15} /> Dashboard
          </Link>
        </div>
      </div>

      {/* ── Từ vựng ở câu làm sai — đáng lưu vào sổ nhất ───────────── */}
      {/* Chỉ câu đã chọn mà sai — câu bỏ trống không phải "làm sai" */}
      <WrongVocab questions={questions} wrong={toReview.filter((q) => !isBlank(q))} vocabLabel={vocabLabel} />

      {/* ── Xem lại từng câu ─────────────────────────────────────── */}
      <div className="card" style={section}>
        <div style={label}>Xem lại từng câu</div>
        <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
          {questions.map((q, i) => {
            const ok = isRight(q);
            const c = ok ? GREEN : isBlank(q) ? MUTED : RED;
            return (
              <button
                key={q.id}
                onClick={() => onOpenQuestion(q)}
                title={`Câu ${i + 1}: ${ok ? "đúng" : isBlank(q) ? "bỏ trống" : "sai"}`}
                className="h-10 text-xs font-semibold rounded-lg flex items-center justify-center transition-transform hover:scale-110"
                style={{
                  background: `color-mix(in srgb, ${c} 13%, transparent)`,
                  color: c,
                  border: `1px solid color-mix(in srgb, ${c} 30%, transparent)`,
                }}
              >
                {i + 1}
              </button>
            );
          })}
        </div>
        <p className="text-xs mt-3" style={{ color: MUTED }}>
          Xanh: đúng · Đỏ: sai · Xám: bỏ trống. Bấm số câu để xem giải thích đầy đủ.
        </p>

        {toReview.length > 0 && (
          <div style={{ marginTop: "1.1rem", display: "flex", flexDirection: "column", gap: "0.6rem" }}>
            <div style={{ fontSize: "0.85rem", fontWeight: 700, color: "var(--text-primary)" }}>
              Câu cần xem lại ({toReview.length})
            </div>
            {toReview.map((q) => {
              const idx = questions.indexOf(q) + 1;
              const mine = answers[q.id];
              const diff = q.difficulty ? DIFFICULTY[q.difficulty] : null;
              return (
                <div key={q.id} style={{ background: "var(--bg-secondary)", borderRadius: "var(--radius-md)", padding: "0.8rem 0.9rem", display: "flex", flexDirection: "column", gap: "0.45rem" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                    <b style={{ fontSize: "0.78rem", color: "var(--text-primary)" }}>Câu {idx}</b>
                    {diff && <Chip color={diff.color} bg={diff.bg}>{diff.label}</Chip>}
                    <button onClick={() => onOpenQuestion(q)} style={{ marginLeft: "auto", fontSize: "0.72rem", fontWeight: 600, color: "var(--accent-primary)", background: "none", border: "none", cursor: "pointer" }}>
                      Chi tiết
                    </button>
                  </div>
                  <p style={{ fontSize: "0.88rem", color: "var(--text-primary)", lineHeight: 1.5 }}>{q.question}</p>
                  <ExplanationBlock q={q} userAnswer={mine} />
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

/** Gom từ vựng của các câu làm sai (bỏ trùng), mỗi từ ghi câu đầu tiên gặp. */
function WrongVocab({
  questions,
  wrong,
  vocabLabel,
}: {
  questions: GrammarQuestion[];
  wrong: GrammarQuestion[];
  vocabLabel: string;
}) {
  const rows: { item: SaveItemInput; type: string; qs: number[] }[] = [];
  const byKey = new Map<string, (typeof rows)[number]>();
  for (const q of wrong) {
    const n = questions.indexOf(q) + 1;
    for (const v of q.core_vocabulary ?? []) {
      const word = (v?.word ?? "").trim();
      if (!word || !v.meaning) continue;
      const k = word.toLowerCase();
      const hit = byKey.get(k);
      if (hit) {
        if (!hit.qs.includes(n)) hit.qs.push(n);
        continue;
      }
      const row = {
        item: { word, vi: v.meaning, pos: v.type || undefined, context: q.question, label: joinLabel(vocabLabel, `Câu ${n}`) },
        type: (v.type ?? "").trim(),
        qs: [n],
      };
      byKey.set(k, row);
      rows.push(row);
    }
  }
  if (rows.length === 0) return null;

  return (
    <div className="card" style={section}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap", marginBottom: "0.7rem" }}>
        <div style={{ ...label, marginBottom: 0 }}>Từ vựng ở câu làm sai ({rows.length})</div>
        <SaveAllButton items={rows.map((r) => r.item)} />
      </div>
      <div style={{ marginBottom: "0.7rem" }}>
        <ReviewNowBar deckName="Từ Ngữ pháp" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2" style={{ columnGap: "1.5rem" }}>
        {rows.map((r) => (
          <div
            key={r.item.word}
            style={{ display: "flex", alignItems: "center", gap: 10, padding: "0.6rem 0", borderBottom: "1px solid var(--border)" }}
          >
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: "0.9rem" }}>
                <b style={{ color: "var(--text-primary)" }}>{r.item.word}</b>
                {r.type && <i style={{ marginLeft: 6, fontSize: "0.75rem", color: MUTED }}>{r.type}</i>}
                <span style={{ color: "var(--text-secondary)" }}> — {r.item.vi}</span>
              </div>
              <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 4 }}>
                <SuggestBadge word={r.item.word} reason={`câu ${r.qs.slice(0, 3).join(", ")} làm sai`} />
              </div>
            </div>
            <SaveWordButton item={r.item} size="sm" />
          </div>
        ))}
      </div>
    </div>
  );
}
