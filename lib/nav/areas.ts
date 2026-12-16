/**
 * Các khu của web — nguồn duy nhất cho thanh chuyển khu (AreaNav / AreaGrid).
 * Tên lưu sẵn 2 thứ tiếng; hiện luôn dùng `en` cho tới khi có tính năng đổi ngôn ngữ.
 * Spec: docs/superpowers/specs/2026-12-16-area-nav-design.md
 */

export type AreaId = "journal" | "dictation" | "grammar" | "reading" | "subskills" | "tests" | "admin";
type Text = { en: string; vi: string };

export type Area = {
  id: AreaId;
  href: string;
  label: Text;
  desc: Text;
  /** Đường dẫn (ngoài href) cũng thuộc khu này. */
  also?: string[];
  /** Chỉ hiện cho các role này. */
  roles?: string[];
};

export const AREAS: Area[] = [
  { id: "journal",   href: "/journal",          label: { en: "Journal",    vi: "Nhật ký" },   desc: { en: "Your study log",              vi: "Nhật ký học tập" } },
  { id: "dictation", href: "/dictation",        label: { en: "Dictation",  vi: "Nghe chép" }, desc: { en: "Listen & type",               vi: "Nghe rồi chép lại" },
    also: ["/test", "/series", "/practice", "/progress"] },
  { id: "grammar",   href: "/grammar",          label: { en: "Grammar",    vi: "Ngữ pháp" },  desc: { en: "Rules & drills",              vi: "Quy tắc và bài luyện" } },
  { id: "reading",   href: "/reading-practice", label: { en: "Reading",    vi: "Đọc hiểu" },  desc: { en: "Passages & questions",        vi: "Bài đọc và câu hỏi" } },
  { id: "subskills", href: "/subskills",        label: { en: "Subskills",  vi: "Bổ trợ" },    desc: { en: "Fix one weak spot at a time", vi: "Chữa từng điểm yếu" } },
  { id: "tests",     href: "/skills",           label: { en: "Mock Tests", vi: "Luyện đề" },  desc: { en: "Full 4-skill exam practice",  vi: "Luyện đề đủ 4 kỹ năng" } },
  { id: "admin",     href: "/admin",            label: { en: "Admin",      vi: "Quản lý" },   desc: { en: "Teachers & admins only",      vi: "Dành cho giáo viên" },
    roles: ["teacher", "admin"] },
];

const under = (pathname: string, base: string) => pathname === base || pathname.startsWith(base + "/");

/** Khu đang đứng, hoặc null nếu trang không thuộc khu nào. */
export function activeArea(pathname: string): AreaId | null {
  const a = AREAS.find((x) => [x.href, ...(x.also ?? [])].some((b) => under(pathname, b)));
  return a?.id ?? null;
}

/** Các khu hiện cho một role (không truyền role → bỏ các khu giới hạn role). */
export function areasFor(role?: string | null): Area[] {
  return AREAS.filter((a) => !a.roles || (role != null && a.roles.includes(role)));
}
