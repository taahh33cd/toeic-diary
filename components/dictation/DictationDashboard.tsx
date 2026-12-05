import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { ArrowRight, Flame, Clock, CheckCircle2 } from "lucide-react";
import { FS } from "@/lib/ui/scale";
import { getSubskill } from "@/lib/subskills/registry";
import { MIN_ATTEMPTS, MIN_TOTAL, type MistakeSummary } from "@/lib/dictation/mistakes";
import { PART_NAMES, stepColor, stepTint } from "@/lib/dictation/levels";
import type { DictationDashboard as Data, PartBlock } from "@/lib/dictation/dashboard-server";

const card: CSSProperties = {
  borderRadius: 14, border: "1px solid var(--border)", background: "var(--bg-primary)",
  boxShadow: "var(--shadow-sm)", padding: "1.1rem 1.2rem", display: "flex", flexDirection: "column", gap: "0.8rem", minWidth: 0,
};
const h3: CSSProperties = { margin: 0, fontSize: FS.md, fontWeight: 700, color: "var(--text-primary)" };
const sub: CSSProperties = { margin: 0, fontSize: FS.xs, color: "var(--text-secondary)", lineHeight: 1.5 };
const LISTEN = "var(--skill-listening)";
const listenTint = (p: number) => `color-mix(in srgb, var(--skill-listening) ${p}%, var(--bg-primary))`;
const btn = (bg: string): CSSProperties => ({
  display: "inline-flex", alignItems: "center", gap: 6, fontSize: FS.sm, fontWeight: 700, color: "var(--skill-on)",
  background: bg, borderRadius: 10, padding: "0.55rem 1rem", textDecoration: "none", whiteSpace: "nowrap",
});

// ── Tiếp tục ────────────────────────────────────────────────────────────────

export function ContinueCard({ target }: { target: Data["continueTo"] }) {
  if (!target) {
    return (
      <section style={{ ...card, flexDirection: "row", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", background: listenTint(8), borderColor: listenTint(28) }}>
        <div>
          <p style={{ ...h3, fontSize: FS.md }}>Bắt đầu buổi nghe chép đầu tiên</p>
          <p style={sub}>Part 1 ngắn nhất: 6 câu mô tả tranh, mỗi bài chỉ vài phút.</p>
        </div>
        <Link href="/practice/part-1" style={btn(LISTEN)}>Vào Part 1 <ArrowRight size={16} aria-hidden /></Link>
      </section>
    );
  }
  const k = target.step.kind;
  return (
    <section
      style={{
        ...card, flexDirection: "row", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "0.9rem",
        background: stepTint(k, 10), border: `1px solid ${stepTint(k, 30)}`, borderLeft: `5px solid ${stepColor(k)}`,
      }}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: "0.3rem", minWidth: 0 }}>
        <span style={{ fontSize: FS.xs, fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", color: stepColor(k) }}>
          {target.resume ? "Làm tiếp bài dở" : "Bài tiếp theo"}
        </span>
        <span style={{ fontSize: FS.md, fontWeight: 700, color: "var(--text-primary)" }}>{target.title}</span>
        <span style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap", fontSize: FS.xs, color: "var(--text-secondary)" }}>
          <LevelPill kind={k} label={`L${target.step.level} · ${target.step.label}`} />
          {target.sub}
        </span>
      </div>
      <Link href={target.href} style={btn(stepColor(k))}>
        {target.resume ? "Làm tiếp" : "Bắt đầu"} <ArrowRight size={16} aria-hidden />
      </Link>
    </section>
  );
}

export function LevelPill({ kind, label }: { kind: Parameters<typeof stepColor>[0]; label: string }) {
  return (
    <span
      style={{
        display: "inline-flex", alignItems: "center", padding: "2px 9px", borderRadius: 999, fontSize: FS.xs, fontWeight: 700,
        background: stepColor(kind), color: "var(--skill-on)", whiteSpace: "nowrap",
      }}
    >
      {label}
    </span>
  );
}

// ── Tuần này ────────────────────────────────────────────────────────────────

function Stat({ icon, value, label }: { icon: ReactNode; value: string; label: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
      <span style={{ fontSize: FS.lg, fontWeight: 800, color: "var(--text-primary)", lineHeight: 1.1, fontVariantNumeric: "tabular-nums" }}>{value}</span>
      <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: FS.xs, color: "var(--text-secondary)", whiteSpace: "nowrap" }}>
        {icon}
        {label}
      </span>
    </div>
  );
}

function WeekCard({ week }: { week: Data["week"] }) {
  const wd = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
  const activeCount = week.days.filter((d) => d.active).length;
  return (
    <section style={card}>
      <h3 style={h3}>7 ngày qua</h3>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "0.6rem" }}>
        <Stat icon={<Clock size={14} color={LISTEN} aria-hidden />} value={`${week.minutes}`} label="phút luyện" />
        <Stat icon={<CheckCircle2 size={14} color={LISTEN} aria-hidden />} value={`${week.lessonsDone}`} label="bài đạt ≥70" />
        <Stat icon={<Flame size={14} color={LISTEN} aria-hidden />} value={`${week.streak}`} label="ngày liền" />
      </div>
      <div>
        <div role="img" aria-label={`Có luyện ${activeCount} trên 14 ngày gần nhất`} style={{ display: "grid", gridTemplateColumns: "repeat(14, minmax(0, 1fr))", gap: 4 }}>
          {week.days.map((d) => (
            <span
              key={d.key}
              title={d.key}
              style={{ aspectRatio: "1", borderRadius: 5, background: d.active ? LISTEN : listenTint(12), border: `1px solid ${listenTint(26)}` }}
            />
          ))}
        </div>
        <div aria-hidden style={{ display: "grid", gridTemplateColumns: "repeat(14, minmax(0, 1fr))", gap: 4, marginTop: 3 }}>
          {week.days.map((d, i) => (
            <span key={d.key} style={{ fontSize: "0.62rem", color: "var(--text-muted)", textAlign: "center" }}>
              {i % 2 === 1 ? wd[new Date(`${d.key}T00:00:00Z`).getUTCDay()] : ""}
            </span>
          ))}
        </div>
        <p style={{ ...sub, marginTop: "0.3rem" }}>14 ngày gần nhất · ô đậm là ngày có luyện.</p>
      </div>
    </section>
  );
}

// ── Tiến độ theo Part × level ───────────────────────────────────────────────

function ProgressCard({ parts }: { parts: PartBlock[] }) {
  return (
    <section style={card}>
      <h3 style={h3}>Đã đạt theo Part và level</h3>
      <p style={sub}>Số bài đạt từ 70 điểm ở từng level. Nhích dần từ điền từ lên chép cả câu là lúc tai tiến bộ rõ nhất.</p>
      <div style={{ display: "flex", flexDirection: "column", gap: "0.65rem" }}>
        {parts.map((p) => (
          <div key={p.part} style={{ display: "grid", gridTemplateColumns: "4.8rem 1fr", gap: "0.6rem", alignItems: "center" }}>
            <span style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: FS.sm, fontWeight: 700, color: "var(--text-primary)" }}>Part {p.part}</span>
              <span style={{ fontSize: "0.68rem", color: "var(--text-muted)" }}>{PART_NAMES[p.part]}</span>
            </span>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              {p.steps.map(({ step, done }) => (
                <span
                  key={step.level}
                  title={`L${step.level} · ${step.label}: ${done} bài`}
                  style={{
                    display: "inline-flex", alignItems: "center", gap: 6, padding: "3px 10px 3px 4px", borderRadius: 999,
                    background: done ? stepTint(step.kind, 13) : "transparent", border: `1px solid ${stepTint(step.kind, done ? 35 : 22)}`,
                    fontSize: FS.xs, color: done ? stepColor(step.kind) : "var(--text-muted)", fontWeight: 600,
                  }}
                >
                  <span
                    style={{
                      minWidth: 22, height: 22, padding: "0 5px", borderRadius: 999, display: "grid", placeItems: "center", fontWeight: 800,
                      background: done ? stepColor(step.kind) : "transparent", color: done ? "var(--skill-on)" : "var(--text-muted)",
                      fontVariantNumeric: "tabular-nums",
                    }}
                  >
                    {done}
                  </span>
                  {step.short}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

// ── Hay nghe sai ────────────────────────────────────────────────────────────

const pct = (x: number) => `${Math.round(x * 100)}%`;

function fixLink(fix: MistakeSummary["categories"][number]["cat"]["fix"]) {
  if ("href" in fix) return { href: fix.href, title: fix.title };
  const s = getSubskill(fix.subskill);
  return s ? { href: s.href, title: `Luyện ${s.title}` } : null;
}

function MistakeBars({ m }: { m: MistakeSummary }) {
  return (
    <ol style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: "0.75rem" }}>
      {m.categories.slice(0, 4).map(({ cat, share, examples }, i) => {
        const fx = i < 2 ? fixLink(cat.fix) : null;
        return (
          <li key={cat.id} style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "baseline" }}>
              <span style={{ fontSize: FS.sm, fontWeight: 700, color: "var(--text-primary)" }}>{cat.label}</span>
              <span style={{ fontSize: FS.sm, fontWeight: 800, color: LISTEN, fontVariantNumeric: "tabular-nums" }}>{pct(share)}</span>
            </div>
            <div style={{ height: 8, borderRadius: 999, background: listenTint(14) }}>
              <div style={{ width: pct(share), height: "100%", borderRadius: 999, background: LISTEN }} />
            </div>
            <span style={{ fontSize: FS.xs, color: "var(--text-secondary)" }}>
              {examples.length > 0 && (
                <>
                  {examples.map((ex, j) => (
                    <span key={j}>
                      {j > 0 && " · "}
                      <b style={{ color: "var(--text-primary)" }}>{ex.e}</b>
                      {" → "}
                      {ex.g ? ex.g : <i>bỏ trống</i>}
                    </span>
                  ))}
                </>
              )}
              {fx && (
                <>
                  {" "}
                  <Link href={fx.href} style={{ color: LISTEN, fontWeight: 700, textDecoration: "none", whiteSpace: "nowrap" }}>
                    · {fx.title} →
                  </Link>
                </>
              )}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

const SAMPLE: MistakeSummary = {
  total: 120, wrong: 30, attempts: 6, words: [],
  categories: [
    { cat: { id: "duoi", label: "Sót hoặc thừa đuôi -s, -ed", hint: "", fix: { subskill: "ipa" } }, count: 11, share: 0.36, examples: [{ e: "plans", g: "plan" }] },
    { cat: { id: "tu-nho", label: "Từ nhỏ bị nuốt", hint: "", fix: { subskill: "chunking-nghe" } }, count: 8, share: 0.27, examples: [{ e: "the", g: "" }] },
    { cat: { id: "so-ngay", label: "Số, ngày, giờ", hint: "", fix: { subskill: "part3" } }, count: 5, share: 0.17, examples: [{ e: "15th", g: "50th" }] },
  ],
};

function MistakeCard({ data, locked }: { data: Data; locked: boolean }) {
  const title = <h3 style={h3}>Hay nghe sai ở đâu</h3>;
  if (locked) {
    return (
      <section style={{ ...card, position: "relative", overflow: "hidden" }}>
        {title}
        <div aria-hidden style={{ filter: "blur(4px)", userSelect: "none", pointerEvents: "none" }}>
          <MistakeBars m={SAMPLE} />
        </div>
        <div
          style={{
            position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
            gap: "0.6rem", padding: "1rem", textAlign: "center", background: "linear-gradient(180deg, transparent 0%, var(--bg-primary) 55%)",
          }}
        >
          <p style={{ margin: 0, fontSize: FS.sm, fontWeight: 600, color: "var(--text-primary)", maxWidth: 380 }}>
            Web ghi lại từng chữ bạn gõ sai ở lần nghe đầu, gom thành loại lỗi và chỉ bài chữa đúng loại đó.
          </p>
          <Link href="/course/khoa-0" style={btn(LISTEN)}>Mở bằng Khoá 0 — từ 29.000đ/tháng</Link>
        </div>
      </section>
    );
  }
  const m = data.mistakes;
  if (!m) {
    const { attempts, total } = data.mistakeProgress;
    const ratio = Math.min(1, Math.min(attempts / MIN_ATTEMPTS, total / MIN_TOTAL));
    return (
      <section style={card}>
        {title}
        <p style={sub}>
          Bắt đầu ghi từ hôm nay: mỗi bài bạn làm lần đầu, web giữ lại chữ gõ sai trước khi bạn sửa. Cần ít nhất {MIN_ATTEMPTS} bài
          (khoảng {MIN_TOTAL} chỗ trống hoặc từ) để thống kê có nghĩa.
        </p>
        <div style={{ height: 8, borderRadius: 999, background: listenTint(14) }}>
          <div style={{ width: pct(ratio), height: "100%", borderRadius: 999, background: LISTEN }} />
        </div>
        <span style={{ fontSize: FS.xs, color: "var(--text-secondary)" }}>
          Đã có {attempts}/{MIN_ATTEMPTS} bài · {total}/{MIN_TOTAL} chỗ
        </span>
      </section>
    );
  }
  return (
    <section style={card}>
      <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "baseline", flexWrap: "wrap" }}>
        {title}
        <span style={{ fontSize: FS.xs, color: "var(--text-secondary)" }}>
          Đúng ngay lần đầu <b style={{ color: "var(--text-primary)", fontSize: FS.sm }}>{pct(m.firstTry)}</b>
        </span>
      </div>
      <p style={sub}>
        {m.wrong} chỗ gõ sai ở lần đầu, trong {m.attempts} bài 60 ngày qua. Thanh là tỉ lệ trong tổng số lỗi.
      </p>
      <MistakeBars m={m} />
      {m.words.length > 0 && (
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
          <span style={{ fontSize: FS.xs, color: "var(--text-secondary)" }}>Từ sai nhiều lần:</span>
          {m.words.map((w) => (
            <span key={w.word} style={{ fontSize: FS.xs, fontWeight: 600, padding: "2px 8px", borderRadius: 999, background: listenTint(12), color: "var(--text-primary)" }}>
              {w.word} <span style={{ color: LISTEN, fontWeight: 800 }}>×{w.count}</span>
            </span>
          ))}
        </div>
      )}
    </section>
  );
}

export default function DictationDashboard({ data, locked }: { data: Data; locked: boolean }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 400px), 1fr))", gap: "1rem", alignItems: "start" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: "1rem", minWidth: 0 }}>
        <WeekCard week={data.week} />
        <ProgressCard parts={data.parts} />
      </div>
      <MistakeCard data={data} locked={locked} />
    </div>
  );
}
