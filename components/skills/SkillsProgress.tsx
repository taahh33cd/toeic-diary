import Link from "next/link";
import { ArrowRight, Flame } from "lucide-react";
import { FS } from "@/lib/ui/scale";
import type { SkillsDashboard } from "@/lib/skills/dashboard";
import { Card, Kpis, PartBars, h3, muted, reveal } from "./SkillsDashboard";

const ACCENT = "var(--skills-accent)";
const SERIES = [
  { key: "total", label: "Total", color: ACCENT, dash: undefined },
  { key: "listening", label: "Listening", color: "#00a888", dash: "2 4" },
  { key: "reading", label: "Reading", color: "#f47230", dash: "8 4" },
] as const;

const ddmm = (iso: string) => new Date(iso).toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" }).slice(5).split("-").reverse().join("/");

/** Đường điểm Full Test: Total / L / R trên cùng một trục, rê chuột vào điểm để xem số. */
function ScoreTrend({ trend, startHref }: { trend: SkillsDashboard["trend"]; startHref: string }) {
  if (trend.length < 2) {
    return (
      <div style={{ border: "1px dashed var(--border)", borderRadius: 12, padding: "1.6rem 1rem", display: "grid", placeItems: "center", gap: 10 }}>
        <span style={muted}>{trend.length === 1 ? `1 lượt · ${trend[0].total}` : "–"}</span>
        <Link href={startHref} className="rd-btn" style={{ background: ACCENT, color: "#fff", fontSize: FS.sm, fontWeight: 700, padding: "0.5rem 1rem", borderRadius: 10, textDecoration: "none" }}>
          Thi Full Test
        </Link>
      </div>
    );
  }
  const W = 640, H = 200, L = 36, R = 12, T = 12, B = 26;
  const values = trend.flatMap((t) => [t.total, t.listening, t.reading]).filter((v): v is number => v != null);
  const lo = Math.max(0, Math.floor((Math.min(...values) - 30) / 100) * 100);
  const hi = Math.min(1000, Math.ceil((Math.max(...values) + 30) / 100) * 100);
  const x = (k: number) => L + (k * (W - L - R)) / (trend.length - 1);
  const y = (v: number) => T + ((hi - v) * (H - T - B)) / (hi - lo || 1);
  const ticks = Array.from({ length: 5 }, (_, k) => Math.round(lo + (k * (hi - lo)) / 4));
  const labelEvery = Math.ceil(trend.length / 8);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Điểm Full Test ${trend.length} lượt: ${trend.map((t) => t.total).join(", ")}`} style={{ width: "100%", height: "auto", display: "block" }}>
      {ticks.map((v) => (
        <g key={v}>
          <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="var(--border)" strokeWidth={1} />
          <text x={L - 6} y={y(v) + 4} textAnchor="end" fontSize={11} fill="var(--text-muted)">{v}</text>
        </g>
      ))}
      {trend.map((t, k) => (k % labelEvery === 0 || k === trend.length - 1) && (
        <text key={t.at} x={x(k)} y={H - 6} textAnchor={k === 0 ? "start" : k === trend.length - 1 ? "end" : "middle"} fontSize={11} fill="var(--text-muted)">{ddmm(t.at)}</text>
      ))}
      {SERIES.map((s) => {
        const pts = trend.map((t, k) => ({ k, v: t[s.key] })).filter((p): p is { k: number; v: number } => p.v != null);
        if (pts.length < 2) return null;
        return (
          <g key={s.key}>
            <polyline
              points={pts.map((p) => `${x(p.k)},${y(p.v)}`).join(" ")}
              fill="none" stroke={s.color} strokeWidth={s.key === "total" ? 2.5 : 2}
              strokeDasharray={s.dash} strokeLinejoin="round" strokeLinecap="round"
            />
            {pts.map((p) => (
              <circle key={p.k} cx={x(p.k)} cy={y(p.v)} r={s.key === "total" ? 4.5 : 3} fill={s.color} stroke="var(--bg-primary)" strokeWidth={2}>
                <title>{`${ddmm(trend[p.k].at)} · ${s.label} ${p.v}`}</title>
              </circle>
            ))}
          </g>
        );
      })}
    </svg>
  );
}

function Legend() {
  return (
    <div style={{ display: "flex", gap: 14, fontSize: "0.72rem", color: "var(--text-secondary)" }}>
      {SERIES.map((s) => (
        <span key={s.key} style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
          <svg width="18" height="6" aria-hidden><line x1="1" x2="17" y1="3" y2="3" stroke={s.color} strokeWidth="2.5" strokeDasharray={s.dash} strokeLinecap="round" /></svg>
          {s.label}
        </span>
      ))}
    </div>
  );
}

/** 12 tuần × 7 ngày; đậm hơn = nhiều lượt hơn. */
function Heatmap({ days }: { days: SkillsDashboard["heatmap"] }) {
  const shade = (n: number) => (n === 0 ? "var(--bg-elevated)" : `color-mix(in srgb, var(--skills-accent) ${n === 1 ? 35 : n === 2 ? 60 : n <= 4 ? 80 : 100}%, transparent)`);
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(12, minmax(0, 18px))", gridTemplateRows: "repeat(7, auto)", gridAutoFlow: "column", gap: 4 }}>
      {days.map((d) => (
        <div key={d.day} title={`${d.day.split("-").reverse().join("/")} · ${d.count} lượt`} style={{ aspectRatio: "1", borderRadius: 3, background: shade(d.count) }} />
      ))}
    </div>
  );
}

const rowGrid = { display: "grid", gridTemplateColumns: "minmax(0, 1fr) auto", gap: "8px 12px", alignItems: "center", fontSize: FS.xs } as const;
const toneColor = (t: "ok" | "pending") => (t === "pending" ? "var(--skills-warn)" : "var(--text-primary)");

const linkSt = { display: "inline-flex", alignItems: "center", gap: 4, fontSize: FS.xs, color: ACCENT, fontWeight: 700, textDecoration: "none" } as const;

export function SkillsProgress({ d }: { d: SkillsDashboard }) {
  const nextFull = d.full[0];
  const startHref = nextFull?.next ? nextFull.tests[nextFull.next - 1].href : "/skills/full-tests";
  const hasParts = d.parts.some((p) => p.pct30 != null);
  const gain = d.progressKpi.gain;
  return (
    <main style={{ maxWidth: 1080, margin: "0 auto", width: "100%", padding: "clamp(1.25rem, 3vw, 2rem) clamp(1rem, 3vw, 1.75rem) 3.5rem", boxSizing: "border-box", display: "flex", flexDirection: "column", gap: "1rem" }}>
      <div {...reveal(0)}>
        <Kpis
          items={[
            { label: "Điểm cao nhất", value: d.progressKpi.best },
            { label: "So với đề đầu", value: gain, prefix: gain != null && gain > 0 ? "+" : "", color: gain != null && gain > 0 ? "var(--accent-green)" : undefined },
            { label: "Câu đã làm", value: d.progressKpi.questions },
            { label: "Ngày luyện / 30", value: d.progressKpi.activeDays30 },
          ]}
        />
      </div>

      <Card i={1}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <span style={h3}>Điểm Full Test theo thời gian</span>
          {d.trend.length >= 2 && <Legend />}
        </div>
        <ScoreTrend trend={d.trend} startHref={startHref} />
      </Card>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: "1rem" }}>
        <Card i={2}>
          <span style={h3}>Từng Part · 30 ngày gần nhất</span>
          {hasParts ? <PartBars parts={d.parts} showDelta hideEmpty /> : <span style={muted}>Chưa có lượt nào trong 30 ngày.</span>}
          <span style={muted}>↑↓ so với 30 ngày trước đó · gộp luyện Part và Full Test</span>
        </Card>
        <Card i={3}>
          <span style={h3}>Lịch luyện · 12 tuần</span>
          <Heatmap days={d.heatmap} />
          <span style={{ ...muted, display: "inline-flex", alignItems: "center", gap: 5 }}>
            <Flame size={14} color="var(--skills-warn)" aria-hidden /> {d.progressKpi.activeDays30} ngày luyện trong 30 ngày
          </span>
          <span style={muted}>Mỗi ô một ngày · đậm hơn là nhiều lượt hơn</span>
        </Card>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "1rem" }}>
        <Card i={4}>
          <span style={h3}>Speaking và Writing</span>
          {d.sw.length ? (
            <div style={rowGrid}>
              {d.sw.map((r) => (
                <div key={r.label} style={{ display: "contents" }}>
                  <span style={{ color: "var(--text-secondary)" }}>{r.label}</span>
                  <strong style={{ color: toneColor(r.tone), fontVariantNumeric: "tabular-nums" }}>{/^\d+$/.test(r.value) ? `band ${r.value}` : r.value}</strong>
                </div>
              ))}
            </div>
          ) : (
            <span style={muted}>Chưa nộp bài Speaking / Writing nào.</span>
          )}
          <Link href={d.sw.length ? "/journal/submissions" : "/skills/speaking"} style={{ ...linkSt, marginTop: "auto" }}>
            {d.sw.length ? "Xem bài nộp" : "Bắt đầu luyện"} <ArrowRight size={13} aria-hidden />
          </Link>
        </Card>
        <Card i={5}>
          <span style={h3}>10 lượt gần nhất</span>
          {d.recent.length ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 7, fontSize: FS.xs }}>
              {d.recent.map((r, k) => (
                <Link key={k} href={r.href} style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) auto auto", gap: 12, alignItems: "center", textDecoration: "none" }}>
                  <span style={{ color: "var(--text-primary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.label}</span>
                  <span style={{ color: "var(--text-muted)", whiteSpace: "nowrap" }}>{r.mode}</span>
                  <strong style={{ color: toneColor(r.tone), fontVariantNumeric: "tabular-nums", minWidth: 44, textAlign: "right" }}>{r.value}</strong>
                </Link>
              ))}
            </div>
          ) : (
            <span style={muted}>Chưa có lượt làm bài nào.</span>
          )}
          <Link href="/journal/scores" style={{ ...linkSt, marginTop: "auto" }}>
            Toàn bộ lịch sử ở Kết quả <ArrowRight size={13} aria-hidden />
          </Link>
        </Card>
      </div>
    </main>
  );
}
