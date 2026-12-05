import Link from "next/link";
import type { CSSProperties } from "react";
import { FS } from "@/lib/ui/scale";
import type { WeaknessItem, WeaknessResult } from "@/lib/subskills/weakness";

type Props = {
  result: WeaknessResult | null;
  /** Học viên chưa có gói: hiện bản mờ + mời mở Khoá 0. */
  locked?: boolean;
  /** Trang GV: đổi giọng văn, không hiện CTA cho học viên. */
  teacher?: boolean;
};

const box: CSSProperties = {
  borderRadius: "var(--radius-lg, 12px)", border: "1px solid var(--border)",
  background: "var(--bg-elevated)", boxShadow: "var(--shadow-sm)", padding: "1.1rem 1.2rem",
};
const chip: CSSProperties = {
  fontSize: FS.xs, color: "var(--text-secondary)", background: "var(--bg-secondary)",
  border: "1px solid var(--border)", borderRadius: 999, padding: "1px 8px", whiteSpace: "nowrap",
};

const fmtDate = (d: Date) =>
  d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Asia/Ho_Chi_Minh" });

function Row({ it, i, teacher }: { it: WeaknessItem; i: number; teacher?: boolean }) {
  return (
    <li style={{ display: "flex", gap: "0.8rem", padding: "0.85rem 0", borderTop: i ? "1px solid var(--border)" : "none" }}>
      <span style={{ fontSize: FS.md, fontWeight: 700, color: "var(--accent-primary)", minWidth: "1.3rem" }}>{i + 1}</span>
      <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: "0.3rem" }}>
        <div style={{ display: "flex", gap: "0.5rem", alignItems: "baseline", flexWrap: "wrap" }}>
          <span style={{ fontSize: FS.sm, fontWeight: 700, color: "var(--text-primary)" }}>
            {it.symptom.emoji} {it.symptom.label}
          </span>
          {it.improving && (
            <span style={{ ...chip, color: "#15803d", borderColor: "rgba(34,197,94,0.4)", background: "rgba(34,197,94,0.08)" }}>
              Đang tiến bộ · làm đề để xác nhận
            </span>
          )}
        </div>
        <span style={{ fontSize: FS.xs, color: "var(--text-muted)", lineHeight: 1.5 }}>{it.evidence}</span>
        <span style={{ fontSize: FS.xs, fontWeight: 600, color: "var(--text-secondary)" }}>
          {teacher ? "Nếu khắc phục: " : "Khắc phục được: "}{it.gainText}
        </span>
        <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "center", marginTop: "0.15rem" }}>
          <Link
            href={it.subskill.href}
            style={{
              fontSize: FS.xs, fontWeight: 600, color: "#fff", background: "var(--accent-primary)",
              borderRadius: 8, padding: "5px 12px", textDecoration: "none",
            }}
          >
            {teacher ? "Bài: " : "Luyện: "}{it.subskill.emoji} {it.subskill.title} →
          </Link>
          {it.alt && (
            <Link href={it.alt.href} style={{ fontSize: FS.xs, color: "var(--accent-primary)", textDecoration: "none" }}>
              hoặc {it.alt.title}
            </Link>
          )}
        </div>
      </div>
    </li>
  );
}

const SAMPLE: { label: string; ev: string; gain: string }[] = [
  { label: "❓ Nghe được từ nhưng không bắt được ý câu hỏi", ev: "Part 2 đúng 56% (14/25 câu gần đây)", gain: "≈ +25 điểm" },
  { label: "🧩 Sai ngữ pháp, thì, từ nối", ev: "Part 5 đúng 60% (18/30 câu gần đây)", gain: "≈ +20 điểm" },
  { label: "🔎 Part 7 không biết tìm đáp án ở đâu", ev: "Part 7 đúng 52% (28/54 câu gần đây)", gain: "≈ +30 điểm" },
];

export default function WeaknessPanel({ result, locked, teacher }: Props) {
  const title = teacher ? "Điểm yếu · nên giao gì" : "Bạn đang yếu gì · nên luyện gì";

  if (locked) {
    return (
      <section style={{ ...box, position: "relative", overflow: "hidden", marginBottom: "2rem" }}>
        <h2 style={{ fontSize: FS.md, fontWeight: 700, margin: "0 0 0.5rem", color: "var(--text-primary)" }}>🎯 {title}</h2>
        <ol aria-hidden style={{ listStyle: "none", margin: 0, padding: 0, filter: "blur(5px)", userSelect: "none" }}>
          {SAMPLE.map((s, i) => (
            <li key={i} style={{ padding: "0.6rem 0", borderTop: i ? "1px solid var(--border)" : "none" }}>
              <div style={{ fontSize: FS.sm, fontWeight: 700 }}>{s.label}</div>
              <div style={{ fontSize: FS.xs, color: "var(--text-muted)" }}>{s.ev} · {s.gain}</div>
            </li>
          ))}
        </ol>
        <div
          style={{
            position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center",
            justifyContent: "center", gap: "0.6rem", padding: "1rem", textAlign: "center",
            background: "linear-gradient(180deg, transparent 0%, var(--bg-elevated) 55%)",
          }}
        >
          <p style={{ margin: 0, fontSize: FS.sm, color: "var(--text-primary)", fontWeight: 600, maxWidth: 440 }}>
            Web đọc điểm từng part của bạn, chỉ ra 3–5 chỗ mất điểm nhiều nhất và bài nào chữa đúng chỗ đó.
          </p>
          <Link
            href="/course/khoa-0"
            style={{ fontSize: FS.sm, fontWeight: 700, color: "#fff", background: "var(--accent-primary)", borderRadius: 8, padding: "8px 18px", textDecoration: "none" }}
          >
            Mở bằng Khoá 0 — từ 29.000đ/tháng
          </Link>
        </div>
      </section>
    );
  }

  if (!result || result.state === "empty") {
    return (
      <section style={{ ...box, marginBottom: "2rem" }}>
        <h2 style={{ fontSize: FS.md, fontWeight: 700, margin: "0 0 0.4rem", color: "var(--text-primary)" }}>🎯 {title}</h2>
        <p style={{ margin: "0 0 0.75rem", fontSize: FS.sm, color: "var(--text-secondary)", lineHeight: 1.6 }}>
          {teacher
            ? "Học viên chưa có kết quả full test, luyện part hay bài Speaking/Writing được chấm trong 6 tháng gần đây."
            : "Chưa có dữ liệu để chẩn đoán. Làm một đề full test Listening & Reading (khoảng 2 tiếng) — web sẽ chỉ ra bạn đang mất điểm ở đâu và nên luyện gì."}
        </p>
        {!teacher && (
          <Link
            href="/skills/full-tests"
            style={{ fontSize: FS.sm, fontWeight: 700, color: "#fff", background: "var(--accent-primary)", borderRadius: 8, padding: "7px 16px", textDecoration: "none", display: "inline-block" }}
          >
            Làm full test →
          </Link>
        )}
      </section>
    );
  }

  const sources = [result.usedLr && "full test / luyện part", result.usedSw && "bài Speaking/Writing đã chấm"].filter(Boolean).join(" và ");
  return (
    <section style={{ ...box, marginBottom: "2rem" }}>
      <h2 style={{ fontSize: FS.md, fontWeight: 700, margin: 0, color: "var(--text-primary)" }}>🎯 {title}</h2>
      {result.items.length === 0 ? (
        <p style={{ margin: "0.5rem 0 0", fontSize: FS.sm, color: "var(--text-secondary)" }}>
          Các part đang đều nhau, chưa có chỗ nào tụt hẳn. Giữ nhịp luyện đề để giữ phong độ.
        </p>
      ) : (
        <ol style={{ listStyle: "none", margin: "0.4rem 0 0", padding: 0 }}>
          {result.items.map((it, i) => <Row key={it.key} it={it} i={i} teacher={teacher} />)}
        </ol>
      )}
      <p style={{ margin: "0.6rem 0 0", fontSize: FS.xs, color: "var(--text-muted)", lineHeight: 1.5 }}>
        Dựa trên {sources} trong 6 tháng, 30 ngày gần nhất tính nặng nhất · lần đo gần nhất {fmtDate(result.lastMeasured)}.
        Mức tăng là ước lượng.
      </p>
    </section>
  );
}
