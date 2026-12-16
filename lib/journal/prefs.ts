/**
 * Tuỳ chỉnh giao diện nhật ký (cột profiles.journal_prefs). Logic thuần —
 * dùng cho cả layout (server), API lưu và trang Cài đặt (client).
 * Spec: docs/superpowers/specs/2026-12-16-journal-customize-design.md
 */
import { DEFAULT_PRESET, PRESETS, PRESET_IDS, PRESET_VARS } from "./theme-presets.ts";

export type PaperStyle = "lines" | "grid" | "dots" | "plain";
export type HeadingFont = "hand" | "serif" | "sans";
export type ColorChoice =
  | { kind: "preset"; id: string }
  | { kind: "custom"; header: string; accent: string; paper: string };

export type JournalPrefs = {
  v: 1;
  color: ColorChoice;
  bookName?: string;
  paper?: PaperStyle;
  font?: HeadingFont;
};

export const BOOK_NAME_MAX = 32;
export const PAPER_STYLES: PaperStyle[] = ["lines", "grid", "dots", "plain"];
export const HEADING_FONTS: HeadingFont[] = ["hand", "serif", "sans"];
export const DEFAULT_PREFS: JournalPrefs = { v: 1, color: { kind: "preset", id: DEFAULT_PRESET } };

// ── Màu ──────────────────────────────────────────────────────────────────────

const HEX = /^#[0-9a-f]{6}$/i;
const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hex = (c: number[]) =>
  "#" + c.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, "0")).join("").toUpperCase();
export const mix = (a: string, b: string, t: number) => {
  const [x, y] = [rgb(a), rgb(b)];
  return hex(x.map((v, i) => v + (y[i] - v) * t));
};
const rgba = (h: string, a: number) => `rgba(${rgb(h).join(",")},${a})`;

function luminance(h: string): number {
  const [r, g, b] = rgb(h).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (hi + 0.05) / (lo + 0.05);
}

const isDarkPaper = (paper: string) => luminance(paper) < 0.2;

/** Màu nhấn dùng trên bìa (nền đậm): sáng dần cho tới khi đủ nổi trên màu bìa. */
function accentOnDark(accent: string, header: string): string {
  let c = accent;
  for (let i = 0; i < 6 && contrastRatio(c, header) < 3.5; i++) c = mix(c, "#FFFFFF", 0.2);
  return c;
}

/** Từ 3 màu gốc → đủ bộ biến như PRESET_VARS. `text` bỏ trống thì tự tính. */
export function deriveVars(header: string, accent: string, paper: string, text?: string): Record<string, string> {
  const dark = isDarkPaper(paper);
  const ink = text ?? (dark ? mix(paper, "#FFFFFF", 0.88) : mix(header, "#000000", 0.25));
  const tint = dark ? "#FFFFFF" : header;
  const shadow = dark ? "#000000" : ink;
  return {
    "--bg-primary": paper,
    "--bg-secondary": mix(paper, tint, dark ? 0.05 : 0.06),
    "--bg-elevated": dark ? mix(paper, "#FFFFFF", 0.07) : mix(paper, "#FFFFFF", 0.55),
    "--bg-card": dark ? mix(paper, "#FFFFFF", 0.1) : "#FFFFFF",
    "--text-primary": ink,
    "--text-secondary": mix(ink, paper, 0.32),
    "--text-muted": mix(ink, paper, 0.52),
    "--accent-primary": accent,
    "--accent-primary-hover": dark ? mix(accent, "#FFFFFF", 0.15) : mix(accent, "#000000", 0.15),
    "--border": mix(paper, tint, dark ? 0.14 : 0.18),
    "--border-focus": accent,
    "--shadow-sm": `0 1px 3px ${rgba(shadow, dark ? 0.4 : 0.08)}`,
    "--shadow-md": `0 4px 12px ${rgba(shadow, dark ? 0.5 : 0.1)}`,
    "--orange": accent,
    "--orange2": mix(accent, "#FFFFFF", 0.2),
    "--accent-faint": rgba(accent, dark ? 0.09 : 0.07),
    "--journal-ink": header,
    "--ink2": mix(header, "#FFFFFF", 0.08),
    "--journal-header-bg": header,
    "--journal-header-border": mix(header, "#000000", 0.3),
  };
}

/** Biến CSS + cờ nền tối cho một bộ tuỳ chỉnh (đã qua parsePrefs). */
export function themeVars(p: JournalPrefs): { vars: Record<string, string>; dark: boolean } {
  let vars: Record<string, string>;
  if (p.color.kind === "custom") {
    vars = deriveVars(p.color.header, p.color.accent, p.color.paper);
  } else {
    const id = p.color.id;
    const meta = PRESETS.find((x) => x.id === id) ?? PRESETS.find((x) => x.id === DEFAULT_PRESET)!;
    vars = PRESET_VARS[meta.id] ? { ...PRESET_VARS[meta.id] } : deriveVars(meta.header, meta.accent, meta.paper, meta.text);
  }
  vars["--accent-on-dark"] = accentOnDark(vars["--accent-primary"], vars["--journal-header-bg"]);
  return { vars, dark: isDarkPaper(vars["--bg-primary"]) };
}

/** Giá trị cho biến --font-hand; "hand" (mặc định) trả undefined để giữ CSS gốc. */
export function fontStack(f: HeadingFont | undefined): string | undefined {
  if (f === "serif") return `var(--font-lora), "Lora", Georgia, serif`;
  if (f === "sans") return `var(--font-be-vietnam), "Be Vietnam Pro", system-ui, sans-serif`;
  return undefined;
}

// ── Đọc / kiểm tra ───────────────────────────────────────────────────────────

function cleanName(raw: unknown): string | undefined {
  if (typeof raw !== "string") return undefined;
  // eslint-disable-next-line no-control-regex
  const s = raw.replace(/[\u0000-\u001F\u007F]+/g, " ").replace(/\s+/g, " ").trim();
  return s ? Array.from(s).slice(0, BOOK_NAME_MAX).join("").trim() : undefined;
}

function cleanColor(raw: unknown): ColorChoice | null {
  if (!raw || typeof raw !== "object") return null;
  const c = raw as Record<string, unknown>;
  if (c.kind === "preset" && typeof c.id === "string" && PRESET_IDS.has(c.id)) return { kind: "preset", id: c.id };
  if (c.kind === "custom") {
    const parts = [c.header, c.accent, c.paper];
    if (parts.every((x) => typeof x === "string" && HEX.test(x))) {
      const [header, accent, paper] = (parts as string[]).map((x) => x.toUpperCase());
      return { kind: "custom", header, accent, paper };
    }
  }
  return null;
}

/** Làm sạch dữ liệu từ DB hoặc body request. Sai chỗ nào bỏ chỗ đó; màu sai → mặc định. */
export function parsePrefs(raw: unknown): JournalPrefs {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return DEFAULT_PREFS;
  const r = raw as Record<string, unknown>;
  const color = cleanColor(r.color);
  if (!color) return DEFAULT_PREFS;
  const out: JournalPrefs = { v: 1, color };
  const bookName = cleanName(r.bookName);
  if (bookName) out.bookName = bookName;
  if (PAPER_STYLES.includes(r.paper as PaperStyle)) out.paper = r.paper as PaperStyle;
  if (HEADING_FONTS.includes(r.font as HeadingFont)) out.font = r.font as HeadingFont;
  return out;
}

/**
 * Tuỳ chỉnh thực sự áp lên cuốn sổ. Không có quyền (miễn phí / hết hạn gói) →
 * mặc định, nhưng dữ liệu đã lưu không bị đụng tới.
 */
export function effectivePrefs(stored: unknown, legacyTheme: string | null | undefined, canCustomize: boolean): JournalPrefs {
  if (!canCustomize) return DEFAULT_PREFS;
  if (stored != null) return parsePrefs(stored);
  if (legacyTheme && PRESET_IDS.has(legacyTheme)) return { v: 1, color: { kind: "preset", id: legacyTheme } };
  return DEFAULT_PREFS;
}
