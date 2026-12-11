"use client";

import Link from "next/link";

/**
 * Một khối, một việc chính: ôn từ đến hạn hôm nay (gộp mọi bộ), kèm mục tiêu
 * XP từ vựng trong ngày và chuỗi ngày học. Game và bảng xếp hạng ở trang Ôn tập.
 */
export default function TodayCard({
  dueCount,
  upcomingCount,
  todayXp,
  goal,
  streak,
  onStart,
}: {
  dueCount: number;
  upcomingCount: number;
  todayXp: number;
  goal: number;
  streak: number;
  onStart: (scope: "due" | "upcoming") => void;
}) {
  const C = 2 * Math.PI * 26;
  const phut = Math.max(1, Math.ceil((Math.min(dueCount, 10) * 18) / 60));
  const hetHan = dueCount === 0;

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
        <p className="text-lg font-bold">{hetHan ? "Đã ôn hết từ đến hạn" : `${dueCount} từ đến hạn hôm nay`}</p>
        <p className="text-sm" style={{ color: "#E2D2BE" }}>
          {hetHan ? (upcomingCount > 0 ? `Có thể học trước ${upcomingCount} từ sắp đến hạn.` : "Tra và lưu thêm từ mới ở ô phía trên.") : `Khoảng ${phut} phút · gộp từ mọi bộ`}
          {streak > 0 ? ` · chuỗi ${streak} ngày` : ""}
        </p>
      </div>

      <div className="flex gap-2 flex-wrap w-full sm:w-auto">
        {(!hetHan || upcomingCount > 0) && (
          <button type="button" onClick={() => onStart(hetHan ? "upcoming" : "due")} className="rounded-xl px-7 font-bold flex-1 sm:flex-none" style={{ minHeight: 48, background: "#F0A36B", color: "#2B2118" }}>
            {hetHan ? "Học trước" : "Bắt đầu ôn"}
          </button>
        )}
        <Link href="/journal/vocab/on-tap" className="rounded-xl px-4 font-semibold flex items-center justify-center flex-1 sm:flex-none" style={{ minHeight: 48, border: "1px solid #6B5442", color: "#FBF4EA" }}>
          Game & xếp hạng ›
        </Link>
      </div>
    </section>
  );
}
