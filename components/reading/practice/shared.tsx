"use client";

/**
 * Khung dùng chung cho màn luyện bài lẻ (/reading-practice/[type]/[id]) và màn
 * thi thử theo set (/reading-practice/set/[level]): bài đọc HTML, thẻ câu hỏi
 * (4 lựa chọn, tô đúng/sai, giải thích, lưu từ vựng), các hàm phụ.
 * Thẻ câu hỏi cần nằm trong <VocabSaveProvider>.
 */
import type React from "react";
import { InBookBadge, SaveWordButton, SuggestBadge } from "@/components/vocab/save/VocabSave";
import { joinLabel } from "@/lib/vocab/save-source";
import type { SaveItemInput } from "@/lib/vocab/save-client";

export type PracticeQuestion = {
  id: string;
  text: string;
  options: { A: string; B: string; C: string; D: string };
  correct: string;
  explanation: string;
};

export type PracticePassage = {
  id: string;
  type: string;
  category: string | null;
  orderIndex: number;
  texts: string[];
  questions: PracticeQuestion[];
};

export const TYPE_LABEL: Record<string, string> = { single: "Đoạn đơn", double: "Đoạn đôi", triple: "Đoạn ba" };

/** Tên bài đọc: chữ in đậm đầu tiên, không có thì dòng đầu — để nhãn nguồn dễ nhận ra. */
export function passageTitle(texts: string[]): string {
  const html = texts[0] ?? "";
  const bold = html.match(/<b>(.*?)<\/b>/i)?.[1];
  const raw = (bold ?? html.split(/<br\s*\/?>/i)[0] ?? "").replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&");
  const t = raw.replace(/\s+/g, " ").trim();
  return t.length > 48 ? `${t.slice(0, 46).trim()}…` : t;
}

// Nhịp thi thật Part 7: 54 câu / ~55 phút → 1 phút mỗi câu
export const SECONDS_PER_QUESTION = 60;

export function formatClock(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60);
  const sec = totalSeconds % 60;
  return `${m}:${String(sec).padStart(2, "0")}`;
}

// ─── Explanation renderer ────────────────────────────────────────────────────
export function renderExplanation(raw: string): string {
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

export const navBtnStyle: React.CSSProperties = {
  padding: "7px 14px",
  border: "1px solid #d1d5db",
  background: "#ffffff",
  color: "#374151",
  cursor: "pointer",
  borderRadius: 4,
  fontWeight: "bold",
  fontSize: "0.85rem",
};

export const fontBtnStyle: React.CSSProperties = {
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

/** Từ vựng của một câu (field tu_vung trong explanation JSON), để lưu vào sổ ghi rõ "Câu N" */
export function questionVocab(q: PracticeQuestion, vocabLabel: string, qi: number): SaveItemInput[] {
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
}

export function PassageTexts({ texts, fontSize }: { texts: string[]; fontSize: number }) {
  return (
    <>
      {texts.map((html, i) => (
        <div
          key={i}
          style={{
            background: "#f9fafb",
            border: "1px solid #e5e7eb",
            padding: "16px 18px",
            marginBottom: i < texts.length - 1 ? 14 : 0,
            borderRadius: 6,
            lineHeight: 1.75,
            fontSize: fontSize,
            color: "#111827",
          }}
          dangerouslySetInnerHTML={{ __html: html }}
        />
      ))}
    </>
  );
}

export function QuestionCard({
  q,
  number,
  selected: chosen,
  submitted,
  active,
  onSelect,
  vocab,
}: {
  q: PracticeQuestion;
  /** Số hiển thị "Question N" */
  number: number;
  selected: string | undefined;
  submitted: boolean;
  active: boolean;
  onSelect: (opt: string) => void;
  vocab: SaveItemInput[];
}) {
  return (
    <div
      id={`q-${number - 1}`}
      style={{
        background: "#ffffff",
        padding: "16px",
        marginBottom: 12,
        borderRadius: 6,
        border: `1px solid ${active && !submitted ? "#0D3361" : "#e5e7eb"}`,
        boxShadow:
          active && !submitted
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
          Question {number}:
        </span>
        {q.text}
      </div>

      {(["A", "B", "C", "D"] as const).map((opt) => {
        const selected = chosen === opt;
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
            onClick={() => onSelect(opt)}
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
      {submitted && vocab.length > 0 && (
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
          {vocab.map((v) => (
            <div key={v.word} style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <span style={{ flex: "1 1 180px", minWidth: 0 }}>
                <b style={{ color: "#111827" }}>{v.word}</b>
                {v.vi ? `: ${v.vi}` : ""}
              </span>
              {chosen !== q.correct && <SuggestBadge word={v.word} reason="câu làm sai" />}
              <InBookBadge word={v.word} />
              <SaveWordButton item={v} size="sm" />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
