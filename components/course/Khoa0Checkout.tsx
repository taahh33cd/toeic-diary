"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { PLANS, PRODUCT_NAME, fmtVnd, fmtK, perMonth, fmtDateVn, type PlanMonths } from "@/lib/payment/khoa0-plans";

const CREAM = "#FFFDF6";
const BEIGE = "#FAE8DB";
const INK = "#3D2B1F";
const SEPIA = "#6B4C2A";
const TERRA = "#C4622D";
const MUTED = "#9A8672";
const BORDER = "#D9C9B8";
const SERIF = "var(--font-display,'Lora',Georgia,serif)";

type Order = {
  mode: "payos" | "manual";
  code: string;
  amount: number;
  planMonths: number | null;
  checkoutUrl: string | null;
  qrUrl: string;
  bank: { label: string; account: string; owner: string };
};

type Phase = "loading" | "pending" | "submitted" | "paid" | "rejected" | "error";

export function Khoa0Checkout({
  initialPlan,
  activeUntil,
}: {
  initialPlan: PlanMonths;
  /** ISO expiry of a running subscription, if any (renewal adds on top). */
  activeUntil: string | null;
}) {
  const [plan, setPlan] = useState<PlanMonths>(initialPlan);
  const [phase, setPhase] = useState<Phase>("loading");
  const [order, setOrder] = useState<Order | null>(null);
  const [paidUntil, setPaidUntil] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Create (or re-use) the open order for the chosen plan.
  useEffect(() => {
    let cancelled = false;
    setPhase("loading");
    (async () => {
      try {
        const res = await fetch("/api/payment/khoa-0", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ months: plan }),
        });
        const data = await res.json();
        if (cancelled) return;
        if (data.status === "already_owned") {
          setPhase("paid");
        } else if (data.code) {
          setOrder(data as Order);
          if (data.planMonths && data.planMonths !== plan) setPlan(data.planMonths as PlanMonths);
          setPhase(data.status === "submitted" ? "submitted" : "pending");
        } else {
          setPhase("error");
        }
      } catch {
        if (!cancelled) setPhase("error");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [plan]);

  // Poll for confirmation (payOS: automatic; manual: admin approval).
  useEffect(() => {
    if (phase !== "pending" && phase !== "submitted") return;
    const iv = setInterval(async () => {
      try {
        const res = await fetch("/api/payment/khoa-0/status");
        const data = await res.json();
        if (data.status === "paid") {
          setPaidUntil(data.premiumUntil ?? null);
          setPhase("paid");
        } else if (data.status === "rejected") setPhase("rejected");
      } catch {
        /* keep polling */
      }
    }, 4000);
    return () => clearInterval(iv);
  }, [phase]);

  // On-page buyers already see this success screen, so mark the app-wide
  // celebration popup as seen to avoid showing it again on the next navigation.
  useEffect(() => {
    if (phase === "paid") {
      fetch("/api/me/course-unlock", { method: "POST" }).catch(() => {});
    }
  }, [phase]);

  const copy = useCallback((label: string, value: string) => {
    navigator.clipboard?.writeText(value).then(() => {
      setCopied(label);
      setTimeout(() => setCopied(null), 1500);
    });
  }, []);

  const submit = useCallback(async () => {
    setSubmitting(true);
    try {
      const res = await fetch("/api/payment/khoa-0/submit", { method: "POST" });
      if (res.ok) setPhase("submitted");
    } catch {
      /* ignore */
    } finally {
      setSubmitting(false);
    }
  }, []);

  // ── Success ───────────────────────────────────────────────────────────────
  if (phase === "paid") {
    return (
      <div style={{ maxWidth: 440, textAlign: "center", paddingTop: "2rem" }}>
        <div style={{ fontSize: "3rem", marginBottom: "0.75rem" }}>🎉</div>
        <h1 style={{ fontFamily: SERIF, fontSize: "1.5rem", fontWeight: 700, color: INK, marginBottom: "0.5rem" }}>
          Đã kích hoạt {PRODUCT_NAME}!
        </h1>
        <p style={{ fontSize: "0.9rem", color: SEPIA, lineHeight: 1.7, marginBottom: "1.5rem" }}>
          {paidUntil
            ? <>Toàn bộ bài luyện nghe, ngữ pháp và đọc hiểu đã mở khoá đến <strong>{fmtDateVn(paidUntil)}</strong>.</>
            : <>Toàn bộ bài luyện nghe, ngữ pháp và đọc hiểu giờ đã sẵn sàng.</>}
        </p>
        <Link
          href="/dictation"
          style={{
            display: "inline-block", padding: "12px 28px", borderRadius: 8,
            background: TERRA, color: "#fff", fontWeight: 700, fontSize: "0.9rem", textDecoration: "none",
          }}
        >
          Vào học ngay →
        </Link>
      </div>
    );
  }

  // ── Rejected ────────────────────────────────────────────────────────────────
  if (phase === "rejected") {
    return (
      <div style={{ maxWidth: 420, textAlign: "center", paddingTop: "2rem" }}>
        <div style={{ fontSize: "2rem", marginBottom: "0.5rem" }}>❌</div>
        <h1 style={{ fontFamily: SERIF, fontSize: "1.25rem", fontWeight: 700, color: INK, marginBottom: "0.5rem" }}>
          Đơn chưa được xác nhận
        </h1>
        <p style={{ fontSize: "0.88rem", color: SEPIA, lineHeight: 1.7 }}>
          Chưa xác nhận được khoản chuyển của bạn. Vui lòng kiểm tra lại hoặc
          liên hệ thầy/cô để được hỗ trợ.
        </p>
      </div>
    );
  }

  // ── Awaiting admin review (manual transfers only) ─────────────────────────────
  if (phase === "submitted" && order) {
    return (
      <div style={{ maxWidth: 440, textAlign: "center", paddingTop: "2rem" }}>
        <div style={{ fontSize: "2.5rem", marginBottom: "0.75rem" }}>⏳</div>
        <h1 style={{ fontFamily: SERIF, fontSize: "1.35rem", fontWeight: 700, color: INK, marginBottom: "0.5rem" }}>
          Đang chờ xác nhận
        </h1>
        <p style={{ fontSize: "0.9rem", color: SEPIA, lineHeight: 1.7, marginBottom: "1rem" }}>
          Cảm ơn bạn! Ngay khi kiểm tra được khoản chuyển {fmtVnd(order.amount)} (mã{" "}
          <strong>{order.code}</strong>), gói của bạn sẽ được kích hoạt — trang này sẽ tự cập nhật.
        </p>
        <Pulse label="Đang chờ admin duyệt…" />
      </div>
    );
  }

  const rows: { label: string; value: string; copyable?: boolean; highlight?: boolean }[] = order
    ? [
        { label: "Ngân hàng", value: order.bank.label },
        ...(order.bank.owner ? [{ label: "Chủ tài khoản", value: order.bank.owner }] : []),
        { label: "Số tài khoản", value: order.bank.account, copyable: true },
        { label: "Số tiền", value: fmtVnd(order.amount), copyable: true, highlight: true },
        { label: "Nội dung CK", value: order.code, copyable: true, highlight: true },
      ]
    : [];

  return (
    <div style={{ maxWidth: 480, width: "100%" }}>
      <div style={{ textAlign: "center", marginBottom: "1.25rem" }}>
        <h1 style={{ fontFamily: SERIF, fontSize: "1.4rem", fontWeight: 700, color: INK, marginBottom: "0.35rem" }}>
          {PRODUCT_NAME} ☕
        </h1>
        <p style={{ fontSize: "0.85rem", color: SEPIA, lineHeight: 1.6 }}>
          Mở khoá toàn bộ bài luyện nghe, ngữ pháp, đọc hiểu và đề ETS.
        </p>
        {activeUntil && (
          <p style={{ fontSize: "0.8rem", color: TERRA, marginTop: 8, fontWeight: 600 }}>
            Gói hiện tại còn hạn đến {fmtDateVn(activeUntil)} — mua thêm sẽ cộng nối tiếp.
          </p>
        )}
      </div>

      {/* Plan picker */}
      <div role="radiogroup" aria-label="Chọn gói" style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0,1fr))", gap: 8, marginBottom: "1rem" }}>
        {PLANS.map((p) => {
          const active = p.months === plan;
          return (
            <button
              key={p.months}
              role="radio"
              aria-checked={active}
              onClick={() => { if (!active && phase !== "loading") setPlan(p.months); }}
              style={{
                position: "relative", padding: "12px 6px 10px", borderRadius: 10, cursor: "pointer",
                background: active ? BEIGE : "#fff",
                border: `2px solid ${active ? TERRA : BORDER}`,
                color: INK, textAlign: "center",
              }}
            >
              {p.recommended && (
                <span style={{ position: "absolute", top: -9, left: "50%", transform: "translateX(-50%)", fontSize: "0.58rem", fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", background: TERRA, color: "#fff", padding: "2px 7px", borderRadius: 4, whiteSpace: "nowrap" }}>
                  Khuyên dùng
                </span>
              )}
              <div style={{ fontSize: "0.78rem", color: SEPIA, fontWeight: 600 }}>{p.label}</div>
              <div style={{ fontFamily: SERIF, fontSize: "1.05rem", fontWeight: 700, color: active ? TERRA : INK, marginTop: 2 }}>
                {fmtVnd(p.price)}
              </div>
              <div style={{ fontSize: "0.66rem", color: MUTED, marginTop: 2 }}>~{fmtK(perMonth(p))}/tháng</div>
            </button>
          );
        })}
      </div>

      {phase === "loading" && (
        <div style={{ padding: "3rem 0", textAlign: "center", color: MUTED, fontSize: "0.9rem" }}>Đang tạo đơn thanh toán…</div>
      )}

      {phase === "error" && (
        <div style={{ textAlign: "center", padding: "2rem 0" }}>
          <p style={{ fontSize: "0.9rem", color: SEPIA, marginBottom: "1rem" }}>⚠️ Không tạo được đơn thanh toán. Vui lòng thử lại.</p>
          <button
            onClick={() => window.location.reload()}
            style={{ padding: "10px 22px", borderRadius: 8, border: `2px solid ${TERRA}`, background: "transparent", color: TERRA, fontWeight: 700, cursor: "pointer" }}
          >
            Thử lại
          </button>
        </div>
      )}

      {phase === "pending" && order && (
        <div
          style={{
            background: CREAM, border: `1.5px solid ${TERRA}55`, borderTop: `3px solid ${TERRA}`,
            borderRadius: 12, padding: "1.25rem", boxShadow: "0 8px 32px rgba(196,98,45,0.12)",
          }}
        >
          <p style={{ fontSize: "0.82rem", color: SEPIA, lineHeight: 1.6, textAlign: "center", marginBottom: "1rem" }}>
            Quét mã QR bằng app ngân hàng (đã điền sẵn số tiền và nội dung).
          </p>

          <div style={{ textAlign: "center", marginBottom: "1.25rem" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={order.qrUrl}
              alt="Mã QR chuyển khoản"
              style={{ width: 240, maxWidth: "100%", border: `1px solid ${BORDER}`, borderRadius: 8, background: "#fff" }}
            />
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {rows.map((r) => (
              <div
                key={r.label}
                style={{
                  display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12,
                  padding: "8px 12px", borderRadius: 8,
                  background: r.highlight ? BEIGE : "transparent",
                  border: `1px ${r.highlight ? "dashed" : "solid"} ${r.highlight ? `${TERRA}55` : BORDER}`,
                }}
              >
                <span style={{ fontSize: "0.72rem", color: MUTED, textTransform: "uppercase", letterSpacing: "0.05em", flexShrink: 0 }}>
                  {r.label}
                </span>
                <span style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
                  <span style={{ fontSize: "0.86rem", fontWeight: 700, color: r.highlight ? TERRA : INK, wordBreak: "break-all", textAlign: "right" }}>
                    {r.value}
                  </span>
                  {r.copyable && (
                    <button
                      onClick={() => copy(r.label, r.value)}
                      style={{ flexShrink: 0, fontSize: "0.68rem", padding: "3px 8px", borderRadius: 6, border: `1px solid ${BORDER}`, background: "#fff", color: SEPIA, cursor: "pointer" }}
                    >
                      {copied === r.label ? "✓" : "Copy"}
                    </button>
                  )}
                </span>
              </div>
            ))}
          </div>

          {order.mode === "payos" ? (
            <div style={{ marginTop: "1.25rem", textAlign: "center" }}>
              <Pulse label="Hệ thống tự kích hoạt vài giây sau khi tiền về…" />
              {order.checkoutUrl && (
                <a
                  href={order.checkoutUrl}
                  style={{ display: "inline-block", marginTop: 12, fontSize: "0.8rem", color: TERRA, fontWeight: 600 }}
                >
                  Mở trang thanh toán payOS →
                </a>
              )}
            </div>
          ) : (
            <button
              onClick={submit}
              disabled={submitting}
              style={{
                width: "100%", marginTop: "1.25rem", padding: "12px 16px", borderRadius: 8,
                background: TERRA, color: "#fff", fontWeight: 700, fontSize: "0.9rem",
                border: "none", cursor: submitting ? "default" : "pointer", opacity: submitting ? 0.7 : 1,
              }}
            >
              {submitting ? "Đang gửi…" : "Tôi đã chuyển khoản →"}
            </button>
          )}
        </div>
      )}

      {phase === "pending" && order && (
        <p style={{ fontSize: "0.72rem", color: MUTED, textAlign: "center", lineHeight: 1.6, marginTop: "1rem" }}>
          ⚠️ Giữ đúng nội dung chuyển khoản <strong>{order.code}</strong> để hệ thống nhận đúng đơn của bạn.
        </p>
      )}

      <p style={{ fontSize: "0.72rem", color: MUTED, textAlign: "center", lineHeight: 1.6, marginTop: "1rem" }}>
        Bằng việc thanh toán, bạn đồng ý với{" "}
        <a href="/dieu-khoan-su-dung" target="_blank" style={{ color: SEPIA, textDecoration: "underline" }}>Điều khoản sử dụng</a>,{" "}
        <a href="/chinh-sach-bao-mat" target="_blank" style={{ color: SEPIA, textDecoration: "underline" }}>Chính sách bảo mật</a>{" "}
        và{" "}
        <a href="/thanh-toan-hoan-tien" target="_blank" style={{ color: SEPIA, textDecoration: "underline" }}>Thanh toán &amp; hoàn tiền</a>{" "}
        (không hoàn tiền sau khi kích hoạt, trừ lỗi hệ thống).
      </p>
    </div>
  );
}

function Pulse({ label }: { label: string }) {
  return (
    <div style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: "0.8rem", color: MUTED }}>
      <span style={{ width: 10, height: 10, borderRadius: "50%", background: TERRA, display: "inline-block", animation: "khoa0-pulse 1.2s ease-in-out infinite" }} />
      {label}
      <style>{`@keyframes khoa0-pulse { 0%,100% { opacity: 1; } 50% { opacity: 0.25; } }`}</style>
    </div>
  );
}
