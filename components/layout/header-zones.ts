/**
 * Khu (zone) của Header dùng chung: Dictation (mặc định, gồm cả /test/*),
 * Luyện đề, Luyện tập theo Part, Tiến độ. Quyết định tên khu cạnh logo, nút Home và
 * danh sách nav. Kiểm tra: scripts/check-header-zones.ts
 */
/** `area` = tên khu hiện cạnh logo TOEIC Diary trong header. */
export type HeaderZone = { href: string; label: string; area: string };

const DICTATION: HeaderZone = { href: "/dictation", label: "Dictation", area: "Dictation" };

const ZONES: HeaderZone[] = [
  { href: "/skills",   label: "Luyện đề",            area: "Luyện đề" },
  { href: "/practice", label: "Luyện tập theo Part", area: "Luyện tập theo Part" },
  { href: "/progress", label: "Tiến độ",             area: "Tiến độ" },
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
