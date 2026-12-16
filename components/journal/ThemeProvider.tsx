"use client";

import { createContext, useCallback, useContext, useState } from "react";
import { DEFAULT_PREFS, fontStack, themeVars, type JournalPrefs } from "@/lib/journal/prefs";

/**
 * Giao diện cuốn sổ. `saved` là bản đã lưu (server đã lọc theo quyền),
 * `preview` là bản đang xem thử ở trang Cài đặt — cả cuốn sổ vẽ theo preview.
 */
interface ThemeContextValue {
  saved: JournalPrefs;
  preview: JournalPrefs;
  canCustomize: boolean;
  setPreview: (p: JournalPrefs) => void;
  /** Lưu preview vào tài khoản. Trả false khi lỗi. */
  save: () => Promise<boolean>;
  /** Bỏ bản xem thử, về bản đã lưu. */
  discard: () => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  saved: DEFAULT_PREFS,
  preview: DEFAULT_PREFS,
  canCustomize: false,
  setPreview: () => {},
  save: async () => false,
  discard: () => {},
});

export function useJournalTheme() {
  return useContext(ThemeContext);
}

export function JournalThemeWrapper({
  children,
  className,
  initialPrefs,
  canCustomize,
}: {
  children: React.ReactNode;
  className?: string;
  initialPrefs: JournalPrefs;
  canCustomize: boolean;
}) {
  const [saved, setSaved] = useState(initialPrefs);
  // null = không xem thử gì, vẽ theo bản đã lưu
  const [draft, setDraft] = useState<JournalPrefs | null>(null);
  const preview = draft ?? saved;
  const discard = useCallback(() => setDraft(null), []);

  async function save() {
    if (!canCustomize) return false;
    const res = await fetch("/api/journal/prefs", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(preview),
    }).catch(() => null);
    if (!res?.ok) return false;
    const { prefs } = (await res.json()) as { prefs: JournalPrefs };
    setSaved(prefs);
    setDraft(null);
    return true;
  }

  const { vars, dark } = themeVars(preview);
  const font = fontStack(preview.font);

  return (
    <ThemeContext.Provider value={{ saved, preview, canCustomize, setPreview: setDraft, save, discard }}>
      <div
        className={className}
        // data-journal-dark: CSS chỉnh xanh/đỏ sáng hơn trên nền tối
        data-journal-dark={dark ? "" : undefined}
        data-journal-paper={preview.paper ?? "lines"}
        style={{
          // backgroundColor, KHÔNG phải background: shorthand inline sẽ xoá
          // background-image của .journal-paper (dòng kẻ + vân giấy)
          backgroundColor: vars["--bg-primary"],
          color: vars["--text-primary"],
          ...(vars as React.CSSProperties),
          // Bản sao màu trang giấy: bìa sổ ghi đè --text-* thành trắng, menu nổi
          // (avatar, chuông) trong bìa dùng các biến này để lấy lại màu giấy.
          ["--sheet-text-primary" as string]: vars["--text-primary"],
          ["--sheet-text-secondary" as string]: vars["--text-secondary"],
          ["--sheet-bg-secondary" as string]: vars["--bg-secondary"],
          ...(font ? { ["--font-hand" as string]: font } : {}),
        }}
      >
        {children}
      </div>
    </ThemeContext.Provider>
  );
}
