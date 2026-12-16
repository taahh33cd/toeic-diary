/**
 * Khu (zone) của Header dùng chung: Dictation (mặc định — gồm cả /test, /series,
 * Part Practice, Progress), Mock Tests (/skills), Roadmap. Quyết định tên khu
 * cạnh logo và các tab riêng của khu. Chuyển khu: AreaNav (lib/nav/areas.ts).
 * Kiểm tra: header-zones.test.ts
 */
export type ZoneTab = { href: string; label: string; match: string[] };
/** `area` = tên khu hiện cạnh logo TOEIC Diary trong header. */
export type HeaderZone = { href: string; label: string; area: string; tabs: ZoneTab[] };

const DICTATION: HeaderZone = {
  href: "/dictation",
  label: "Dictation",
  area: "Dictation",
  tabs: [
    { href: "/dictation", label: "Overview",      match: ["/dictation", "/test", "/series"] },
    { href: "/practice",  label: "Part Practice", match: ["/practice"] },
    { href: "/progress",  label: "Progress",      match: ["/progress"] },
  ],
};

const ZONES: HeaderZone[] = [
  { href: "/skills",  label: "Mock Tests", area: "Mock Tests", tabs: [] },
  { href: "/roadmap", label: "Roadmap",    area: "Roadmap",    tabs: [] },
];

const under = (pathname: string, base: string) => pathname === base || pathname.startsWith(base + "/");

export function headerZone(pathname: string): HeaderZone {
  return ZONES.find((z) => under(pathname, z.href)) ?? DICTATION;
}

/** href của tab đang chọn trong khu, hoặc null. */
export function activeZoneTab(zone: HeaderZone, pathname: string): string | null {
  return zone.tabs.find((t) => t.match.some((m) => under(pathname, m)))?.href ?? null;
}
