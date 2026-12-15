import type { Metadata } from "next";
import { DEFAULT_OG_IMAGES } from "@/lib/seo/og";
import { COURSE_LIST, ORGANIZATION, jsonLdHtml } from "@/lib/seo/schema";
import { getCurrentUser } from "@/lib/supabase/server";
import { LandingHeader } from "@/components/home/LandingHeader";
import { Footer } from "@/components/layout/Footer";
import { CourseCards } from "@/components/course/CourseCards";
import { tuLuyenStatus } from "@/components/course/TuLuyenPlans";
import { prisma } from "@/lib/db/prisma";

export const dynamic = "force-dynamic";

const TITLE = "Khoá học TOEIC online & học nhóm Hà Nội – TOEIC Diary";
const DESCRIPTION =
  "Chọn khoá TOEIC phù hợp: Gói Tự luyện online từ 25k/tháng, học 1-1 với giáo viên, tự luyện có hướng dẫn hoặc học nhóm nhỏ tại Hà Nội.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "/course" },
  openGraph: { title: TITLE, description: DESCRIPTION, url: "/course", siteName: "TOEIC Diary", locale: "vi_VN", type: "website", images: DEFAULT_OG_IMAGES },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: DEFAULT_OG_IMAGES },
};

const CREAM  = "#FFFDF6";
const INK    = "#3D2B1F";
const SEPIA  = "#6B4C2A";
// Đậm hơn #C4622D cũ để chữ/nút đạt tương phản WCAG AA (≥4.5) trên nền kem.
const TERRA  = "#A84E1E";
const BORDER = "#D9C9B8";
const SERIF  = "var(--font-display,'Lora',Georgia,serif)";

export default async function CoursePage() {
  const user = await getCurrentUser();
  const isLoggedIn = !!user;
  const profile = user
    ? await prisma.profile
        .findUnique({ where: { id: user.id }, select: { enrolledCourses: true, premiumUntil: true } })
        .catch(() => null)
    : null;

  return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", background: CREAM, color: INK }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLdHtml([ORGANIZATION, COURSE_LIST])} />
      <LandingHeader isLoggedIn={isLoggedIn} />

      <main style={{ flex: 1 }}>

        {/* Hero */}
        <section
          style={{
            // Không dùng nền nhiễu hạt SVG (feTurbulence) ở đây: khối hero là phần tử
            // LCP, vẽ filter đó làm LCP chậm ~2.5s trên mobile mà gần như không thấy.
            background: CREAM,
            borderBottom: `1px solid ${BORDER}`,
            padding: "clamp(2.5rem,6vw,4rem) clamp(1rem,4vw,2rem)",
            textAlign: "center",
          }}
        >
          {/* Tag */}
          <div
            style={{
              display: "inline-flex", alignItems: "center", gap: 6,
              padding: "4px 14px",
              border: `1.5px solid ${TERRA}55`,
              borderRadius: 4, marginBottom: "1.5rem",
              background: "#FAE8DB",
            }}
          >
            <span style={{ fontSize: "0.65rem", fontWeight: 700, letterSpacing: "0.14em", textTransform: "uppercase", color: TERRA }}>
              2 kỹ năng · Nghe · Đọc · TOEIC
            </span>
          </div>

          <h1
            style={{
              fontFamily: SERIF,
              fontSize: "clamp(1.75rem,5vw,2.75rem)",
              fontWeight: 700, color: INK, lineHeight: 1.25,
              marginBottom: "0.875rem",
              maxWidth: 600, marginLeft: "auto", marginRight: "auto",
            }}
          >
            Khoá học TOEIC<br />có người đồng hành
          </h1>

          <p
            style={{
              fontSize: "clamp(0.88rem,2vw,1rem)",
              color: SEPIA, maxWidth: 500,
              margin: "0 auto",
              lineHeight: 1.8,
            }}
          >
            Gói Tự luyện online từ 25k/tháng, hoặc học có giáo viên: 1-1 cá nhân, tự học có hướng dẫn, nhóm nhỏ offline.
            <br />
            Chọn cái phù hợp với lịch và mục tiêu của bạn.
          </p>
        </section>

        {/* Course cards + shared benefits + contact modal */}
        <CourseCards planStatus={tuLuyenStatus(profile)} />

      </main>

      {/* Màu chữ mờ mặc định của theme quá nhạt trên nền kem (Lighthouse: tương phản 2.6) */}
      <div style={{ ["--text-muted" as string]: "#6B4C2A", ["--border" as string]: "#D9C9B8" }}>
        <Footer />
      </div>
    </div>
  );
}
