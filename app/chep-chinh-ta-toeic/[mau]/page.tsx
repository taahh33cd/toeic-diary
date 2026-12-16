import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LandingHeader } from "@/components/home/LandingHeader";
import { Footer } from "@/components/layout/Footer";
import { PracticeClient } from "@/components/practice/PracticeClient";
import { findDictationLesson, lessonKeyVocab, toPracticeLessonData } from "@/lib/dictation/lesson-data";
import { DICTATION_SAMPLES, SAMPLE_BASE, samplePath } from "@/lib/seo/dictation-samples";
import { PLANS, perMonth } from "@/lib/payment/khoa0-plans";
import { DEFAULT_OG_IMAGES } from "@/lib/seo/og";
import { ORGANIZATION, jsonLdHtml } from "@/lib/seo/schema";
import { SITE_URL } from "@/lib/legal/info";

// Trang công khai, giống nhau cho mọi người: dựng khi có lượt xem đầu tiên rồi cache 1 ngày.
export const revalidate = 86400;

const INK = "#3D2B1F", SEPIA = "#6B4C2A", TERRA = "#A84E1E", CREAM = "#FFFDF6", BEIGE = "#F5EFE6", BORDER = "#D9C9B8";
const SERIF = "var(--font-lora, 'Lora', Georgia, serif)";

const findSample = (slug: string) => DICTATION_SAMPLES.find((s) => s.slug === slug);

export async function generateMetadata({ params }: { params: Promise<{ mau: string }> }): Promise<Metadata> {
  const sample = findSample((await params).mau);
  if (!sample) return {};
  const title = `Chép chính tả TOEIC ${sample.label} – làm thử miễn phí – TOEIC Diary`;
  const description = `Làm thử bài chép chính tả TOEIC ${sample.label} với audio đề ETS thật: nghe, điền từ hoặc chép cả câu, chấm ngay từng từ. Miễn phí, không cần đăng ký.`;
  const url = samplePath(sample.slug);
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, siteName: "TOEIC Diary", locale: "vi_VN", type: "article", images: DEFAULT_OG_IMAGES },
    twitter: { card: "summary_large_image", title, description, images: DEFAULT_OG_IMAGES },
  };
}

/** Bài chép chính tả mẫu công khai — chế độ khách (components/practice/guest.ts). */
export default async function DictationSamplePage({ params }: { params: Promise<{ mau: string }> }) {
  const sample = findSample((await params).mau);
  if (!sample) notFound();

  const lesson = await findDictationLesson(sample.lessonId);
  if (!lesson || lesson.part.partNumber !== sample.part) notFound();

  const idx = DICTATION_SAMPLES.indexOf(sample);
  const next = DICTATION_SAMPLES[idx + 1];
  const others = DICTATION_SAMPLES.filter((s) => s.slug !== sample.slug);
  const fromPrice = Math.round(Math.min(...PLANS.map(perMonth)) / 1000);
  const levels = sample.part <= 2 ? "2 cấp: điền từ và chép cả câu" : "3 cấp: điền từ, nhiều chỗ trống và chép cả câu";

  const jsonLd = [
    ORGANIZATION,
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Trang chủ", item: `${SITE_URL}/` },
        { "@type": "ListItem", position: 2, name: "Chép chính tả TOEIC", item: `${SITE_URL}${SAMPLE_BASE}` },
        { "@type": "ListItem", position: 3, name: sample.label, item: `${SITE_URL}${samplePath(sample.slug)}` },
      ],
    },
  ];

  return (
    <div className="min-h-screen flex flex-col" style={{ background: CREAM, color: INK }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdHtml(jsonLd)} />
      <LandingHeader isLoggedIn={false} />

      <main className="flex-1 w-full max-w-[1120px] mx-auto px-5 pt-8 pb-16">
        <nav aria-label="Breadcrumb" className="text-sm mb-6 flex flex-wrap items-center" style={{ color: SEPIA }}>
          <Link href="/" className="inline-flex items-center min-h-8 no-underline" style={{ color: TERRA }}>Trang chủ</Link>
          <span className="mx-2" aria-hidden>›</span>
          <Link href={SAMPLE_BASE} className="inline-flex items-center min-h-8 no-underline" style={{ color: TERRA }}>Chép chính tả TOEIC</Link>
          <span className="mx-2" aria-hidden>›</span>
          <span>{sample.label}</span>
        </nav>

        <h1 className="font-bold m-0 mb-3" style={{ fontFamily: SERIF, fontSize: "clamp(28px, 4.6vw, 40px)", lineHeight: 1.2 }}>
          Chép chính tả TOEIC {sample.label}: làm thử miễn phí
        </h1>
        <p className="text-[17px] leading-relaxed m-0 mb-2 max-w-[760px]" style={{ color: SEPIA }}>
          Bài mẫu lấy từ {lesson.part.testSet.name}, audio gốc. Nghe từng câu rồi gõ lại; bài có {levels}. Không cần đăng ký.
        </p>
        <p className="text-sm m-0 mb-8 max-w-[760px]" style={{ color: SEPIA }}>
          Bài mẫu không lưu kết quả. <Link href="/auth/register" style={{ color: TERRA, fontWeight: 600 }}>Mở nhật ký miễn phí</Link> để
          mọi bài được ghi lại, hoặc{" "}
          <Link href={`/auth/login?next=/practice/part-${sample.part}/${sample.lessonId}`} style={{ color: TERRA, fontWeight: 600 }}>đăng nhập</Link> để
          làm bài này trong nhật ký của bạn.
        </p>

        {/* Màu nhấn/chữ mờ mặc định của giao diện luyện (#4DA8DA, #7FA3B5) chỉ đạt tương phản ~2.6
            trên nền kem — trang công khai này dùng bản đậm cùng tông (≥4.5, WCAG AA). */}
        <div style={{ ["--practice-accent" as string]: "#22729F", ["--text-muted" as string]: "#4F7385" }}>
        <PracticeClient
          lesson={toPracticeLessonData(lesson, sample.part)}
          userId=""
          progressByLevel={{}}
          nextLessonUrl={next ? samplePath(next.slug) : null}
          keyVocab={lessonKeyVocab(lesson)}
          guest
        />
        </div>

        <section className="mt-14 rounded-[22px] p-7 text-center max-w-[860px] mx-auto" style={{ background: INK, color: CREAM }}>
          <h2 className="m-0 mb-3 font-bold" style={{ fontFamily: SERIF, fontSize: "clamp(22px, 3.4vw, 28px)" }}>
            Muốn luyện tiếp? Gói Tự luyện chỉ từ {fromPrice}k/tháng
          </h2>
          <p className="m-0 mb-6 leading-relaxed" style={{ color: "#E9DCCB" }}>
            Mở toàn bộ bài chép chính tả Part 1–4 trong 20 đề ETS, nhật ký ghi lại từng lỗi nghe và gợi ý bài sửa. Dùng thử 120 phút trước, không cần thẻ.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link href="/auth/register" className="no-underline rounded-xl px-6 py-4 font-bold" style={{ background: "#E8885C", color: INK }}>Mở nhật ký miễn phí →</Link>
            <Link href="/course#khoa-0" className="no-underline rounded-xl px-5 py-3.5 font-bold" style={{ color: CREAM, border: `2px solid ${CREAM}` }}>Xem bảng giá</Link>
          </div>
        </section>

        <nav aria-label="Bài mẫu khác" className="mt-12 max-w-[860px] mx-auto">
          <h2 className="font-bold m-0 mb-4" style={{ fontFamily: SERIF, fontSize: 22, color: INK }}>Bài chép chính tả mẫu khác</h2>
          <div className="flex flex-wrap gap-2.5">
            {others.map((s) => (
              <Link key={s.slug} href={samplePath(s.slug)} className="no-underline inline-flex items-center min-h-11 rounded-full px-4 font-semibold text-[15px]" style={{ color: TERRA, border: `1.5px solid ${BORDER}`, background: BEIGE }}>
                {s.label}
              </Link>
            ))}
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
