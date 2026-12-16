"use client";

import { useLocale } from "@/hooks/useLocale";

/** Cài đặt → Ngôn ngữ giao diện. Chỉ hiện khi đã có khu bật EN (hoặc đang xem trước). */
export function LanguageSettings() {
  const { t, pref, switchable, setLocale, pending } = useLocale();
  if (!switchable) return null;

  const opt = (l: "vi" | "en", label: string) => {
    const on = pref === l;
    return (
      <button
        type="button"
        aria-pressed={on}
        disabled={pending}
        onClick={() => !on && setLocale(l)}
        className="flex-1 py-2.5 rounded-xl text-sm font-semibold"
        style={{
          border: `2px solid ${on ? "var(--accent-primary)" : "var(--border)"}`,
          background: "var(--bg-card)",
          color: on ? "var(--accent-primary)" : "var(--text-secondary)",
          cursor: on ? "default" : "pointer",
          opacity: pending ? 0.6 : 1,
        }}
      >
        {label}
      </button>
    );
  };

  return (
    <section className="space-y-2">
      <h2 className="text-base font-semibold m-0" style={{ color: "var(--text-primary)" }}>
        {t("Ngôn ngữ giao diện", "Interface language")}
      </h2>
      <p className="text-sm m-0" style={{ color: "var(--text-secondary)" }}>
        {t(
          "Luyện trong môi trường tiếng Anh: nút, menu, tiêu đề chuyển sang tiếng Anh. Đề bài và giải thích vẫn giữ tiếng Việt.",
          "Practice in an English environment: buttons, menus and headings switch to English. Exercises and explanations stay in Vietnamese.",
        )}
      </p>
      <div className="flex gap-2">
        {opt("vi", "Tiếng Việt")}
        {opt("en", "English")}
      </div>
    </section>
  );
}
