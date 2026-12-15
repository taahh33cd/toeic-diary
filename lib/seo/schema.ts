/**
 * JSON-LD dùng chung (trang home, /course). Một nguồn để tên, giá, logo khớp
 * nhau giữa các trang.
 */
import { PLANS } from "@/lib/payment/khoa0-plans";
import { COURSES } from "@/components/course/courses";
import { CONTACT, SITE_NAME, SITE_URL } from "@/lib/legal/info";

const ORG_ID = `${SITE_URL}/#organization`;
const LOGO = `${SITE_URL}/icon-512.png`;

export const ORGANIZATION = {
  "@context": "https://schema.org",
  "@type": "Organization",
  "@id": ORG_ID,
  name: SITE_NAME,
  url: SITE_URL,
  logo: LOGO,
  sameAs: [CONTACT.facebookUrl],
};

const PROVIDER = { "@type": "Organization", "@id": ORG_ID, name: SITE_NAME, url: SITE_URL, logo: LOGO };

/** Khoá 0 – Gói Tự luyện (3 gói theo tháng). */
export const KHOA0_COURSE = {
  "@type": "Course",
  name: "Khoá 0 – Gói Tự luyện TOEIC",
  description:
    "Tự luyện TOEIC online: chép chính tả Part 1–4, ngữ pháp Part 5–6, đọc hiểu Part 7, đề ETS 2024/2026, nhật ký theo dõi năng lực và AI chấm Writing/Speaking.",
  inLanguage: "vi",
  url: `${SITE_URL}/course#khoa-0`,
  provider: PROVIDER,
  offers: PLANS.map((p) => ({
    "@type": "Offer",
    name: `Gói Tự luyện ${p.label}`,
    price: p.price,
    priceCurrency: "VND",
    category: "Subscription",
    url: `${SITE_URL}/course/khoa-0?plan=${p.months}`,
    availability: "https://schema.org/InStock",
  })),
  hasCourseInstance: { "@type": "CourseInstance", courseMode: "online", courseWorkload: "PT30M" },
};

/** Khoá 1–3 (có giáo viên), từ components/course/courses.ts. */
const TEACHER_COURSES = COURSES.map((c) => ({
  "@type": "Course",
  name: c.seo.name,
  description: `${c.subtitle}. ${c.features.join(". ")}.`,
  inLanguage: "vi",
  url: `${SITE_URL}/course#khoa-${c.id}`,
  provider: PROVIDER,
  offers: {
    "@type": "Offer",
    category: "Paid",
    priceCurrency: "VND",
    price: c.seo.priceVnd,
    priceSpecification: {
      "@type": "UnitPriceSpecification",
      price: c.seo.priceVnd,
      priceCurrency: "VND",
      unitText: c.seo.unitText,
    },
    url: `${SITE_URL}/course#khoa-${c.id}`,
    availability: "https://schema.org/InStock",
  },
  hasCourseInstance: {
    "@type": "CourseInstance",
    courseMode: c.seo.mode,
    courseSchedule: { "@type": "Schedule", repeatFrequency: "P1W", description: c.schedule },
    ...(c.seo.location
      ? { location: { "@type": "Place", name: c.seo.name, address: { "@type": "PostalAddress", streetAddress: c.seo.location, addressCountry: "VN" } } }
      : {}),
  },
}));

/** Danh sách khoá học cho trang /course. */
export const COURSE_LIST = {
  "@context": "https://schema.org",
  "@type": "ItemList",
  name: "Khoá học TOEIC tại TOEIC Diary",
  itemListElement: [KHOA0_COURSE, ...TEACHER_COURSES].map((item, i) => ({
    "@type": "ListItem",
    position: i + 1,
    item,
  })),
};

/** Nhúng JSON-LD an toàn trong <script>. */
export function jsonLdHtml(data: unknown): { __html: string } {
  return { __html: JSON.stringify(data).replace(/</g, "\\u003c") };
}
