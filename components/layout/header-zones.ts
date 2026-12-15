/**
 * Khu (zone) của Header dùng chung: Dictation (mặc định, gồm cả /test/*),
 * Luyện đề, Luyện tập theo Part, Tiến độ. Quyết định tiêu đề, nút Home và
 * danh sách nav. Kiểm tra: scripts/check-header-zones.ts
 */
export type HeaderZone = { href: string; label: string; title: string };

const DICTATION: HeaderZone = { href: "/dictation", label: "Dictation", title: "TOEIC Dictation Diary" };

const ZONES: HeaderZone[] = [
  { href: "/skills",   label: "Luyện đề",            title: "TOEIC Test Diary" },
  { href: "/practice", label: "Luyện tập theo Part", title: "TOEIC Dictation Diary" },
  { href: "/progress", label: "Tiến độ",             title: "TOEIC Dictation Diary" },
];

/** Thứ tự nav; `divider` = vạch ngăn sau mục đó. */
export const NAV_HREFS = [
  { href: "/journal",          divider: false },
  { href: "/progress",         divider: true },
  { href: "/dictation",        divider: false },
  { href: "/grammar",          divider: false },
  { href: "/reading-practice", divider: false },
  { href: "/subskills",        divider: false },
  { href: "/skills",           divider: false },
] as const;

export function headerZone(pathname: string): HeaderZone {
  return ZONES.find((z) => pathname === z.href || pathname.startsWith(z.href + "/")) ?? DICTATION;
}

/**
 * Bỏ mục trùng với khu đang đứng: ở khu Dictation thì Dictation đã là nút Home;
 * ở Luyện đề thì bỏ Luyện đề. Khu Practice/Tiến độ giữ nguyên như Dictation.
 */
export function headerNavHrefs(pathname: string): string[] {
  const zone = headerZone(pathname);
  const hide = zone.href === "/skills" ? "/skills" : "/dictation";
  return NAV_HREFS.map((l) => l.href).filter((h) => h !== hide);
}
