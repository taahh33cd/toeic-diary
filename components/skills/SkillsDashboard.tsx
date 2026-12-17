import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { BookOpen, Headphones, Lightbulb, Mic, PenLine, Play, Target, type LucideIcon } from "lucide-react";
import { FS } from "@/lib/ui/scale";
import { CountUp } from "@/components/reading/CountUp";
import { WEAK_PCT, type FullStrip, type PartStat, type SkillStat, type SkillsDashboard } from "@/lib/skills/dashboard";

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
    <div style={{ display: "grid", gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))`, gap: 10 }}>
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

// ── Overview ────────────────────────────────────────────────────────────────

function ResumeCard({ d }: { d: SkillsDashboard }) {
  const { resume, suggest } = d;
  const nextFull = d.full[0]?.next;
  let label = "Bắt đầu";
  let title: string;
  let line: string | null = null;
  let href: string;
  let pct: number | null = null;
  let cta = "Bắt đầu";
  if (resume) {
    label = "Làm tiếp";
    title = resume.title;
    line = `${resume.answered}/${resume.total} câu`;
    pct = Math.round((100 * resume.answered) / Math.max(1, resume.total));
    href = resume.href;
    cta = "Làm tiếp";
  } else if (suggest) {
    label = "Nên luyện";
    title = `Part ${suggest.part}`;
    line = `${suggest.pct}% đúng`;
    href = suggest.href;
    cta = "Luyện ngay";
  } else if (d.kpi.submitted > 0 && d.full[0] && nextFull) {
    title = `Full Test · Test ${nextFull}`;
    href = d.full[0].tests[nextFull - 1].href;
  } else {
    title = "Listening · Part 1";
    href = "/skills/listening/part1";
  }
  return (
    <Card i={1} className="sk-resume" style={{ border: `1.5px solid ${ACCENT}`, background: "linear-gradient(135deg, var(--skills-accent-soft), var(--bg-primary) 70%)" }}>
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
        <Link href={suggest.href} style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: FS.xs, color: "var(--text-secondary)", textDecoration: "none", marginTop: 2 }}>
          <Lightbulb size={14} aria-hidden /> Nên luyện: <strong style={{ color: "var(--text-primary)" }}>Part {suggest.part}</strong>
        </Link>
      )}
    </Card>
  );
}

const SKILL_META: { key: keyof SkillsDashboard["skills"]; label: string; Icon: LucideIcon }[] = [
  { key: "listening", label: "Listening", Icon: Headphones },
  { key: "reading", label: "Reading", Icon: BookOpen },
  { key: "speaking", label: "Speaking", Icon: Mic },
  { key: "writing", label: "Writing", Icon: PenLine },
];

function skillLine(key: string, s: SkillStat): ReactNode {
  if (key === "listening") return `${s.done}/${s.total} đề${s.pct != null ? ` · ${s.pct}%` : ""}`;
  if (key === "reading") return s.done ? `${s.done} đề${s.pct != null ? ` · ${s.pct}%` : ""}` : "–";
  if (!s.done) return "–";
  return (
    <>
      {s.done} bài
      {s.pending > 0 ? <span style={{ color: "var(--skills-warn)" }}> · {s.pending} chờ chấm</span> : s.band != null ? ` · band ${s.band}` : ""}
    </>
  );
}

function SkillCards({ d }: { d: SkillsDashboard }) {
  return (
    <div className="sk-skills" style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 12 }}>
      {SKILL_META.map(({ key, label, Icon }, k) => {
        const s = d.skills[key];
        const r = reveal(2 + k);
        return (
          <Link key={key} href={`/skills/${key}`} className={`${r.className} rd-tile`} style={{ ...cardStyle, ...r.style, textDecoration: "none", gap: "0.7rem" }}>
            <span style={{ display: "flex", alignItems: "center", gap: 8, fontSize: FS.md, fontWeight: 700, color: "var(--text-primary)" }}>
              <span style={{ display: "grid", placeItems: "center", width: 32, height: 32, borderRadius: 9, background: "var(--skills-accent-soft)", color: ACCENT }}>
                <Icon size={17} aria-hidden />
              </span>
              {label}
            </span>
            <Bar pct={s.total ? Math.round((100 * s.done) / s.total) : 0} />
            <span style={{ fontSize: FS.xs, color: "var(--text-secondary)", fontVariantNumeric: "tabular-nums" }}>{skillLine(key, s)}</span>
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
        <span style={muted}>{s.done}/{s.total}</span>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: `repeat(${Math.min(10, s.total)}, minmax(0, 1fr))`, gap: 6 }}>
        {s.tests.map((t) => {
          const isNext = t.n === s.next;
          const base: CSSProperties = {
            height: 38, borderRadius: 8, display: "grid", placeItems: "center", textDecoration: "none",
            fontSize: FS.xs, fontWeight: 700, fontVariantNumeric: "tabular-nums",
          };
          const look: CSSProperties = t.done
            ? { background: "var(--skills-accent-soft)", color: ACCENT }
            : isNext
            ? { border: `1.5px solid ${ACCENT}`, color: ACCENT }
            : { background: "var(--bg-elevated)", color: "var(--text-muted)" };
          const tip = t.best != null ? `Test ${t.n} · ${t.best}` : t.done ? `Test ${t.n} · đã làm` : t.inProgress ? `Test ${t.n} · đang làm` : `Test ${t.n}`;
          return (
            <Link key={t.n} href={t.href} title={tip} aria-label={tip} className="rd-tile" style={{ ...base, ...look }}>
              {t.best != null ? t.best : t.done ? "✓" : isNext ? <Play size={14} aria-hidden /> : t.n}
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
        <div style={{ minWidth: 0, flex: "1 1 280px" }}>
          <p style={{ margin: 0, fontSize: "0.7rem", fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: ACCENT }}>Mock Tests</p>
          <h1 style={{ margin: "0.25rem 0 0.2rem", fontSize: FS.xl, fontWeight: 800, color: "var(--text-primary)", lineHeight: 1.15 }}>Xin chào, {displayName}!</h1>
          <p style={{ margin: 0, fontSize: FS.sm, color: "var(--text-secondary)" }}>Luyện đề 4 kỹ năng</p>
        </div>
        <div style={{ flex: "1 1 380px", maxWidth: 560 }}>
          <Kpis
            items={[
              { label: "Full Test", value: d.kpi.latestFull },
              { label: "Đã nộp", value: d.kpi.submitted },
              { label: "Listening", value: d.kpi.listeningPct, suffix: "%" },
            ]}
          />
        </div>
      </section>

      <div className="sk-grid">
        <ResumeCard d={d} />
        <Card i={6} className="sk-parts">
          <span style={h3}>Theo Part</span>
          <PartBars parts={d.parts} />
        </Card>
        <SkillCards d={d} />
        <Card i={7} className="sk-full" style={{ gap: "1.1rem" }}>
          {d.full.map((s) => <FullStripRow key={s.slug} s={s} />)}
        </Card>
      </div>
    </main>
  );
}
