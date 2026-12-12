import { Lightbulb } from "lucide-react";
import type { ReactNode } from "react";
import type { GrammarQuestion } from "@/lib/grammar/types";
import { OPTION_KEYS, grammarNote, parseExplanation, type OptionKey } from "@/lib/grammar/explanation";

const GREEN = "var(--accent-green)";
const RED = "var(--accent-red)";

/** "**x**" → <strong> mà không cần dangerouslySetInnerHTML */
function md(text: string): ReactNode {
  const parts = text.split(/\*\*(.+?)\*\*/g);
  return parts.map((p, i) => (i % 2 ? <strong key={i}>{p}</strong> : p));
}

interface Props {
  q: GrammarQuestion;
  /** Đáp án người học chọn; "" hoặc undefined = bỏ trống / không rõ */
  userAnswer?: string;
  /** Luôn hiện đủ 4 đáp án (popup). Mặc định: ẩn đáp án không có lời giải thích riêng. */
  showAllOptions?: boolean;
}

/**
 * Giải thích theo từng đáp án: đúng (xanh) → bạn chọn (đỏ) → còn lại (xám).
 * Câu không tách được thì hiện đáp án đúng / bạn chọn + nguyên đoạn giải thích như cũ.
 */
export default function ExplanationBlock({ q, userAnswer, showAllOptions }: Props) {
  const parsed = parseExplanation(q);
  const note = grammarNote(q);
  const correct = q.correct_answer as OptionKey;
  const mine = userAnswer && userAnswer !== correct ? (userAnswer as OptionKey) : null;

  const order: OptionKey[] = [correct, ...(mine ? [mine] : []), ...OPTION_KEYS.filter((k) => k !== correct && k !== mine)];
  const rows = order.filter(
    (k) => q.options[k] && (k === correct || k === mine || showAllOptions || parsed?.byOption[k]?.text),
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
      {note && (
        <div
          style={{
            display: "flex",
            gap: "0.45rem",
            alignItems: "flex-start",
            fontSize: "0.78rem",
            lineHeight: 1.5,
            color: "var(--text-primary)",
            background: "color-mix(in srgb, var(--accent-primary) 8%, transparent)",
            borderRadius: "var(--radius-sm)",
            padding: "0.45rem 0.6rem",
          }}
        >
          <Lightbulb size={14} style={{ color: "var(--accent-primary)", flexShrink: 0, marginTop: 2 }} aria-hidden />
          <span>
            <b style={{ color: "var(--accent-primary)" }}>Kiến thức: </b>
            {md(note)}
          </span>
        </div>
      )}

      {parsed?.intro && (
        <p style={{ fontSize: "0.8rem", lineHeight: 1.55, color: "var(--text-secondary)", margin: 0 }}>{md(parsed.intro)}</p>
      )}

      <div style={{ display: "flex", flexDirection: "column", gap: "0.35rem" }}>
        {rows.map((k) => {
          const isCorrect = k === correct;
          const isMine = k === mine;
          const c = isCorrect ? GREEN : isMine ? RED : "var(--text-muted)";
          const reason = parsed?.byOption[k];
          return (
            <div
              key={k}
              style={{
                borderRadius: "var(--radius-sm)",
                padding: "0.45rem 0.6rem",
                background: isCorrect || isMine ? `color-mix(in srgb, ${c} 9%, transparent)` : "var(--bg-elevated)",
                border: `1px solid ${isCorrect || isMine ? `color-mix(in srgb, ${c} 28%, transparent)` : "var(--border)"}`,
              }}
            >
              <div style={{ display: "flex", alignItems: "baseline", gap: "0.4rem", flexWrap: "wrap", fontSize: "0.82rem" }}>
                <span style={{ color: c, fontWeight: 800, width: "1em", flexShrink: 0 }} aria-hidden>
                  {isCorrect ? "✓" : isMine ? "✗" : "·"}
                </span>
                <b style={{ color: isCorrect || isMine ? c : "var(--text-secondary)" }}>
                  {k}. {q.options[k]}
                </b>
                {reason?.gloss && <span style={{ color: "var(--text-muted)", fontSize: "0.76rem" }}>({reason.gloss})</span>}
                {isMine && (
                  <span style={{ marginLeft: "auto", fontSize: "0.66rem", fontWeight: 700, color: RED }}>Bạn chọn</span>
                )}
                {isCorrect && (
                  <span style={{ marginLeft: "auto", fontSize: "0.66rem", fontWeight: 700, color: GREEN }}>Đáp án đúng</span>
                )}
              </div>
              {reason?.text && (
                <p style={{ fontSize: "0.8rem", lineHeight: 1.55, color: "var(--text-secondary)", margin: "0.2rem 0 0 1.4em" }}>
                  {md(reason.text)}
                </p>
              )}
            </div>
          );
        })}
      </div>

      {!parsed && q.explanation_reason && (
        <p style={{ fontSize: "0.8rem", lineHeight: 1.55, color: "var(--text-secondary)", margin: 0 }}>
          {md(q.explanation_reason)}
        </p>
      )}

      {q.translation && (
        <p style={{ fontSize: "0.76rem", color: "var(--text-muted)", fontStyle: "italic", margin: 0 }}>{q.translation}</p>
      )}
    </div>
  );
}
