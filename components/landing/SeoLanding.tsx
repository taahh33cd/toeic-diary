import type { Metadata } from "next";
import Link from "next/link";
import { LandingHeader } from "@/components/home/LandingHeader";
import { Footer } from "@/components/layout/Footer";
import { PLANS, perMonth } from "@/lib/payment/khoa0-plans";
import { getLandingPage, type LandingSection } from "@/lib/seo/landing-pages";
import { LANDING_LINKS } from "@/lib/seo/landing-links";
import { DEFAULT_OG_IMAGES } from "@/lib/seo/og";
import { ORGANIZATION, jsonLdHtml } from "@/lib/seo/schema";
import { SITE_URL } from "@/lib/legal/info";
import { DICTATION_SAMPLES, samplePath } from "@/lib/seo/dictation-samples";

// Cùng bảng màu trang home; TERRA là bản đậm đạt tương phản AA (xem docs/seo-home.md).
const INK = "#3D2B1F", SEPIA = "#6B4C2A", TERRA = "#A84E1E", CREAM = "#FFFDF6", BEIGE = "#F5EFE6", BORDER = "#D9C9B8";
const SERIF = "var(--font-lora, 'Lora', Georgia, serif)";

/** metadata cho app/<slug>/page.tsx */
export function landingMetadata(slug: string): Metadata {
  const p = getLandingPage(slug);
  return {
    title: { absolute: p.title },
    description: p.description,
    alternates: { canonical: `/${p.slug}` },
    openGraph: { title: p.title, description: p.description, url: `/${p.slug}`, siteName: "TOEIC Diary", locale: "vi_VN", type: "article", images: DEFAULT_OG_IMAGES },
    twitter: { card: "summary_large_image", title: p.title, description: p.description, images: DEFAULT_OG_IMAGES },
  };
}

function Section({ s }: { s: LandingSection }) {
  return (
    <section className="mt-12">
      <h2 className="font-bold m-0 mb-4" style={{ fontFamily: SERIF, fontSize: "clamp(22px, 3.4vw, 28px)", lineHeight: 1.3, color: INK }}>{s.h2}</h2>
      {s.paragraphs?.map((t) => (
        <p key={t} className="leading-relaxed m-0 mb-4 text-[16.5px]" style={{ color: SEPIA }}>{t}</p>
      ))}
      {s.bullets && (
        <ul className="list-disc m-0 mb-4 pl-6 flex flex-col gap-2 text-[16.5px] leading-relaxed" style={{ color: SEPIA }}>
          {s.bullets.map((b) => <li key={b}>{b}</li>)}
        </ul>
      )}
      {s.items && (
        <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(280px, 100%), 1fr))" }}>
          {s.items.map((it) => (
            <div key={it.title} className="rounded-2xl p-5" style={{ background: BEIGE, border: `1px solid ${BORDER}` }}>
              <h3 className="m-0 mb-1.5 text-[17px] font-bold" style={{ color: INK }}>{it.title}</h3>
              <p className="m-0 leading-relaxed text-[15.5px]" style={{ color: SEPIA }}>{it.text}</p>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

/** Trang đích SEO dựng từ lib/seo/landing-pages.ts. Trang tĩnh, không cần biết ai đang xem. */
export function SeoLanding({ slug }: { slug: string }) {
  const p = getLandingPage(slug);
  const fromPrice = Math.round(Math.min(...PLANS.map(perMonth)) / 1000);
  const related = LANDING_LINKS.filter((l) => l.href !== `/${slug}`);
  // Bài chép chính tả mẫu công khai: cả 5 bài ở trang chép chính tả / luyện nghe, bài cùng Part ở trang Part.
  const samples = DICTATION_SAMPLES.filter(
    (x) => slug === "chep-chinh-ta-toeic" || slug === "luyen-nghe-toeic" || slug === `toeic-part-${x.part}`,
  );

  const jsonLd = [
    ORGANIZATION,
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Trang chủ", item: `${SITE_URL}/` },
        { "@type": "ListItem", position: 2, name: p.label, item: `${SITE_URL}/${p.slug}` },
      ],
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: p.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    },
  ];

  return (
    <div className="min-h-screen flex flex-col" style={{ background: CREAM, color: INK }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdHtml(jsonLd)} />
      <LandingHeader isLoggedIn={false} />

      <main className="flex-1 w-full max-w-[860px] mx-auto px-5 pt-8 pb-16">
        <nav aria-label="Breadcrumb" className="text-sm mb-6" style={{ color: SEPIA }}>
          <Link href="/" className="inline-flex items-center min-h-8 no-underline" style={{ color: TERRA }}>Trang chủ</Link>
          <span className="mx-2" aria-hidden>›</span>
          <span>{p.label}</span>
        </nav>

        <h1 className="font-bold m-0 mb-5" style={{ fontFamily: SERIF, fontSize: "clamp(30px, 5vw, 44px)", lineHeight: 1.18 }}>{p.h1}</h1>
        {p.intro.map((t) => (
          <p key={t} className="text-lg leading-relaxed m-0 mb-4" style={{ color: SEPIA }}>{t}</p>
        ))}
        <div className="flex flex-wrap gap-3 mt-6">
          <Link href="/auth/register" className="no-underline rounded-xl px-6 py-4 font-bold text-white" style={{ background: TERRA }}>Dùng thử miễn phí 120 phút →</Link>
          <Link href="/kiem-tra-trinh-do" className="no-underline rounded-xl px-5 py-3.5 font-bold" style={{ color: TERRA, border: `2px solid ${TERRA}` }}>Kiểm tra trình độ 5 phút</Link>
        </div>

        {samples.length > 0 && (
          <section className="mt-10 rounded-[22px] p-6" style={{ background: BEIGE, border: `1px solid ${BORDER}` }}>
            <h2 className="font-bold m-0 mb-2" style={{ fontFamily: SERIF, fontSize: "clamp(20px, 3vw, 24px)", color: INK }}>
              Làm thử chép chính tả ngay, không cần đăng ký
            </h2>
            <p className="m-0 mb-4 leading-relaxed" style={{ color: SEPIA }}>
              {samples.length > 1 ? `${samples.length} bài mẫu` : "Bài mẫu"} lấy từ đề ETS 2026 Test 1, audio gốc, chấm ngay từng từ.
            </p>
            <div className="flex flex-wrap gap-2.5">
              {samples.map((x) => (
                <Link key={x.slug} href={samplePath(x.slug)} className="no-underline inline-flex items-center min-h-11 rounded-xl px-4 font-bold text-[15px] text-white" style={{ background: TERRA }}>
                  {x.label} →
                </Link>
              ))}
            </div>
          </section>
        )}

        {p.sections.map((s) => <Section key={s.h2} s={s} />)}

        {/* Khoá 0 là sản phẩm chủ lực (docs/marketing.md) */}
        <section className="mt-14 rounded-[22px] p-7 text-center" style={{ background: INK, color: CREAM }}>
          <h2 className="m-0 mb-3 font-bold" style={{ fontFamily: SERIF, fontSize: "clamp(22px, 3.4vw, 28px)" }}>Gói Tự luyện: luyện không giới hạn chỉ từ {fromPrice}k/tháng</h2>
          <p className="m-0 mb-6 leading-relaxed" style={{ color: "#E9DCCB" }}>
            Mở toàn bộ chép chính tả, ngữ pháp, đọc hiểu, 20 đề thi thử ETS và nhật ký phân tích lỗi. Dùng thử 120 phút trước, không cần thẻ, không tự động trừ tiền.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/auth/register" className="no-underline rounded-xl px-6 py-4 font-bold" style={{ background: "#E8885C", color: INK }}>Mở nhật ký miễn phí →</Link>
            <Link href="/course#khoa-0" className="no-underline rounded-xl px-5 py-3.5 font-bold" style={{ color: CREAM, border: `2px solid ${CREAM}` }}>Xem bảng giá</Link>
          </div>
        </section>

        <section className="mt-14">
          <h2 className="font-bold m-0 mb-4" style={{ fontFamily: SERIF, fontSize: "clamp(22px, 3.4vw, 28px)", color: INK }}>Câu hỏi thường gặp</h2>
          <div className="flex flex-col gap-2.5">
            {p.faq.map((f) => (
              <details key={f.q} className="rounded-[14px] px-5 py-4" style={{ background: BEIGE }}>
                <summary className="cursor-pointer"><h3 className="inline text-base m-0">{f.q}</h3></summary>
                <p className="mt-2.5 mb-0 leading-relaxed" style={{ color: SEPIA }}>{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        <nav aria-label="Luyện thi TOEIC theo kỹ năng" className="mt-14">
          <h2 className="font-bold m-0 mb-4" style={{ fontFamily: SERIF, fontSize: 22, color: INK }}>Luyện thi TOEIC theo kỹ năng</h2>
          <div className="flex flex-wrap gap-2.5">
            {related.map((r) => (
              <Link key={r.href} href={r.href} className="no-underline inline-flex items-center min-h-11 rounded-full px-4 font-semibold text-[15px]" style={{ color: TERRA, border: `1.5px solid ${BORDER}`, background: CREAM }}>
                {r.label}
              </Link>
            ))}
            <Link href="/course" className="no-underline inline-flex items-center min-h-11 rounded-full px-4 font-semibold text-[15px]" style={{ color: TERRA, border: `1.5px solid ${BORDER}`, background: CREAM }}>Khoá học TOEIC</Link>
          </div>
        </nav>
      </main>

      {/* Màu chữ mờ mặc định của theme quá nhạt trên nền kem (Lighthouse: tương phản 2.6) */}
      <div style={{ ["--text-muted" as string]: SEPIA, ["--border" as string]: BORDER }}>
        <Footer />
      </div>
    </div>
  );
}
