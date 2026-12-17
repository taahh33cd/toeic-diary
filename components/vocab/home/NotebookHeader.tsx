"use client";

import { IntentLink as Link } from "@/components/shared/IntentLink";

/** Màu xanh của khu Sổ từ (Nhiệm vụ dùng cam) */
export const SO_TU = "#2F5D80";

export const BookIcon = ({ size = 24 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z" />
    <path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5" />
  </svg>
);

/**
 * Thẻ tiêu đề khu Sổ từ: tên + số từ, XP hôm nay và nút ôn chính (trước là
 * khối TodayCard riêng màu nâu — gộp vào đây cho trang bớt một tầng).
 */
export default function NotebookHeader({
  title = "Sổ từ của bạn",
  note,
  stats,
}: {
  title?: string;
  note: string;
  /** Không có khi sổ trống hoặc bị khoá: chỉ còn tên + dòng ghi chú */
  stats?: {
    todayXp: number;
    goal: number;
    streak: number;
    /** Số từ mỗi phiên theo tuỳ chỉnh Ôn; 0 = không có từ hợp với tuỳ chỉnh */
    size: number;
    onStart: () => void;
  };
}) {
  return (
    <section
      aria-labelledby="sotu-heading"
      className="rounded-[20px] px-4 py-4 sm:px-5 flex flex-col gap-3"
      style={{ background: "#DCE8F1", border: "1.5px solid #A9C4DA" }}
    >
      <div className="flex items-center gap-3">
        <span className="shrink-0 flex items-center justify-center rounded-[14px]" style={{ width: 46, height: 46, background: SO_TU, color: "#fff" }}>
          <BookIcon />
        </span>
        <div className="flex-1 min-w-0">
          <h2 id="sotu-heading" className="text-2xl lg:text-[28px] leading-tight font-bold" style={{ fontFamily: "var(--font-hand)", color: "#1F4361" }}>
            {title}
          </h2>
          <p className="text-[13px] lg:text-sm mt-0.5" style={{ color: "#3D5A72" }}>
            {note}
            {stats && stats.streak > 0 ? ` · chuỗi ${stats.streak} ngày` : ""}
          </p>
        </div>
        {stats && (
          <div className="shrink-0 text-right" aria-label={`${stats.todayXp} trên ${stats.goal} XP mục tiêu hôm nay`}>
            <p className="text-[15px] font-extrabold" style={{ color: stats.todayXp >= stats.goal ? "#2F5A3B" : "#1F4361" }}>
              {stats.todayXp}/{stats.goal}
            </p>
            <p className="text-[11px]" style={{ color: "#3D5A72" }}>XP hôm nay</p>
          </div>
        )}
      </div>
      {stats && (
        <div className="flex gap-2">
          <button
            type="button"
            onClick={stats.onStart}
            disabled={stats.size === 0}
            className="flex-1 rounded-xl px-4 font-extrabold text-[15px] disabled:opacity-50"
            style={{ minHeight: 48, background: SO_TU, color: "#fff" }}
          >
            {stats.size === 0 ? "Chưa có từ hợp tuỳ chỉnh" : `Ôn ${stats.size} từ · khoảng ${Math.max(1, Math.round(stats.size * 0.6))} phút`}
          </button>
          <Link
            href="/journal/vocab/on-tap"
            className="shrink-0 rounded-xl px-3 font-semibold text-sm flex items-center"
            style={{ minHeight: 48, border: "1px solid #A9C4DA", background: "#EEF4F9", color: "#1F4361" }}
          >
            Game ›
          </Link>
        </div>
      )}
    </section>
  );
}
