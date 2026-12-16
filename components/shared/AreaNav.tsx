"use client";

import { usePathname } from "next/navigation";
import { BookOpen, ClipboardList, GraduationCap, Headphones, NotebookPen, Puzzle, Settings, type LucideIcon } from "lucide-react";
import { IntentLink as Link } from "@/components/shared/IntentLink";
import { activeArea, areasFor, type AreaId } from "@/lib/nav/areas";

const ICONS: Record<AreaId, LucideIcon> = {
  journal: NotebookPen,
  dictation: Headphones,
  grammar: GraduationCap,
  reading: BookOpen,
  subskills: Puzzle,
  tests: ClipboardList,
  admin: Settings,
};

/** Màu theo header của từng khu: chữ đang chọn, chữ mờ, gạch chân / viền nhấn. */
export type AreaNavColors = { fg: string; dim: string; accent: string };

const cssVars = (c: AreaNavColors) =>
  ({ ["--an-fg" as string]: c.fg, ["--an-dim" as string]: c.dim, ["--an-accent" as string]: c.accent }) as React.CSSProperties;

// Class viết nguyên chuỗi để Tailwind quét được
const LABEL_FROM = { xl: "hidden xl:inline", "2xl": "hidden 2xl:inline" } as const;

/**
 * Thanh chuyển khu trên header (≥1024px). Hẹp hơn mốc `labelsFrom` thì chỉ còn icon
 * (rê chuột hiện tên). Header có tab riêng của khu dùng "2xl" (1536px) để tên khu
 * cạnh logo không bị cắt. Tự kéo cao bằng header để gạch chân nằm ở đáy.
 */
export function AreaNav({ colors, role, labelsFrom = "xl" }: { colors: AreaNavColors; role?: string | null; labelsFrom?: keyof typeof LABEL_FROM }) {
  const current = activeArea(usePathname());
  return (
    <nav aria-label="Areas" className="hidden lg:flex self-stretch shrink-0" style={cssVars(colors)}>
      {areasFor(role).map((a) => {
        const Icon = ICONS[a.id];
        const on = a.id === current;
        return (
          <Link
            key={a.id}
            href={a.href}
            title={a.label.en}
            aria-label={a.label.en}
            aria-current={on ? "page" : undefined}
            className={`flex items-center gap-1.5 px-2.5 border-b-2 text-sm font-semibold whitespace-nowrap transition-colors ${
              on
                ? "text-[var(--an-fg)] border-[var(--an-accent)]"
                : "text-[var(--an-dim)] border-transparent hover:text-[var(--an-fg)]"
            }`}
            style={{ textDecoration: "none", paddingTop: 2 }}
          >
            <Icon size={16} aria-hidden="true" className="shrink-0" />
            <span className={LABEL_FROM[labelsFrom]}>{a.label.en}</span>
          </Link>
        );
      })}
    </nav>
  );
}

/** Bảng chọn khu dạng lưới 2 cột cho menu ☰ (<1024px). */
export function AreaGrid({ colors, role, onNavigate }: { colors: AreaNavColors; role?: string | null; onNavigate?: () => void }) {
  const current = activeArea(usePathname());
  return (
    <div style={cssVars(colors)}>
      <p className="m-0 px-1 pt-1 pb-2 text-[10.5px] font-bold uppercase tracking-[0.1em] text-[var(--an-dim)]">Go to</p>
      <div className="grid grid-cols-2 gap-2">
        {areasFor(role).map((a) => {
          const Icon = ICONS[a.id];
          const on = a.id === current;
          return (
            <Link
              key={a.id}
              href={a.href}
              onClick={onNavigate}
              aria-current={on ? "page" : undefined}
              className="flex flex-col items-start gap-2 p-3 rounded-xl transition-colors hover:bg-white/10"
              style={{
                textDecoration: "none",
                background: on ? "rgba(255,255,255,0.1)" : "rgba(255,255,255,0.05)",
                boxShadow: on ? "inset 0 0 0 2px var(--an-accent)" : "none",
              }}
            >
              <span
                className="grid place-items-center w-[34px] h-[34px] rounded-[9px]"
                style={{ background: on ? "var(--an-accent)" : "rgba(255,255,255,0.08)", color: on ? "rgba(0,0,0,0.78)" : "var(--an-fg)" }}
              >
                <Icon size={17} aria-hidden="true" />
              </span>
              <span className="min-w-0">
                <span className="block text-[14.5px] font-bold text-[var(--an-fg)]">{a.label.en}</span>
                <span className="block text-xs mt-px text-[var(--an-dim)]">{a.desc.en}</span>
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
