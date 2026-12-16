/**
 * Đường dẫn + tên ngắn các trang đích SEO. Tách khỏi lib/seo/landing-pages.ts
 * (nội dung dài) để component phía trình duyệt (AppRuntime) và Footer dùng
 * được mà không kéo theo cả nội dung.
 */
export const LANDING_LINKS = [
  { href: "/luyen-nghe-toeic", label: "Luyện nghe TOEIC" },
  { href: "/chep-chinh-ta-toeic", label: "Chép chính tả TOEIC" },
  { href: "/ngu-phap-toeic", label: "Ngữ pháp TOEIC" },
  { href: "/doc-hieu-toeic", label: "Đọc hiểu TOEIC Part 7" },
  { href: "/thi-thu-toeic", label: "Thi thử TOEIC online" },
  { href: "/toeic-part-1", label: "TOEIC Part 1" },
  { href: "/toeic-part-2", label: "TOEIC Part 2" },
  { href: "/toeic-part-3", label: "TOEIC Part 3" },
  { href: "/toeic-part-4", label: "TOEIC Part 4" },
] as const;

export const LANDING_PATHS: readonly string[] = LANDING_LINKS.map((l) => l.href);
