import "server-only";
import { cookies } from "next/headers";
import type { AreaId } from "@/lib/nav/areas";
import { LOCALE_COOKIE, PREVIEW_COOKIE, effectiveLocale, parseLocale, switchAvailable, type Locale } from "./locale";

export type LocaleState = {
  /** Ngôn ngữ thực sự hiện ở khu này. */
  locale: Locale;
  /** Lựa chọn của người dùng (có thể "en" dù khu chưa dịch). */
  pref: Locale;
  /** Có hiện công tắc ngôn ngữ không. */
  switchable: boolean;
};

/**
 * Ngôn ngữ của một khu cho request hiện tại. `profileLocale` (nếu layout đã đọc
 * hồ sơ) được ưu tiên hơn cookie — đổi máy vẫn giữ lựa chọn.
 */
export async function getLocaleState(area: AreaId, profileLocale?: string | null): Promise<LocaleState> {
  const store = await cookies();
  const pref = parseLocale(profileLocale ?? store.get(LOCALE_COOKIE)?.value);
  const preview = store.get(PREVIEW_COOKIE)?.value === "1";
  return { locale: effectiveLocale(pref, area, preview), pref, switchable: switchAvailable(preview) };
}

export async function getLocale(area: AreaId): Promise<Locale> {
  return (await getLocaleState(area)).locale;
}

export const COOKIE_OPTS = { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" as const };
