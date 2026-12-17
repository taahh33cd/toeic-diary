import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { BookOpen, ChevronRight, Headphones, Lightbulb, Mic, PenLine, Play, Target, type LucideIcon } from "lucide-react";
import { FS } from "@/lib/ui/scale";
import { CountUp } from "@/components/reading/CountUp";
import { WEAK_PCT, type FullStrip, type PartStat, type SkillStat, type SkillsDashboard, type SwUnit } from "@/lib/skills/dashboard";

// ── Dùng chung (Overview + Progress) ────────────────────────────────────────

const ACCENT = "var(--skills-accent)";

/** Thẻ hiện dần; `i` = thứ tự để so le */
export const reveal = (i: number): { className: string; style: CSSProperties } => ({
  className: "rd-in",
  style: { animationDelay: `${60 + i * 70}ms` },
});

export const cardStyle: CSSProperties = {
  background: "var(--bg-primary)",
  border: "1px solid var(--border)",
  borderRadius: 14,
  boxShadow: "var(--shadow-sm)",
  padding: "1rem 1.1rem",
  display: "flex",
  flexDirection: "column",
  gap: "0.6rem",
  minWidth: 0,
};
export const h3: CSSProperties = { margin: 0, fontSize: FS.sm, fontWeight: 700, color: "var(--text-primary)" };
export const muted: CSSProperties = { margin: 0, fontSize: FS.xs, color: "var(--text-muted)" };

export function Card({ i, children, style, className = "" }: { i: number; children: ReactNode; style?: CSSProperties; className?: string }) {
  const r = reveal(i);
  return (
    <section className={`${r.className} ${className}`} style={{ ...cardStyle, ...r.style, ...style }}>
      {children}
    </section>
  );
}

export function Bar({ pct, color = ACCENT, height = 8 }: { pct: number | null; color?: string; height?: number }) {
  if (pct == null) {
    return <div style={{ height, borderRadius: 999, border: "1px dashed var(--border)" }} />;
  }
  return (
    <div style={{ height, borderRadius: 999, background: "var(--bg-elevated)", overflow: "hidden" }}>
      <div className="rd-bar" style={{ width: `${Math.max(0, Math.min(100, pct))}%`, height: "100%", borderRadius: 999, background: color }} />
    </div>
  );
}

export const barColor = (pct: number | null) => (pct != null && pct < WEAK_PCT ? "var(--skills-weak)" : ACCENT);

/** Ô số ở đầu trang: một con số + một nhãn ngắn. */
export function Kpis({ items }: { items: { label: string; value: number | null; prefix?: string; suffix?: string; color?: string }[] }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))", gap: 10 }}>
      {items.map(({ label, value, prefix, suffix, color }) => (
        <div key={label} style={{ background: "var(--bg-secondary)", border: "1px solid var(--border)", borderRadius: 12, padding: "0.6rem 0.9rem", minWidth: 0 }}>
          <div style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>{label}</div>
          <div style={{ fontSize: FS.lg, fontWeight: 800, color: color ?? "var(--text-primary)", lineHeight: 1.2, whiteSpace: "nowrap" }}>
            {value == null ? "–" : <>{prefix}<CountUp to={value} />{suffix}</>}
          </div>
        </div>
      ))}
    </div>
  );
}

/** P1–P7: thanh + %; Part yếu tô vàng, chưa có dữ liệu viền nét đứt. */
export function PartBars({ parts, showDelta = false, hideEmpty = false }: { parts: PartStat[]; showDelta?: boolean; hideEmpty?: boolean }) {
  const rows = hideEmpty ? parts.filter((p) => p.pct30 != null) : parts;
  return (
    <div style={{ display: "grid", gridTemplateColumns: showDelta ? "26px 1fr 38px 32px" : "26px 1fr 38px", gap: "7px 10px", alignItems: "center", fontSize: FS.xs }}>
      {rows.map((p) => (
        <div key={p.part} style={{ display: "contents" }}>
          <span style={{ color: "var(--text-secondary)", fontWeight: 600 }}>P{p.part}</span>
          <div title={p.pct30 == null ? "Chưa có dữ liệu 30 ngày" : `${p.n} câu · 30 ngày`}>
            <Bar pct={p.pct30} color={barColor(p.pct30)} />
          </div>
          <span style={{ color: "var(--text-primary)", fontVariantNumeric: "tabular-nums", textAlign: "right" }}>{p.pct30 == null ? "–" : `${p.pct30}%`}</span>
          {showDelta && <Delta v={p.delta} />}
        </div>
      ))}
    </div>
  );
}

function Delta({ v }: { v: number | null }) {
  if (v == null || v === 0) return <span style={{ color: "var(--text-muted)", textAlign: "right" }}>–</span>;
  return (
    <span style={{ color: v > 0 ? "var(--accent-green)" : "var(--accent-red)", fontWeight: 700, textAlign: "right", fontVariantNumeric: "tabular-nums" }}>
      {v > 0 ? "↑" : "↓"}{Math.abs(v)}
    </span>
  );
}

const primaryBtn: CSSProperties = {
  display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6,
  background: ACCENT, color: "#fff", fontSize: FS.sm, fontWeight: 700,
  padding: "0.6rem 1rem", borderRadius: 10, textDecoration: "none",
};

// ── Overview (bố cục B) ─────────────────────────────────────────────────────

/** "7 ngày trước" — trang render ở server mỗi lần mở nên tính theo giờ hiện tại. */
function ago(iso: string): string {
  const m = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60_000));
  if (m < 2) return "vừa xong";
  if (m < 60) return `${m} phút trước`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} giờ trước`;
  return `${Math.round(h / 24)} ngày trước`;
}

function ResumeCard({ d }: { d: SkillsDashboard }) {
  const { resume, suggest } = d;
  const s0 = d.full[0];
  let label = "Bắt đầu";
  let title: string;
  let line: string | null = null;
  let href: string;
  let pct: number | null = null;
  let cta = "Bắt đầu";
  if (resume) {
    label = "Làm tiếp";
    title = resume.title;
    line = `Đã làm ${resume.answered}/${resume.total} câu · lưu ${ago(resume.at)}`;
    pct = Math.round((100 * resume.answered) / Math.max(1, resume.total));
    href = resume.href;
    cta = "Làm tiếp";
  } else if (suggest) {
    label = "Nên luyện";
    title = `Part ${suggest.part} · ${suggest.pct}% đúng`;
    line = `Còn ${suggest.remaining} đề chưa làm`;
    href = suggest.href;
    cta = "Luyện ngay";
  } else if (d.kpi.submitted > 0 && s0?.next) {
    title = `Full Test · ${s0.title} · Test ${s0.next}`;
    line = "Thi thử trọn đề 200 câu";
    href = s0.tests[s0.next - 1].href;
  } else {
    title = "Listening · Part 1";
    line = "Bắt đầu từ phần dễ nhất của đề thi";
    href = "/skills/listening/part1";
  }
  return (
    <Card i={1} className="sk-resume" style={{ border: `1.5px solid ${ACCENT}`, background: "linear-gradient(160deg, var(--skills-accent-soft), var(--bg-primary) 65%)" }}>
      <span style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: "0.72rem", fontWeight: 800, letterSpacing: "0.06em", textTransform: "uppercase", color: ACCENT }}>
        <Play size={13} aria-hidden /> {label}
      </span>
      <span style={{ fontSize: FS.md, fontWeight: 700, color: "var(--text-primary)", lineHeight: 1.3 }}>{title}</span>
      {line && <span style={muted}>{line}</span>}
      {pct != null && <Bar pct={pct} />}
      <Link href={href} className="rd-btn" style={{ ...primaryBtn, marginTop: 4 }}>
        {cta}
      </Link>
      {resume && suggest && (
        <Link href={suggest.href} style={{ display: "flex", alignItems: "flex-start", gap: 7, fontSize: FS.xs, color: "var(--text-secondary)", textDecoration: "none", marginTop: 4, paddingTop: 10, borderTop: "1px solid var(--border)", lineHeight: 1.5 }}>
          <Lightbulb size={15} color="var(--skills-warn)" style={{ flexShrink: 0, marginTop: 2 }} aria-hidden />
          <span>
            Nên luyện: <strong style={{ color: "var(--text-primary)" }}>Part {suggest.part} · {suggest.pct}%</strong>, còn {suggest.remaining} đề chưa làm
          </span>
        </Link>
      )}
    </Card>
  );
}

type ChipTone = "ok" | "weak" | "pending" | "empty";
const CHIP: Record<ChipTone, CSSProperties> = {
  ok: { background: "var(--skills-accent-soft)", color: ACCENT },
  weak: { background: "color-mix(in srgb, var(--skills-weak) 18%, transparent)", color: "var(--skills-warn)" },
  pending: { background: "color-mix(in srgb, var(--skills-weak) 18%, transparent)", color: "var(--skills-warn)" },
  empty: { background: "var(--bg-elevated)", color: "var(--text-muted)" },
};

function Chip({ text, tone, title }: { text: string; tone: ChipTone; title?: string }) {
  return (
    <span title={title} style={{ ...CHIP[tone], display: "inline-block", padding: "3px 8px", borderRadius: 7, fontSize: "0.74rem", fontWeight: 700, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>
      {text}
    </span>
  );
}

function partChips(parts: PartStat[], from: number, to: number) {
  return parts
    .filter((p) => p.part >= from && p.part <= to)
    .map((p) => (
      <Chip
        key={p.part}
        text={`P${p.part} ${p.pct30 == null ? "–" : `${p.pct30}%`}`}
        tone={p.pct30 == null ? "empty" : p.pct30 < WEAK_PCT ? "weak" : "ok"}
        title={p.pct30 == null ? "Chưa có dữ liệu 30 ngày" : `${p.n} câu · 30 ngày`}
      />
    ));
}

function unitChips(units: SwUnit[]) {
  return units.map((u) => {
    const short = u.unit.toUpperCase();
    if (u.value == null) return <Chip key={u.unit} text={short} tone="empty" title="Chưa có bài" />;
    const isBand = /^\d+$/.test(u.value);
    return <Chip key={u.unit} text={isBand ? `${short} · ${u.value}` : `${short} ${u.value}`} tone={u.tone === "pending" ? "pending" : "ok"} title={isBand ? `Band ${u.value}` : undefined} />;
  });
}

const SKILL_META: { key: keyof SkillsDashboard["skills"]; label: string; Icon: LucideIcon }[] = [
  { key: "listening", label: "Listening", Icon: Headphones },
  { key: "reading", label: "Reading", Icon: BookOpen },
  { key: "speaking", label: "Speaking", Icon: Mic },
  { key: "writing", label: "Writing", Icon: PenLine },
];

function skillDesc(key: string, s: SkillStat): string {
  if (key === "listening") return `Part 1-4 · ${s.total} đề`;
  if (key === "reading") return "Part 5-7";
  if (key === "speaking") return `11 câu · ${s.total} đề`;
  return `8 câu · ${s.total} bộ`;
}

function skillLine(key: string, s: SkillStat): ReactNode {
  if (key === "listening") return s.done ? `${s.done}/${s.total} đề · đúng ${s.pct ?? "–"}%` : "Chưa làm đề nào";
  if (key === "reading") return s.done ? `${s.done} đề Full Test · đúng ${s.pct ?? "–"}%` : "Chưa có dữ liệu";
  if (!s.done) return "Chưa nộp bài";
  return (
    <>
      {s.done} bài
      {s.pending > 0 ? <span style={{ color: "var(--skills-warn)", fontWeight: 700 }}> · {s.pending} chờ chấm</span> : s.band != null ? ` · band TB ${s.band}` : ""}
    </>
  );
}

function SkillRows({ d }: { d: SkillsDashboard }) {
  const chips: Record<string, ReactNode> = {
    listening: partChips(d.parts, 1, 4),
    reading: partChips(d.parts, 5, 7),
    speaking: unitChips(d.swUnits.speaking),
    writing: unitChips(d.swUnits.writing),
  };
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      {SKILL_META.map(({ key, label, Icon }, k) => {
        const s = d.skills[key];
        const r = reveal(2 + k);
        return (
          <Link key={key} href={`/skills/${key}`} className={`${r.className} rd-tile sk-row`} style={{ ...cardStyle, ...r.style, display: undefined, textDecoration: "none", padding: "0.9rem 1.1rem" }}>
            <span style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
              <span style={{ display: "grid", placeItems: "center", width: 36, height: 36, borderRadius: 10, background: "var(--skills-accent-soft)", color: ACCENT, flexShrink: 0 }}>
                <Icon size={18} aria-hidden />
              </span>
              <span style={{ minWidth: 0 }}>
                <span style={{ display: "block", fontSize: FS.md, fontWeight: 700, color: "var(--text-primary)" }}>{label}</span>
                <span style={{ display: "block", fontSize: "0.76rem", color: "var(--text-muted)" }}>{skillDesc(key, s)}</span>
              </span>
            </span>
            <span style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>{chips[key]}</span>
            <span style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <Bar pct={s.total ? Math.round((100 * s.done) / s.total) : 0} height={7} />
              <span style={{ fontSize: "0.78rem", color: "var(--text-secondary)", fontVariantNumeric: "tabular-nums" }}>{skillLine(key, s)}</span>
            </span>
            <ChevronRight className="sk-arrow" size={18} color="var(--text-muted)" aria-hidden />
          </Link>
        );
      })}
    </div>
  );
}

function FullStripRow({ s }: { s: FullStrip }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8 }}>
        <span style={{ ...h3, display: "inline-flex", alignItems: "center", gap: 7 }}>
          <Target size={16} color="var(--skills-accent)" aria-hidden /> Full Test · {s.title}
        </span>
        <span style={muted}>{s.done}/{s.total} đề</span>
      </div>
      <div className="sk-ft">
        {s.tests.map((t) => {
          const isNext = t.n === s.next;
          const look: CSSProperties = t.done
            ? { background: "var(--skills-accent-soft)", color: ACCENT }
            : isNext
            ? { border: `1.5px solid ${ACCENT}`, color: ACCENT }
            : { background: "var(--bg-elevated)", color: "var(--text-muted)" };
          const value = t.best != null ? String(t.best) : t.done ? "✓" : isNext ? (t.inProgress ? "Làm tiếp" : "Làm") : "–";
          const tip = t.best != null ? `Test ${t.n} · ${t.best} điểm` : t.done ? `Test ${t.n} · đã làm (chưa đủ 7 part)` : t.inProgress ? `Test ${t.n} · đang làm` : `Test ${t.n} · chưa làm`;
          return (
            <Link key={t.n} href={t.href} title={tip} aria-label={tip} className="rd-tile" style={{ ...look, borderRadius: 9, padding: "6px 2px", display: "flex", flexDirection: "column", alignItems: "center", gap: 1, textDecoration: "none" }}>
              <span style={{ fontSize: "0.66rem", opacity: 0.8 }}>Test {t.n}</span>
              <span style={{ fontSize: FS.xs, fontWeight: 800, fontVariantNumeric: "tabular-nums" }}>{value}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export function SkillsOverview({ d, displayName }: { d: SkillsDashboard; displayName: string }) {
  const hero = reveal(0);
  return (
    <main style={{ maxWidth: 1280, margin: "0 auto", width: "100%", padding: "clamp(1.25rem, 3vw, 2rem) clamp(1rem, 3vw, 1.75rem) 3.5rem", boxSizing: "border-box" }}>
      <section className={hero.className} style={{ ...hero.style, display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: "1.25rem", flexWrap: "wrap", marginBottom: "1.5rem" }}>
        <div style={{ minWidth: 0, flex: "1 1 300px" }}>
          <p style={{ margin: 0, fontSize: "0.7rem", fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: ACCENT }}>Luyện đề · 4 kỹ năng</p>
          <h1 style={{ margin: "0.25rem 0 0.3rem", fontSize: FS.xl, fontWeight: 800, color: "var(--text-primary)", lineHeight: 1.15 }}>Xin chào, {displayName}!</h1>
          <p style={{ margin: 0, fontSize: FS.sm, color: "var(--text-secondary)" }}>Luyện theo đúng format và giao diện đề thi thật.</p>
        </div>
        <div style={{ flex: "1 1 460px", maxWidth: 640 }}>
          <Kpis
            items={[
              { label: "Full Test gần nhất", value: d.kpi.latestFull },
              { label: "Lượt đã nộp", value: d.kpi.submitted },
              { label: "Đúng Listening", value: d.kpi.listeningPct, suffix: "%" },
              { label: "Bài S/W đã chấm", value: d.kpi.swGraded },
            ]}
          />
        </div>
      </section>

      <div className="sk-grid">
        <ResumeCard d={d} />
        <div className="sk-main" style={{ display: "flex", flexDirection: "column", gap: "1rem", minWidth: 0 }}>
          <SkillRows d={d} />
          <Card i={6} style={{ gap: "1.1rem" }}>
            {d.full.map((s) => <FullStripRow key={s.slug} s={s} />)}
          </Card>
        </div>
      </div>
    </main>
  );
}
