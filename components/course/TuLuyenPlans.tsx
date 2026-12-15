import Link from "next/link";
import {
  PLANS,
  PRODUCT_NAME,
  DEFAULT_PLAN,
  daysLeft,
  fmtDateVn,
  fmtK,
  fmtVnd,
  perMonth,
} from "@/lib/payment/khoa0-plans";

const CREAM = "#FFFDF6";
const BEIGE = "#FAE8DB";
const INK = "#3D2B1F";
const SEPIA = "#6B4C2A";
// Đậm hơn #C4622D cũ để chữ/nút đạt tương phản WCAG AA (≥4.5) trên nền kem.
const TERRA = "#A84E1E";
const MUTED = "#76604B";
const BORDER = "#D9C9B8";
const SERIF = "var(--font-display,'Lora',Georgia,serif)";

const FEATURES = [
  "Toàn bộ bộ đề ETS — luyện đề full test",
  "Luyện nghe chép chính tả Part 1–4 không giới hạn",
  "Ngữ pháp & đọc hiểu Part 7 không giới hạn",
  "AI chấm Writing & Speaking — 20 bài/tháng",
];

const cheapest = Math.min(...PLANS.map(perMonth));

export type TuLuyenStatus =
  | { kind: "none" }
  | { kind: "active"; until: string }
  | { kind: "expired"; until: string }
  | { kind: "lifetime" };

/** Plan status from the profile fields that carry it. */
export function tuLuyenStatus(
  profile: { enrolledCourses: number[]; premiumUntil: Date | null } | null | undefined,
): TuLuyenStatus {
  if (!profile) return { kind: "none" };
  if (profile.enrolledCourses.includes(0)) return { kind: "lifetime" };
  if (!profile.premiumUntil) return { kind: "none" };
  const until = profile.premiumUntil.toISOString();
  return profile.premiumUntil.getTime() > Date.now() ? { kind: "active", until } : { kind: "expired", until };
}

/**
 * Gói Tự luyện (Khoá 0) sales block: 3 plans + a big CTA. Renders a compact
 * "còn X ngày" card instead for people who already have the plan.
 * Hook-free so both server pages and client components can render it.
 */
export function TuLuyenPlans({ status = { kind: "none" } }: { status?: TuLuyenStatus }) {
  if (status.kind === "lifetime" || status.kind === "active") {
    const left = status.kind === "active" ? daysLeft(status.until) : null;
    return (
      <div
        style={{
          maxWidth: 560, margin: "0 auto", textAlign: "center",
          background: CREAM, border: `1.5px solid ${TERRA}55`, borderTop: `3px solid ${TERRA}`,
          borderRadius: 12, padding: "1.25rem 1.5rem",
        }}
      >
        <p style={{ fontSize: "0.7rem", fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase", color: TERRA, marginBottom: 6 }}>
          ☕ {PRODUCT_NAME}
        </p>
        {status.kind === "lifetime" ? (
          <p style={{ fontFamily: SERIF, fontSize: "1.15rem", fontWeight: 700, color: INK }}>Bạn có gói trọn đời 🎉</p>
        ) : (
          <>
            <p style={{ fontFamily: SERIF, fontSize: "1.15rem", fontWeight: 700, color: INK }}>
              Còn {left} ngày <span style={{ fontSize: "0.85rem", color: MUTED, fontWeight: 400 }}>(đến {fmtDateVn(status.until)})</span>
            </p>
            <Link
              href={`/course/khoa-0?plan=${DEFAULT_PLAN}`}
              style={{ display: "inline-block", marginTop: 10, fontSize: "0.82rem", fontWeight: 700, color: TERRA, textDecoration: "none" }}
            >
              Gia hạn sớm — cộng nối tiếp →
            </Link>
          </>
        )}
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 1000, margin: "0 auto" }}>
      <div style={{ textAlign: "center", marginBottom: "1.75rem" }}>
        <span style={{ display: "inline-block", fontSize: "0.62rem", fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: TERRA, background: BEIGE, border: `1px dashed ${TERRA}60`, padding: "3px 10px", borderRadius: 3, marginBottom: "0.9rem" }}>
          ☕ {PRODUCT_NAME}
        </span>
        <h2 style={{ fontFamily: SERIF, fontSize: "clamp(1.5rem,4.5vw,2.2rem)", fontWeight: 700, color: INK, lineHeight: 1.25, marginBottom: "0.6rem" }}>
          Luyện TOEIC không giới hạn<br />chỉ từ {fmtK(cheapest)}/tháng
        </h2>
        <p style={{ fontSize: "0.92rem", color: SEPIA, maxWidth: 520, margin: "0 auto", lineHeight: 1.7 }}>
          {status.kind === "expired"
            ? `Gói của bạn đã hết hạn ngày ${fmtDateVn(status.until)}. Kết quả cũ vẫn còn nguyên — gia hạn để luyện tiếp.`
            : "Rẻ hơn một ly cà phê mỗi tháng. Tự học theo tốc độ của bạn, không cần giáo viên."}
        </p>
      </div>

      <ul
        style={{
          listStyle: "none", padding: 0, margin: "0 auto 1.75rem", maxWidth: 640,
          display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(260px,100%),1fr))", gap: "8px 20px",
        }}
      >
        {FEATURES.map((f) => (
          <li key={f} style={{ display: "flex", gap: 8, fontSize: "0.86rem", color: SEPIA, lineHeight: 1.5 }}>
            <span style={{ color: TERRA, fontWeight: 700, flexShrink: 0 }}>✓</span>
            {f}
          </li>
        ))}
      </ul>

      <div
        style={{
          display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(220px,100%),1fr))",
          gap: "1rem", alignItems: "stretch",
        }}
      >
        {PLANS.map((p) => {
          const hot = !!p.recommended;
          const full = p.months * PLANS[0].price;
          const save = full - p.price;
          return (
            <Link
              key={p.months}
              href={`/course/khoa-0?plan=${p.months}`}
              style={{
                position: "relative", display: "flex", flexDirection: "column", alignItems: "center",
                textDecoration: "none", color: INK, textAlign: "center",
                background: hot ? BEIGE : CREAM,
                border: `${hot ? 2.5 : 1.5}px solid ${hot ? TERRA : BORDER}`,
                borderRadius: 12, padding: "1.5rem 1rem 1.25rem",
                boxShadow: hot ? "0 10px 32px rgba(196,98,45,0.18)" : "0 2px 10px rgba(61,43,31,0.06)",
              }}
            >
              {hot && (
                <span style={{ position: "absolute", top: -11, left: "50%", transform: "translateX(-50%)", fontSize: "0.62rem", fontWeight: 700, letterSpacing: "0.08em", textTransform: "uppercase", background: TERRA, color: "#fff", padding: "3px 10px", borderRadius: 4, whiteSpace: "nowrap" }}>
                  Khuyên dùng
                </span>
              )}
              <span style={{ fontSize: "0.85rem", fontWeight: 700, color: SEPIA }}>{p.label}</span>
              <span style={{ fontFamily: SERIF, fontSize: "1.9rem", fontWeight: 700, color: hot ? TERRA : INK, margin: "4px 0 2px" }}>
                {fmtVnd(p.price)}
              </span>
              <span style={{ fontSize: "0.78rem", color: MUTED }}>
                {p.months === 1 ? "Gia hạn theo tháng" : `~${fmtK(perMonth(p))}/tháng · tiết kiệm ${fmtK(save)}`}
              </span>
              <span
                style={{
                  marginTop: "1rem", width: "100%", padding: "10px 12px", borderRadius: 8,
                  background: hot ? TERRA : "transparent", color: hot ? "#fff" : TERRA,
                  border: `2px solid ${TERRA}`, fontWeight: 700, fontSize: "0.86rem",
                }}
              >
                Chọn gói {p.label} →
              </span>
            </Link>
          );
        })}
      </div>

      <div style={{ textAlign: "center", marginTop: "1.75rem" }}>
        <Link
          href={`/course/khoa-0?plan=${DEFAULT_PLAN}`}
          style={{
            display: "inline-block", padding: "14px 34px", borderRadius: 10,
            background: TERRA, color: "#fff", fontWeight: 700, fontSize: "1rem", textDecoration: "none",
            boxShadow: `0 6px 22px ${TERRA}55`,
          }}
        >
          {status.kind === "expired" ? "Gia hạn Gói Tự luyện →" : "Mở khoá Gói Tự luyện ngay →"}
        </Link>
        <p style={{ fontSize: "0.75rem", color: MUTED, marginTop: 10 }}>
          Chưa chắc? Dùng thử miễn phí 120 phút trước khi mua · Thanh toán bằng QR chuyển khoản
        </p>
      </div>
    </div>
  );
}
