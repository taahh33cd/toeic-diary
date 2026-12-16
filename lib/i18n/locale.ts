/**
 * Ngôn ngữ giao diện VI/EN. Hai thứ tiếng viết cạnh nhau: t("Tiếng Việt", "English").
 * Chỉ dịch giao diện; nội dung bài học, chữ giáo viên/học viên viết giữ nguyên.
 * Spec: docs/superpowers/specs/2026-12-16-ui-language-design.md
 */
import type { AreaId } from "../nav/areas.ts";

export type Locale = "vi" | "en";
export type T = (vi: string, en: string) => string;

export const LOCALE_COOKIE = "ui_locale";
/** Cookie xem trước: khu đã dịch nhưng chưa bật cho học viên vẫn hiện EN. */
export const PREVIEW_COOKIE = "ui_preview";

/**
 * Khu đã dịch xong VÀ được chủ web duyệt bản dịch. Khu ngoài danh sách luôn VI
 * (trừ khi xem trước) — không bao giờ có trang nửa Anh nửa Việt.
 */
export const EN_READY: AreaId[] = [];
/** Khu đã dịch, đang chờ duyệt — chỉ hiện EN khi có cookie xem trước. */
export const EN_PREVIEW: AreaId[] = ["journal"];

export function parseLocale(raw: string | null | undefined): Locale {
  return raw === "en" ? "en" : "vi";
}

/** Ngôn ngữ thực sự hiện ở một khu. */
export function effectiveLocale(pref: Locale, area: AreaId, preview = false): Locale {
  if (pref !== "en") return "vi";
  if (EN_READY.includes(area)) return "en";
  if (preview && EN_PREVIEW.includes(area)) return "en";
  return "vi";
}

/** Có khu nào bật EN được không — quyết định có hiện công tắc ngôn ngữ. */
export function switchAvailable(preview = false): boolean {
  return EN_READY.length > 0 || (preview && EN_PREVIEW.length > 0);
}

export function tFor(locale: Locale): T {
  return locale === "en" ? (_vi, en) => en : (vi) => vi;
}

/** Ngày giờ theo ngôn ngữ, luôn giờ Việt Nam. */
export function fmtDate(d: Date | string | number, locale: Locale, opts: Intl.DateTimeFormatOptions = {}): string {
  return new Date(d).toLocaleDateString(locale === "en" ? "en-US" : "vi-VN", { timeZone: "Asia/Ho_Chi_Minh", ...opts });
}
