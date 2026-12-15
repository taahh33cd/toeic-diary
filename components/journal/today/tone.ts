import type { CSSProperties } from "react";
import { TONE_FILL, type Tone } from "@/lib/journal/today/view";

/**
 * Màu theo nghĩa, tự hợp với 18 theme của sổ: chữ trộn màu nghĩa với màu chữ
 * của theme (nền sáng → đậm hơn, nền tối → sáng hơn), nền nhạt là màu nghĩa
 * pha trong suốt.
 */
export const ink = (hex: string) => `color-mix(in srgb, ${hex} 70%, var(--text-primary))`;
export const wash = (hex: string, pct = 14) => `color-mix(in srgb, ${hex} ${pct}%, transparent)`;

/** Việc cần làm / nút hành động = màu nhấn của theme. */
export const ACTION = "var(--accent-primary)";
/** Từ giáo viên. */
export const TEACHER = "#2F6A9E";

export const toneInk = (t: Tone) => (t === "none" ? "var(--text-secondary)" : ink(TONE_FILL[t]));
export const toneFill = (t: Tone) => TONE_FILL[t];

export const NUM: CSSProperties = { fontFamily: "var(--font-lora), Georgia, serif", fontWeight: 700 };
