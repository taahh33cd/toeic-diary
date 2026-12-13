"use client";

import { IntentLink as Link } from "@/components/shared/IntentLink";

/**
 * Một khối, một việc chính: phiên ôn 10 từ (giống nút ở trang Ôn tập — đến
 * hạn trước, hết thì lấy từ đang học), kèm mục tiêu XP và chuỗi ngày.
 * Game, xếp hạng và tiến độ ở trang Ôn tập.
 */
export default function TodayCard({
  dueCount,
  todayXp,
  goal,
  streak,
  size,
  onStart,
}: {
  /** Số từ mỗi phiên theo tuỳ chỉnh Ôn; 0 = không có từ hợp với tuỳ chỉnh */
  size: number;
  dueCount: number;
  todayXp: number;
  goal: number;
  streak: number;
  onStart: () => void;
}) {
  const C = 2 * Math.PI * 26;
  const conThieu = Math.max(0, goal - todayXp);

  return (
    <section className="rounded-2xl px-4 py-4 sm:px-6 flex items-center gap-4 flex-wrap" style={{ background: "#3A2A1F", color: "#FBF4EA" }} aria-label="Ôn hôm nay">
      <div className="relative shrink-0" style={{ width: 60, height: 60 }}>
        <svg width="60" height="60" viewBox="0 0 64 64" role="img" aria-label={`${todayXp} trên ${goal} XP mục tiêu hôm nay`}>
          <circle cx="32" cy="32" r="26" fill="none" stroke="#5B4636" strokeWidth="7" />
          <circle cx="32" cy="32" r="26" fill="none" stroke="#F0A36B" strokeWidth="7" strokeLinecap="round" strokeDasharray={`${(Math.min(todayXp, goal) / goal) * C} ${C}`} transform="rotate(-90 32 32)" />
        </svg>
        <span className="absolute inset-0 flex flex-col items-center justify-center text-xs font-extrabold leading-tight">
          {todayXp}
          <span className="text-[9px] font-semibold" style={{ color: "#E2D2BE" }}>/{goal} XP</span>
        </span>
      </div>

      <div className="flex-1" style={{ minWidth: 200 }}>
        <p className="text-lg font-bold">{conThieu > 0 ? `Còn ${conThieu} XP là xong mục tiêu` : "Đã đạt mục tiêu hôm nay!"}</p>
        <p className="text-sm" style={{ color: "#E2D2BE" }}>
          {dueCount > 0 ? `${dueCount} từ đến hạn` : "Không có từ đến hạn — ôn trước các từ đang học"}
          {streak > 0 ? ` · chuỗi ${streak} ngày` : ""}
        </p>
      </div>

      <div className="flex gap-2 flex-wrap w-full sm:w-auto">
        <button type="button" onClick={onStart} disabled={size === 0} className="rounded-xl px-6 font-bold flex-1 sm:flex-none disabled:opacity-50" style={{ minHeight: 48, background: "#F0A36B", color: "#2B2118" }}>
          {size === 0 ? "Chưa có từ hợp tuỳ chỉnh" : `Ôn ${size} từ · khoảng ${Math.max(1, Math.round(size * 0.6))} phút`}
        </button>
        <Link href="/journal/vocab/on-tap" className="rounded-xl px-4 font-semibold flex items-center justify-center flex-1 sm:flex-none" style={{ minHeight: 48, border: "1px solid #6B5442", color: "#FBF4EA" }}>
          Game, xếp hạng & tiến độ ›
        </Link>
      </div>
    </section>
  );
}
