import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { ArrowRight, RotateCcw } from "lucide-react";
import { FS } from "@/lib/ui/scale";
import { TARGET_SEC_PER_Q, type PassageType, type ReadingDashboard } from "@/lib/reading/dashboard";
import { categoryLabel, passageHref, scoreColor, TYPE_LABEL } from "@/lib/reading/labels";
import { CountUp } from "./CountUp";

// ── Dùng chung ──────────────────────────────────────────────────────────────

const speedColor = (s: number) => (s <= TARGET_SEC_PER_Q ? "var(--accent-green)" : s <= TARGET_SEC_PER_Q * 1.3 ? "var(--accent-yellow)" : "var(--accent-red)");

/** Thẻ hiện dần; `i` = thứ tự để so le */
export const reveal = (i: number): { className: string; style: CSSProperties } => ({ className: "rd-in", style: { animationDelay: `${60 + i * 70}ms` } });

const card: CSSProperties = {
  background: "var(--bg-primary)",
  border: "1px solid var(--border)",
  borderRadius: 14,
  boxShadow: "var(--shadow-sm)",
  padding: "1rem 1.1rem",
  display: "flex",
  flexDirection: "column",
  gap: "0.65rem",
  minWidth: 0,
};
const h3: CSSProperties = { margin: 0, fontSize: FS.md, fontWeight: 700, color: "var(--text-primary)" };
const sub: CSSProperties = { margin: 0, fontSize: FS.xs, color: "var(--text-muted)", lineHeight: 1.5 };
const btn: CSSProperties = {
  display: "inline-flex",
  alignItems: "center",
  gap: 6,
  fontSize: FS.sm,
  fontWeight: 700,
  padding: "0.55rem 1rem",
  borderRadius: 10,
  textDecoration: "none",
  whiteSpace: "nowrap",
};

function Track({ pct, color, marker }: { pct: number; color: string; marker?: number }) {
  return (
    <div style={{ position: "relative", height: 9, borderRadius: 999, background: "var(--bg-elevated)" }}>
      <div className="rd-bar" style={{ width: `${Math.max(0, Math.min(100, pct))}%`, height: "100%", borderRadius: 999, background: color }} />
      {marker !== undefined && (
        <div
          title={`Nhịp đề thi: ${TARGET_SEC_PER_Q}s/câu`}
          style={{ position: "absolute", top: -4, bottom: -4, left: `${marker}%`, width: 2, background: "var(--text-primary)", opacity: 0.55 }}
        />
      )}
    </div>
  );
}

function Card({ i, children, style }: { i: number; children: ReactNode; style?: CSSProperties }) {
  const r = reveal(i);
  return (
    <section className={r.className} style={{ ...card, ...r.style, ...style }}>
      {children}
    </section>
  );
}

// ── KPI ở hero ──────────────────────────────────────────────────────────────

export function Kpis({ d }: { d: ReadingDashboard }) {
  const items: { v: ReactNode; l: string }[] = [
    { v: <>🔥 <CountUp to={d.streak} /></>, l: "ngày liên tiếp" },
    {
      v: (
        <>
          <CountUp to={d.doneCount} /> <small style={{ fontSize: FS.xs, fontWeight: 600, color: "var(--text-muted)" }}>/ {d.totalCount}</small>
        </>
      ),
      l: "bài đã đọc",
    },
    { v: d.avgBest === null ? "—" : <><CountUp to={d.avgBest} />%</>, l: "điểm TB (lần tốt nhất)" },
    { v: d.secPerQ === null ? "—" : <><CountUp to={d.secPerQ} />s</>, l: `mỗi câu · chuẩn thi ${TARGET_SEC_PER_Q}s` },
  ];
  return (
    <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
      {items.map(({ v, l }) => (
        <div key={l} style={{ background: "var(--bg-secondary)", border: "1px solid var(--border)", borderRadius: 12, padding: "0.6rem 1rem", minWidth: 118, flex: "1 1 118px" }}>
          <div style={{ fontSize: FS.lg, fontWeight: 800, color: "var(--text-primary)", lineHeight: 1.15, whiteSpace: "nowrap" }}>{v}</div>
          <div style={{ fontSize: "0.7rem", color: "var(--text-muted)", marginTop: 2 }}>{l}</div>
        </div>
      ))}
    </div>
  );
}

// ── Nên đọc tiếp ────────────────────────────────────────────────────────────

export function NextCard({ d, i }: { d: ReadingDashboard; i: number }) {
  const n = d.next;
  if (!n) return null;
  const fresh = d.doneCount === 0;
  const t = n.type as PassageType;
  return (
    <Card i={i} style={{ background: "linear-gradient(135deg, var(--bg-elevated), var(--bg-secondary))", borderLeft: "5px solid var(--accent-primary)", gap: "0.5rem" }}>
      <span style={{ fontSize: "0.7rem", fontWeight: 800, letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--accent-primary)" }}>
        {fresh ? "Bắt đầu từ đây" : "Nên đọc tiếp"}
      </span>
      <span style={{ fontFamily: "var(--font-reading-display)", fontSize: FS.lg, fontWeight: 700, color: "var(--text-primary)", lineHeight: 1.25 }}>
        {TYPE_LABEL[t] ?? n.type}
        {n.category ? ` · ${categoryLabel(n.category)}` : ""} · Bài {n.orderIndex}
      </span>
      <span style={sub}>
        {n.questionCount} câu · khoảng {Math.max(1, Math.round((n.questionCount * TARGET_SEC_PER_Q) / 60))} phút
      </span>
      <p
        style={{
          margin: "0.2rem 0 0.4rem",
          fontSize: FS.xs,
          color: "var(--text-secondary)",
          background: "color-mix(in srgb, var(--bg-primary) 70%, transparent)",
          border: "1px dashed var(--border)",
          borderRadius: 8,
          padding: "0.45rem 0.65rem",
          lineHeight: 1.5,
        }}
      >
        {fresh ? "Làm 3–5 bài đầu tiên, trang này sẽ tự chỉ ra dạng câu bạn hay sai và tốc độ đọc của bạn." : n.reason}
      </p>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <Link href={passageHref(n)} className="rd-btn" style={{ ...btn, background: "var(--accent-primary)", color: "#FFFDF6" }}>
          Đọc ngay <ArrowRight size={15} aria-hidden />
        </Link>
        {d.retry && (
          <Link
            href={passageHref(d.retry)}
            className="rd-btn"
            style={{ ...btn, background: "transparent", color: "var(--accent-primary)", border: "1px solid var(--border)" }}
            title="Bài có điểm tốt nhất thấp nhất của bạn"
          >
            <RotateCcw size={14} aria-hidden /> Làm lại bài {d.retry.score}% ({TYPE_LABEL[d.retry.type as PassageType]} · Bài {d.retry.orderIndex})
          </Link>
        )}
      </div>
    </Card>
  );
}

// ── Tốc độ đọc ──────────────────────────────────────────────────────────────

export function SpeedCard({ d, i }: { d: ReadingDashboard; i: number }) {
  const s = d.speed;
  // Thang vẽ: 0 → 120s, vạch chuẩn 60s ở giữa
  const scale = TARGET_SEC_PER_Q * 2;
  const toPct = (x: number) => (x / scale) * 100;
  return (
    <Card i={i}>
      <div>
        <h3 style={h3}>Tốc độ đọc</h3>
        <p style={sub}>Giây trung bình cho mỗi câu, chỉ tính bài có bấm giờ. Vạch đen là nhịp đề thi thật ({TARGET_SEC_PER_Q}s).</p>
      </div>
      {!s ? (
        <>
          <div style={{ height: 9, borderRadius: 999, background: "repeating-linear-gradient(90deg, var(--bg-elevated) 0 8px, transparent 8px 12px)" }} />
          <p style={sub}>
            Bật <b>Bấm giờ</b> hoặc <b>Đếm ngược</b> khi làm bài để đo tốc độ.
          </p>
        </>
      ) : (
        <>
          <div style={{ display: "flex", alignItems: "baseline", gap: 8, flexWrap: "wrap" }}>
            <span style={{ fontSize: "2rem", fontWeight: 800, color: speedColor(s.overall), lineHeight: 1 }}>
              <CountUp to={s.overall} />s
            </span>
            <span style={sub}>
              / câu ·{" "}
              {s.overall > TARGET_SEC_PER_Q
                ? `chậm hơn chuẩn ${s.overall - TARGET_SEC_PER_Q}s`
                : s.overall < TARGET_SEC_PER_Q
                ? `nhanh hơn chuẩn ${TARGET_SEC_PER_Q - s.overall}s`
                : "đúng nhịp chuẩn"}
            </span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {(Object.keys(TYPE_LABEL) as PassageType[]).map((t) => {
              const v = s.byType[t];
              return (
                <div key={t} style={{ display: "grid", gridTemplateColumns: "4.6rem 1fr 3rem", gap: 8, alignItems: "center", fontSize: FS.xs }}>
                  <span style={{ color: "var(--text-secondary)" }}>{TYPE_LABEL[t]}</span>
                  {v === null ? (
                    <span style={{ color: "var(--text-muted)", fontSize: "0.7rem" }}>chưa có bài bấm giờ</span>
                  ) : (
                    <Track pct={toPct(v)} color={speedColor(v)} marker={50} />
                  )}
                  <span style={{ textAlign: "right", fontWeight: 700, fontVariantNumeric: "tabular-nums", color: "var(--text-primary)" }}>{v === null ? "—" : `${v}s`}</span>
                </div>
              );
            })}
          </div>
          {s.recent.length >= 2 && (
            <>
              <div title="Các bài bấm giờ gần nhất — cột thấp là nhanh" style={{ display: "flex", alignItems: "flex-end", gap: 4, height: 36, marginTop: 4 }}>
                {s.recent.map((v, k) => (
                  <div
                    key={k}
                    className="rd-col"
                    title={`${v}s/câu`}
                    style={{
                      flex: 1,
                      height: `${Math.max(8, Math.min(100, toPct(v)))}%`,
                      borderRadius: 2,
                      background: speedColor(v),
                      opacity: 0.8,
                      animationDelay: `${400 + k * 40}ms`,
                    }}
                  />
                ))}
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 8, flexWrap: "wrap" }}>
                <span style={sub}>{s.recent.length} bài gần nhất</span>
                {s.delta !== null && s.delta !== 0 && (
                  <span style={{ ...sub, fontWeight: 700, color: s.delta < 0 ? "var(--accent-green)" : "var(--accent-red)" }}>
                    {s.delta < 0 ? `↓ nhanh hơn ${-s.delta}s` : `↑ chậm hơn ${s.delta}s`} so với trước
                  </span>
                )}
              </div>
            </>
          )}
        </>
      )}
    </Card>
  );
}

// ── Dạng câu hỏi ────────────────────────────────────────────────────────────

export function KindsCard({ d, i }: { d: ReadingDashboard; i: number }) {
  const withData = d.kinds.filter((k) => k.pct !== null);
  return (
    <Card i={i}>
      <div>
        <h3 style={h3}>Dạng câu hỏi</h3>
        <p style={sub}>Tỉ lệ đúng theo dạng câu, xếp từ yếu nhất. Chỉ tính lần đầu làm mỗi bài.</p>
      </div>
      {withData.length === 0 ? (
        <p style={sub}>
          Part 7 có 6 dạng câu: Chi tiết, Suy luận, Ý chính, NOT true, Đồng nghĩa, Chèn câu. Làm vài bài là bạn sẽ thấy dạng mình yếu ở đây.
        </p>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {withData.map((k) => (
            <div key={k.kind}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: 8, fontSize: FS.xs, marginBottom: 4 }}>
                <span style={{ color: "var(--text-primary)", fontWeight: 600 }}>
                  {k.label} <span style={{ color: "var(--text-muted)", fontWeight: 400 }}>({k.hint})</span>
                  {k.few && (
                    <span
                      title="Chưa đủ 5 câu — làm thêm để số này chắc hơn"
                      style={{ marginLeft: 6, fontSize: "0.65rem", background: "var(--bg-elevated)", color: "var(--text-muted)", padding: "1px 6px", borderRadius: 999 }}
                    >
                      ít dữ liệu
                    </span>
                  )}
                </span>
                <b style={{ color: scoreColor(k.pct!), fontVariantNumeric: "tabular-nums" }}>{k.pct}%</b>
              </div>
              <Track pct={k.pct!} color={scoreColor(k.pct!)} />
              <div style={{ ...sub, fontSize: "0.68rem", marginTop: 3 }}>
                Đúng {k.correct}/{k.answered} câu
              </div>
            </div>
          ))}
          {withData.length < d.kinds.length && (
            <p style={{ ...sub, fontSize: "0.68rem" }}>
              Chưa gặp: {d.kinds.filter((k) => k.pct === null).map((k) => k.label).join(", ")}
            </p>
          )}
        </div>
      )}
    </Card>
  );
}

// ── Hoạt động 28 ngày ───────────────────────────────────────────────────────

export function ActivityCard({ d, i }: { d: ReadingDashboard; i: number }) {
  const max = Math.max(1, ...d.activity.map((a) => a.count));
  return (
    <Card i={i}>
      <div>
        <h3 style={h3}>Hoạt động 28 ngày</h3>
        <p style={sub}>Có đọc {d.activeDays}/28 ngày</p>
      </div>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 3, height: 44 }}>
        {d.activity.map(({ key, count }, k) => (
          <div
            key={key}
            className={count ? "rd-col" : undefined}
            title={`${key.split("-").reverse().slice(0, 2).join("/")}: ${count} bài`}
            style={{
              flex: 1,
              height: count === 0 ? 3 : `${Math.max(14, Math.round((count / max) * 100))}%`,
              background: count === 0 ? "var(--bg-elevated)" : "var(--accent-primary)",
              opacity: count === 0 ? 1 : Math.max(0.4, count / max),
              borderRadius: 2,
              animationDelay: `${400 + k * 15}ms`,
            }}
          />
        ))}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between" }}>
        <span style={{ ...sub, fontSize: "0.65rem" }}>28 ngày trước</span>
        <span style={{ ...sub, fontSize: "0.65rem" }}>Hôm nay</span>
      </div>
    </Card>
  );
}
