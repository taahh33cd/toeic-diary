import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { TrendingUp, TrendingDown, Minus, RotateCcw, ArrowRight, BookMarked } from "lucide-react";
import {
  LEVEL_COLOR,
  LEVEL_LABEL,
  pickFocusTopics,
  levelOf,
  type GrammarDashboard as Dashboard,
  type Level,
  type Trend,
} from "@/lib/grammar/dashboard";

const card: CSSProperties = {
  background: "var(--bg-elevated)",
  border: "1px solid var(--border)",
  borderRadius: "var(--radius-md)",
  boxShadow: "var(--shadow-sm)",
};

const tint = (color: string, pct: number) => `color-mix(in srgb, ${color} ${pct}%, transparent)`;

function SectionHead({ title, sub, right }: { title: string; sub?: string; right?: ReactNode }) {
  return (
    <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between", gap: "1rem", flexWrap: "wrap", marginBottom: "0.75rem" }}>
      <div>
        <h2 style={{ fontSize: "1.1rem", fontWeight: 700, color: "var(--text-primary)", letterSpacing: "-0.01em" }}>{title}</h2>
        {sub && <p style={{ fontSize: "0.78rem", color: "var(--text-muted)", marginTop: 2 }}>{sub}</p>}
      </div>
      {right}
    </div>
  );
}

export function LevelChip({ level, pct }: { level: Level; pct: number | null }) {
  const color = LEVEL_COLOR[level];
  return (
    <span
      style={{
        fontSize: "0.65rem",
        fontWeight: 700,
        color,
        background: tint(color, 13),
        padding: "2px 8px",
        borderRadius: 999,
        whiteSpace: "nowrap",
      }}
    >
      {LEVEL_LABEL[level]}
      {pct !== null && ` · ${pct}%`}
    </span>
  );
}

/** Mũi tên xu hướng. `long` thêm chữ cho người không quen đọc mũi tên. */
export function TrendMark({ trend, delta, long = false }: { trend: Trend | null; delta: number | null; long?: boolean }) {
  if (trend === null || delta === null) {
    return long ? <span style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>Làm thêm 1 đề để xem xu hướng</span> : null;
  }
  const { Icon, color, text } =
    trend === "up"
      ? { Icon: TrendingUp, color: "var(--accent-green)", text: `+${delta}%` }
      : trend === "down"
      ? { Icon: TrendingDown, color: "var(--accent-red)", text: `−${Math.abs(delta)}%` }
      : { Icon: Minus, color: "var(--text-muted)", text: "Giữ nguyên" };
  const title =
    trend === "up" ? "Đang tiến bộ so với các đề trước" : trend === "down" ? "Đang đi xuống so với các đề trước" : "Không đổi nhiều so với các đề trước";
  return (
    <span title={title} style={{ display: "inline-flex", alignItems: "center", gap: 3, fontSize: "0.72rem", fontWeight: 700, color, whiteSpace: "nowrap" }}>
      <Icon size={14} strokeWidth={2.5} aria-hidden />
      {long
        ? trend === "up"
          ? `Tiến bộ ${text}`
          : trend === "down"
          ? `Đi xuống ${text}`
          : "Giữ nguyên"
        : trend === "flat"
        ? null
        : text}
    </span>
  );
}

function ActionLink({ href, primary, children, plain }: { href: string; primary?: boolean; children: ReactNode; plain?: boolean }) {
  const style: CSSProperties = {
    display: "inline-flex",
    alignItems: "center",
    gap: "0.35rem",
    fontSize: "0.75rem",
    fontWeight: 600,
    padding: "0.45rem 0.8rem",
    borderRadius: "var(--radius-sm)",
    textDecoration: "none",
    whiteSpace: "nowrap",
    ...(primary
      ? { background: "#4DA86A", color: "#fff" }
      : { background: "var(--bg-secondary)", color: "var(--text-primary)", border: "1px solid var(--border)" }),
  };
  return plain ? (
    <a href={href} style={style}>
      {children}
    </a>
  ) : (
    <Link href={href} style={style}>
      {children}
    </Link>
  );
}

function fmtDate(d: Date) {
  // en-GB cho ra dd/mm ở mọi môi trường; "vi-VN" trên Node ra "02-12"
  return d.toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", timeZone: "Asia/Ho_Chi_Minh" });
}

export function GrammarDashboard({
  dash,
  activity,
}: {
  dash: Dashboard;
  activity: { key: string; count: number }[];
}) {
  const focus = pickFocusTopics(dash.topics);
  const started = dash.topics.filter((t) => t.level !== "none");
  const notStarted = dash.topics.find((t) => t.level === "none");
  const counts = { weak: 0, mid: 0, strong: 0 } as Record<Exclude<Level, "none">, number>;
  for (const t of started) counts[t.level as Exclude<Level, "none">]++;

  const maxActivity = Math.max(...activity.map((d) => d.count), 1);
  const activeDays = activity.filter((d) => d.count > 0).length;
  const fixedRatio =
    dash.fixedTotal + dash.openWrongTotal > 0
      ? Math.round((dash.fixedTotal / (dash.fixedTotal + dash.openWrongTotal)) * 100)
      : 0;
  const bankTop = [...dash.topics].filter((t) => t.openWrong > 0).sort((a, b) => b.openWrong - a.openWrong).slice(0, 3);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "2rem", marginBottom: "2.25rem" }}>
      {/* ── 1. Nên ôn gì tiếp ───────────────────────────────────────── */}
      <section>
        <SectionHead
          title="Bạn nên ôn gì tiếp"
          sub={focus.length > 0 ? "Những chủ điểm bạn làm đúng ít nhất (tính lần đầu làm mỗi đề)" : undefined}
        />
        {focus.length === 0 ? (
          <div style={{ ...card, padding: "1rem 1.1rem", borderLeft: "4px solid var(--accent-green)" }}>
            <p style={{ fontSize: "0.88rem", fontWeight: 600, color: "var(--text-primary)" }}>
              Mọi chủ điểm bạn đã làm đều đạt từ 80% trở lên 🎉
            </p>
            {notStarted && (
              <p style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginTop: 4 }}>
                Thử sức chủ điểm mới:{" "}
                <Link href={`/grammar/${notStarted.topic.slug}/1`} style={{ color: "var(--accent-primary)", fontWeight: 600 }}>
                  {notStarted.topic.name} — Test 1
                </Link>
              </p>
            )}
          </div>
        ) : (
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(280px, 100%), 1fr))", gap: "0.75rem" }}>
            {focus.map((t, i) => {
              const color = LEVEL_COLOR[t.level];
              return (
                <div key={t.topic.slug} style={{ ...card, padding: "1rem 1.1rem", borderLeft: `4px solid ${color}`, display: "flex", flexDirection: "column", gap: "0.6rem" }}>
                  <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.5rem" }}>
                    <span style={{ fontSize: "0.9rem", fontWeight: 700, color: "var(--text-primary)" }}>
                      <span style={{ color: "var(--text-muted)", fontWeight: 600, marginRight: 6 }}>{i + 1}.</span>
                      {t.topic.name}
                    </span>
                    <LevelChip level={t.level} pct={null} />
                  </div>
                  <div style={{ display: "flex", alignItems: "baseline", gap: "0.6rem", flexWrap: "wrap" }}>
                    <span style={{ fontSize: "1.9rem", fontWeight: 800, color, lineHeight: 1 }}>{t.accuracy}%</span>
                    <span style={{ fontSize: "0.72rem", color: "var(--text-muted)" }}>câu đúng</span>
                    <span style={{ marginLeft: "auto" }}>
                      <TrendMark trend={t.trend} delta={t.trendDelta} long />
                    </span>
                  </div>
                  <div style={{ fontSize: "0.75rem", color: "var(--text-secondary)" }}>
                    Đã làm {t.testsDone}/{t.tests.length} đề
                    {t.openWrong > 0 && (
                      <>
                        {" · "}
                        <b style={{ color: "var(--accent-red)" }}>{t.openWrong} câu sai</b> chưa sửa
                      </>
                    )}
                  </div>
                  <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginTop: "auto" }}>
                    {t.openWrong > 0 && (
                      <ActionLink href={`/grammar/review/${t.topic.slug}`} primary>
                        <RotateCcw size={13} /> Ôn {Math.min(t.openWrong, 20)} câu sai
                      </ActionLink>
                    )}
                    {t.nextTest !== null && (
                      <ActionLink href={`/grammar/${t.topic.slug}/${t.nextTest}`} primary={t.openWrong === 0}>
                        Làm Test {t.nextTest} <ArrowRight size={13} />
                      </ActionLink>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* ── 2. Bản đồ chủ điểm ──────────────────────────────────────── */}
      <section>
        <SectionHead
          title="Bản đồ chủ điểm"
          sub={`${counts.strong} vững · ${counts.mid} cần cải thiện · ${counts.weak} yếu · ${dash.topics.length - started.length} chưa làm`}
          right={
            <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
              {(["weak", "mid", "strong", "none"] as Level[]).map((l) => (
                <span key={l} style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: "0.68rem", color: "var(--text-secondary)" }}>
                  <span style={{ width: 9, height: 9, borderRadius: 3, background: l === "none" ? "transparent" : LEVEL_COLOR[l], border: l === "none" ? "1px dashed var(--text-muted)" : "none" }} />
                  {LEVEL_LABEL[l]}
                  {l === "weak" ? " <50%" : l === "mid" ? " 50–79%" : l === "strong" ? " ≥80%" : ""}
                </span>
              ))}
            </div>
          }
        />
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: "0.5rem" }}>
          {dash.topics.map((t) => {
            const color = LEVEL_COLOR[t.level];
            const none = t.level === "none";
            return (
              <a
                key={t.topic.slug}
                href={`#${t.topic.slug}`}
                title={none ? `${t.topic.name}: chưa làm` : `${t.topic.name}: ${t.accuracy}% đúng · ${t.sessions} lượt làm`}
                style={{
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  gap: "0.4rem",
                  minHeight: 84,
                  padding: "0.65rem 0.75rem",
                  borderRadius: "var(--radius-md)",
                  textDecoration: "none",
                  background: none ? "transparent" : tint(color, 14),
                  border: none ? "1px dashed var(--text-muted)" : `1px solid ${tint(color, 40)}`,
                }}
              >
                <span style={{ fontSize: "0.78rem", fontWeight: 600, color: "var(--text-primary)", lineHeight: 1.3 }}>{t.topic.name}</span>
                <span style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 4 }}>
                  {none ? (
                    <span style={{ fontSize: "0.7rem", color: "var(--text-muted)" }}>
                      {t.sessions > 0 || t.openWrong > 0 ? "Mới làm vài câu" : "Chưa làm"}
                    </span>
                  ) : (
                    <>
                      <span style={{ display: "inline-flex", alignItems: "baseline", gap: 5 }}>
                        <span style={{ fontSize: "1.15rem", fontWeight: 800, color, lineHeight: 1 }}>{t.accuracy}%</span>
                        <TrendMark trend={t.trend} delta={t.trendDelta} />
                      </span>
                      {t.sessions > 0 && (
                        <span style={{ fontSize: "0.65rem", color: "var(--text-muted)", whiteSpace: "nowrap" }}>{t.sessions} lượt</span>
                      )}
                    </>
                  )}
                </span>
              </a>
            );
          })}
        </div>
      </section>

      {/* ── 3. Đề gần đây · Câu sai · Hoạt động ─────────────────────── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(320px, 100%), 1fr))", gap: "0.75rem", alignItems: "start" }}>
        <section style={{ ...card, padding: "1rem 1.1rem" }}>
          <h3 style={{ fontSize: "0.88rem", fontWeight: 700, color: "var(--text-primary)", marginBottom: "0.6rem" }}>Đề làm gần đây</h3>
          {dash.recentSessions.length === 0 ? (
            <p style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>Chưa nộp đề nào.</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column" }}>
              {dash.recentSessions.map((s, i) => {
                const color = LEVEL_COLOR[levelOf(s.pct)];
                const diff = s.prevPct === null ? null : s.pct - s.prevPct;
                const label = `${s.topic.name} — ${s.testNumber !== null ? `Test ${s.testNumber}` : "đề cũ"}`;
                const row = (
                  <>
                    <span style={{ width: 8, height: 8, borderRadius: "50%", background: color, flexShrink: 0 }} />
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <span style={{ display: "block", fontSize: "0.8rem", fontWeight: 600, color: "var(--text-primary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{label}</span>
                      <span style={{ fontSize: "0.68rem", color: "var(--text-muted)" }}>
                        {fmtDate(s.at)} · {s.correct}/{s.total} câu
                        {diff !== null && (
                          <>
                            {" · "}
                            <span style={{ color: diff > 0 ? "var(--accent-green)" : diff < 0 ? "var(--accent-red)" : "var(--text-muted)", fontWeight: 600 }}>
                              {diff > 0 ? `↑ ${diff}%` : diff < 0 ? `↓ ${Math.abs(diff)}%` : "="} so với lần trước
                            </span>
                          </>
                        )}
                      </span>
                    </span>
                    <span style={{ fontSize: "0.95rem", fontWeight: 800, color }}>{s.pct}%</span>
                  </>
                );
                const rowStyle: CSSProperties = {
                  display: "flex",
                  alignItems: "center",
                  gap: "0.6rem",
                  padding: "0.5rem 0",
                  borderTop: i === 0 ? "none" : "1px solid var(--border)",
                  textDecoration: "none",
                };
                return s.testNumber !== null ? (
                  <Link key={i} href={`/grammar/${s.topic.slug}/${s.testNumber}`} style={rowStyle} title="Làm lại đề này">
                    {row}
                  </Link>
                ) : (
                  <div key={i} style={rowStyle}>
                    {row}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section style={{ ...card, padding: "1rem 1.1rem" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "0.6rem" }}>
            <h3 style={{ fontSize: "0.88rem", fontWeight: 700, color: "var(--text-primary)" }}>Ngân hàng câu sai</h3>
            <Link href="/grammar/review" style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: "0.72rem", fontWeight: 600, color: "var(--accent-primary)", textDecoration: "none" }}>
              <BookMarked size={12} /> Xem tất cả
            </Link>
          </div>
          <div style={{ display: "flex", gap: "1.5rem", marginBottom: "0.6rem" }}>
            <div>
              <div style={{ fontSize: "1.6rem", fontWeight: 800, color: dash.openWrongTotal > 0 ? "var(--accent-red)" : "var(--text-muted)", lineHeight: 1 }}>{dash.openWrongTotal}</div>
              <div style={{ fontSize: "0.68rem", color: "var(--text-muted)", marginTop: 3 }}>câu còn sai</div>
            </div>
            <div>
              <div style={{ fontSize: "1.6rem", fontWeight: 800, color: "var(--accent-green)", lineHeight: 1 }}>{dash.fixedTotal}</div>
              <div style={{ fontSize: "0.68rem", color: "var(--text-muted)", marginTop: 3 }}>câu đã sửa được</div>
            </div>
          </div>
          {dash.fixedTotal + dash.openWrongTotal > 0 && (
            <div title={`Đã sửa ${fixedRatio}% số câu từng sai`} style={{ height: 6, borderRadius: 999, background: tint("var(--accent-red)", 25), overflow: "hidden", marginBottom: "0.75rem" }}>
              <div style={{ width: `${fixedRatio}%`, height: "100%", background: "var(--accent-green)" }} />
            </div>
          )}
          {bankTop.length === 0 ? (
            <p style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>Không còn câu sai nào. Tuyệt!</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
              {bankTop.map((t) => (
                <div key={t.topic.slug} style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
                  <span style={{ flex: 1, minWidth: 0, fontSize: "0.78rem", color: "var(--text-primary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.topic.name}</span>
                  <span style={{ fontSize: "0.72rem", fontWeight: 700, color: "var(--accent-red)" }}>{t.openWrong}</span>
                  <ActionLink href={`/grammar/review/${t.topic.slug}`}>
                    <RotateCcw size={12} /> Ôn
                  </ActionLink>
                </div>
              ))}
            </div>
          )}
        </section>

        <section style={{ ...card, padding: "1rem 1.1rem" }}>
          <h3 style={{ fontSize: "0.88rem", fontWeight: 700, color: "var(--text-primary)", marginBottom: 2 }}>Hoạt động 28 ngày</h3>
          <p style={{ fontSize: "0.72rem", color: "var(--text-muted)", marginBottom: "0.8rem" }}>
            Có học {activeDays}/28 ngày
          </p>
          <div style={{ display: "flex", alignItems: "flex-end", gap: 3, height: 56 }}>
            {activity.map(({ key, count }) => (
              <div
                key={key}
                title={`${key.split("-").reverse().slice(0, 2).join("/")}: ${count} câu`}
                style={{
                  flex: 1,
                  height: count === 0 ? 3 : `${Math.max(6, Math.round((count / maxActivity) * 56))}px`,
                  background: count === 0 ? "var(--bg-secondary)" : "#4DA86A",
                  opacity: count === 0 ? 1 : Math.max(0.35, count / maxActivity),
                  borderRadius: 2,
                }}
              />
            ))}
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", marginTop: "0.4rem" }}>
            <span style={{ fontSize: "0.65rem", color: "var(--text-muted)" }}>28 ngày trước</span>
            <span style={{ fontSize: "0.65rem", color: "var(--text-muted)" }}>Hôm nay</span>
          </div>
        </section>
      </div>
    </div>
  );
}
