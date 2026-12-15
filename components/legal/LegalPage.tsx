import Link from "next/link";
import { Footer } from "@/components/layout/Footer";
import { EFFECTIVE_DATE, LEGAL_LINKS, TODO } from "@/lib/legal/info";

// Cùng bảng màu với /home và trang đăng ký.
const CREAM  = "#FFFDF6";
const INK    = "#3D2B1F";
const SEPIA  = "#6B4C2A";
// Đậm hơn #C4622D cũ để chữ/nút đạt tương phản WCAG AA (≥4.5) trên nền kem.
const TERRA  = "#A84E1E";
const MUTED  = "#76604B";
const BORDER = "#D9C9B8";
const SERIF  = "var(--font-display,'Lora',Georgia,serif)";

/** Khung chung của 4 trang chính sách: tiêu đề, ngày hiệu lực, nội dung, footer. */
export function LegalPage({
  title,
  intro,
  showEffectiveDate = true,
  children,
}: {
  title: string;
  intro?: React.ReactNode;
  showEffectiveDate?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", background: CREAM, color: INK }}>
      <style>{`
        .legal-prose h2 { font-family: ${SERIF}; font-size: 1.15rem; font-weight: 700; color: ${INK}; margin: 2rem 0 0.6rem; }
        .legal-prose h3 { font-size: 0.95rem; font-weight: 700; color: ${INK}; margin: 1.25rem 0 0.4rem; }
        .legal-prose p, .legal-prose li { font-size: 0.92rem; line-height: 1.75; color: ${SEPIA}; }
        .legal-prose p { margin: 0 0 0.75rem; }
        .legal-prose ul, .legal-prose ol { margin: 0 0 0.75rem; padding-left: 1.3rem; }
        .legal-prose ul { list-style: disc; }
        .legal-prose ol { list-style: decimal; }
        .legal-prose li { margin-bottom: 0.3rem; }
        .legal-prose a { color: ${TERRA}; font-weight: 600; text-decoration: underline; text-underline-offset: 2px; }
        .legal-prose strong { color: ${INK}; }
        .legal-prose table { width: 100%; border-collapse: collapse; margin: 0 0 1rem; font-size: 0.86rem; }
        .legal-prose th, .legal-prose td { border: 1px solid ${BORDER}; padding: 8px 10px; text-align: left; vertical-align: top; color: ${SEPIA}; line-height: 1.6; }
        .legal-prose th { background: #F5EFE6; color: ${INK}; font-weight: 700; }
      `}</style>

      <main style={{ flex: 1, width: "100%", maxWidth: 760, margin: "0 auto", padding: "clamp(1.5rem,5vw,3rem) 1.25rem 3rem" }}>
        <Link href="/home" style={{ fontSize: "0.8rem", color: MUTED, textDecoration: "none" }}>
          ← Về trang chủ
        </Link>

        <h1 style={{ fontFamily: SERIF, fontSize: "clamp(1.6rem,4vw,2.1rem)", fontWeight: 700, color: INK, margin: "1rem 0 0.4rem", lineHeight: 1.3 }}>
          {title}
        </h1>
        {showEffectiveDate && (
          <p style={{ fontSize: "0.8rem", color: MUTED, margin: 0 }}>Có hiệu lực từ ngày {EFFECTIVE_DATE}</p>
        )}

        <div className="legal-prose" style={{ marginTop: "1.5rem" }}>
          {intro && <p>{intro}</p>}
          {children}
        </div>

        <nav
          aria-label="Các trang chính sách"
          style={{ marginTop: "2.5rem", paddingTop: "1.25rem", borderTop: `1px solid ${BORDER}`, display: "flex", flexWrap: "wrap", gap: "0.5rem 1.25rem" }}
        >
          {LEGAL_LINKS.map((l) => (
            <Link key={l.href} href={l.href} style={{ fontSize: "0.82rem", color: TERRA, textDecoration: "none", fontWeight: 600 }}>
              {l.label}
            </Link>
          ))}
        </nav>
      </main>

      {/* Màu chữ mờ mặc định của theme quá nhạt trên nền kem (Lighthouse: tương phản 2.6) */}
      <div style={{ ["--text-muted" as string]: "#6B4C2A", ["--border" as string]: "#D9C9B8" }}>
        <Footer />
      </div>
    </div>
  );
}

/** Hiện giá trị; nếu còn là "[CẦN ĐIỀN]" thì tô nổi để owner dễ thấy. */
export function Fill({ value }: { value: string }) {
  if (value !== TODO) return <>{value}</>;
  return <mark style={{ background: "#FAE8DB", color: TERRA, padding: "0 4px", borderRadius: 3 }}>{TODO}</mark>;
}
