import Link from "next/link";
import type { CSSProperties } from "react";
import { ArrowRight } from "lucide-react";
import { FS } from "@/lib/ui/scale";
import type { SkillFamily } from "@/lib/subskills/registry";
import type { WeaknessBar, WeaknessItem, WeaknessResult } from "@/lib/subskills/weakness";
import { SkillTag, skillColor, skillTint } from "./SkillTag";

type Props = {
  result: WeaknessResult | null;
  /** Học viên chưa có gói: hiện bản mờ + mời mở Khoá 0. */
  locked?: boolean;
  /** Trang GV: đổi giọng văn, không hiện CTA cho học viên. */
  teacher?: boolean;
};

const box: CSSProperties = {
  borderRadius: 12, border: "1px solid var(--border)", background: "var(--bg-primary)",
  boxShadow: "var(--shadow-sm)", padding: "1.1rem 1.2rem", marginBottom: "2rem",
};
const h2: CSSProperties = { fontSize: FS.md, fontWeight: 700, margin: 0, color: "var(--text-primary)" };
const sub: CSSProperties = { margin: "0.2rem 0 0", fontSize: FS.xs, color: "var(--text-muted)", lineHeight: 1.5 };
const btn: CSSProperties = {
  display: "inline-flex", alignItems: "center", gap: 6, fontSize: FS.xs, fontWeight: 600, color: "#fff",
  background: "var(--accent-primary)", borderRadius: 8, padding: "6px 12px", textDecoration: "none",
};

const fmtDate = (d: Date) =>
  d.toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Asia/Ho_Chi_Minh" });
const pct = (x: number) => `${Math.round(x * 100)}%`;

/** Thanh tỉ lệ đúng; vạch dọc là mặt bằng của chính học viên. */
function Bar({ bar, family }: { bar: WeaknessBar; family: SkillFamily }) {
  const v = Math.max(0, Math.min(1, bar.value));
  const a = Math.max(0, Math.min(1, bar.avg));
  return (
    <div style={{ display: "grid", gridTemplateColumns: "4.2rem 1fr 2.6rem", alignItems: "center", gap: "0.6rem" }}>
      <span style={{ fontSize: FS.xs, color: "var(--text-secondary)", whiteSpace: "nowrap" }}>{bar.label}</span>
      <div
        role="img"
        aria-label={`${bar.label}: ${pct(v)}, mặt bằng của bạn ${pct(a)}`}
        style={{ position: "relative", height: 8, borderRadius: 999, background: `color-mix(in srgb, ${skillColor(family)} 20%, transparent)` }}
      >
        <div style={{ width: `${v * 100}%`, height: "100%", borderRadius: 999, background: skillColor(family) }} />
        <div style={{ position: "absolute", top: -3, bottom: -3, left: `calc(${a * 100}% - 1px)`, width: 2, borderRadius: 1, background: "var(--text-primary)" }} />
      </div>
      <span style={{ fontSize: FS.xs, fontWeight: 700, color: "var(--text-primary)", textAlign: "right", fontVariantNumeric: "tabular-nums" }}>
        {pct(v)}
      </span>
    </div>
  );
}

function Row({ it, i, teacher }: { it: WeaknessItem; i: number; teacher?: boolean }) {
  // L&R: tên part đã nằm ở nhãn thanh; S&W: ghi rõ phần thi.
  const tag = it.key.startsWith("sw:") ? it.bars[0]?.label : undefined;
  const detail = it.bars.map((b) => (it.bars.length > 1 ? `${b.label}: ${b.detail}` : b.detail)).join(" · ");
  return (
    <li
      style={{
        display: "flex", gap: "0.85rem", padding: "0.9rem 1rem", borderRadius: 10, background: skillTint(it.family, 8),
        border: `1px solid ${skillTint(it.family, 24)}`, borderLeft: `4px solid ${skillColor(it.family)}`,
      }}
    >
      <span
        aria-hidden
        style={{
          flexShrink: 0, width: 24, height: 24, borderRadius: 999, background: skillColor(it.family), display: "grid",
          placeItems: "center", fontSize: FS.xs, fontWeight: 700, color: "var(--skill-on)",
        }}
      >
        {i + 1}
      </span>
      <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: "0.45rem" }}>
        <div style={{ display: "flex", justifyContent: "space-between", gap: "0.5rem", alignItems: "center", flexWrap: "wrap" }}>
          <SkillTag family={it.family} detail={tag} />
          <span
            style={{
              fontSize: FS.xs, fontWeight: 700, whiteSpace: "nowrap", padding: "3px 10px", borderRadius: 999,
              color: skillColor(it.family), background: "var(--bg-primary)", border: `1.5px solid ${skillColor(it.family)}`,
            }}
          >
            {it.gainText.replace(/ điểm .*/, " điểm")}
          </span>
        </div>
        <span style={{ fontSize: FS.sm, fontWeight: 700, color: "var(--text-primary)" }}>{it.symptom.label}</span>
        <div style={{ display: "flex", flexDirection: "column", gap: "0.35rem" }}>
          {it.bars.map((b) => <Bar key={b.label} bar={b} family={it.family} />)}
        </div>
        <span style={{ fontSize: FS.xs, color: "var(--text-secondary)" }}>
          Gần đây đúng {detail}
          {it.improving && <span style={{ color: "var(--skill-reading)", fontWeight: 600 }}> · đang tiến bộ, làm đề để xác nhận</span>}
        </span>
        <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", alignItems: "center", marginTop: "0.1rem" }}>
          <Link href={it.subskill.href} style={{ ...btn, background: skillColor(it.family), color: "var(--skill-on)" }}>
            {teacher ? "Bài:" : "Luyện"} {it.subskill.title} <ArrowRight size={14} aria-hidden />
          </Link>
          {it.alt && (
            <Link href={it.alt.href} style={{ fontSize: FS.xs, fontWeight: 600, color: skillColor(it.family), textDecoration: "none" }}>
              hoặc {it.alt.title}
            </Link>
          )}
        </div>
      </div>
    </li>
  );
}

const SAMPLE: WeaknessBar[][] = [
  [{ label: "Part 3", value: 0.56, avg: 0.68, detail: "" }, { label: "Part 4", value: 0.52, avg: 0.68, detail: "" }],
  [{ label: "Part 5", value: 0.6, avg: 0.68, detail: "" }],
  [{ label: "Part 7", value: 0.5, avg: 0.68, detail: "" }],
];
const SAMPLE_FAMILY: SkillFamily[] = ["listening", "reading", "reading"];

export default function WeaknessPanel({ result, locked, teacher }: Props) {
  const title = teacher ? "Điểm yếu · nên giao gì" : "Bạn đang yếu gì · nên luyện gì";

  if (locked) {
    return (
      <section style={{ ...box, position: "relative", overflow: "hidden" }}>
        <h2 style={h2}>{title}</h2>
        <div aria-hidden style={{ filter: "blur(4px)", userSelect: "none", display: "flex", flexDirection: "column", gap: "0.9rem", marginTop: "0.9rem" }}>
          {SAMPLE.map((bars, i) => (
            <div key={i} style={{ display: "flex", flexDirection: "column", gap: "0.35rem" }}>
              {bars.map((b) => <Bar key={b.label} bar={b} family={SAMPLE_FAMILY[i]} />)}
            </div>
          ))}
        </div>
        <div
          style={{
            position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center",
            justifyContent: "center", gap: "0.6rem", padding: "1rem", textAlign: "center",
            background: "linear-gradient(180deg, transparent 0%, var(--bg-primary) 60%)",
          }}
        >
          <p style={{ margin: 0, fontSize: FS.sm, color: "var(--text-primary)", fontWeight: 600, maxWidth: 440 }}>
            Web đọc điểm từng part của bạn, chỉ ra 3–5 chỗ mất điểm nhiều nhất và bài nào chữa đúng chỗ đó.
          </p>
          <Link href="/course/khoa-0" style={{ ...btn, fontSize: FS.sm, padding: "8px 18px" }}>
            Mở bằng Khoá 0 — từ 29.000đ/tháng
          </Link>
        </div>
      </section>
    );
  }

  if (!result || result.state === "empty") {
    return (
      <section style={box}>
        <h2 style={h2}>{title}</h2>
        <p style={{ ...sub, fontSize: FS.sm, color: "var(--text-secondary)", margin: "0.4rem 0 0.8rem" }}>
          {teacher
            ? "Học viên chưa có kết quả full test, luyện part hay bài Speaking/Writing được chấm trong 6 tháng gần đây."
            : "Chưa có dữ liệu để chẩn đoán. Làm một đề full test Listening & Reading (khoảng 2 tiếng) — web sẽ chỉ ra bạn đang mất điểm ở đâu và nên luyện gì."}
        </p>
        {!teacher && (
          <Link href="/skills/full-tests" style={{ ...btn, fontSize: FS.sm, padding: "7px 16px" }}>
            Làm full test <ArrowRight size={14} aria-hidden />
          </Link>
        )}
      </section>
    );
  }

  const sources = [result.usedLr && "full test, luyện part", result.usedSw && "bài Speaking/Writing đã chấm"].filter(Boolean).join(" và ");
  return (
    <section style={box}>
      <h2 style={h2}>{title}</h2>
      <p style={sub}>
        Thanh màu là tỉ lệ đúng; vạch dọc là mức trung bình của chính {teacher ? "học viên" : "bạn"} ở mọi part. Số bên phải là điểm ước tính lấy lại được.
      </p>
      {result.items.length === 0 ? (
        <p style={{ margin: "0.75rem 0 0", fontSize: FS.sm, color: "var(--text-secondary)" }}>
          Các part đang đều nhau, chưa có chỗ nào tụt hẳn. Giữ nhịp luyện đề để giữ phong độ.
        </p>
      ) : (
        <ol style={{ listStyle: "none", margin: "0.85rem 0 0", padding: 0, display: "flex", flexDirection: "column", gap: "0.6rem" }}>
          {result.items.map((it, i) => <Row key={it.key} it={it} i={i} teacher={teacher} />)}
        </ol>
      )}
      <p style={{ ...sub, marginTop: "0.75rem" }}>
        Dựa trên {sources} trong 6 tháng, 30 ngày gần nhất tính nặng nhất · lần đo gần nhất {fmtDate(result.lastMeasured)}.
      </p>
    </section>
  );
}
