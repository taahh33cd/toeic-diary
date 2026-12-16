"use client";

import { createContext, useContext, useEffect, useTransition, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { LOCALE_COOKIE, tFor, type Locale } from "@/lib/i18n/locale";

export type { Locale };

interface LocaleContextValue {
  /** Ngôn ngữ đang hiện ở khu này. */
  locale: Locale;
  /** Lựa chọn của người dùng. */
  pref: Locale;
  /** Có hiện công tắc ngôn ngữ không (đã có khu bật EN, hoặc đang xem trước). */
  switchable: boolean;
  pending: boolean;
  setLocale: (l: Locale) => void;
  /** Viết hai thứ tiếng cạnh nhau: t("Tiếng Việt", "English") */
  t: (vi: string, en: string) => string;
}

const LocaleContext = createContext<LocaleContextValue>({
  locale: "vi",
  pref: "vi",
  switchable: false,
  pending: false,
  setLocale: () => {},
  t: (vi) => vi,
});

/**
 * Ngôn ngữ do server quyết định (lib/i18n/server.ts → getLocaleState) và truyền
 * xuống từ layout của khu — trang hiện đúng ngôn ngữ ngay, không nháy.
 */
export function LocaleProvider({
  children,
  locale = "vi",
  pref = "vi",
  switchable = false,
}: {
  children: ReactNode;
  locale?: Locale;
  pref?: Locale;
  switchable?: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  // Lựa chọn lấy từ hồ sơ (đăng nhập máy khác) → ghi lại cookie cho các khu đọc cookie
  useEffect(() => {
    if (!document.cookie.split("; ").includes(`${LOCALE_COOKIE}=${pref}`)) {
      document.cookie = `${LOCALE_COOKIE}=${pref}; path=/; max-age=31536000; samesite=lax`;
    }
  }, [pref]);

  function setLocale(l: Locale) {
    startTransition(async () => {
      await fetch("/api/me/locale", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locale: l }),
      }).catch(() => null);
      router.refresh();
    });
  }

  return (
    <LocaleContext.Provider value={{ locale, pref, switchable, pending, setLocale, t: tFor(locale) }}>
      {children}
    </LocaleContext.Provider>
  );
}

export function useLocale() {
  return useContext(LocaleContext);
}
