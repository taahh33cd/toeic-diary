"use client";

import { useEffect, useState } from "react";
import { sharedJson } from "@/lib/shared-fetch";

/** Số từ phải ôn mỗi ngày để xong nhiệm vụ */
export const MUC_TIEU_ON = 10;

/** Sự kiện trang Sổ từ nghe để mở phiên ôn khi bấm "Bắt đầu" ở cột Nhiệm vụ. */
export const START_REVIEW_EVENT = "vocab:start-review";

interface Due {
  dueCount: number;
  total: number;
  reviewedToday?: number;
}

/**
 * Nhiệm vụ hằng ngày "Ôn 10 từ đã lưu hôm nay" ở cột Nhiệm vụ. Tự ẩn khi
 * chưa dùng được sổ (403) hoặc sổ còn trống. Đếm theo từ đã ôn trong ngày
 * (giờ Việt Nam), không cộng XP riêng — XP đến từ chính lúc ôn.
 */
/** Số từ đến hạn + số từ đã ôn hôm nay. null = chưa tải hoặc không dùng được sổ. */
export function useSavedReviewDue(): Due | null {
  const [d, setD] = useState<Due | null>(null);

  useEffect(() => {
    let huy = false;
    const tai = (force = false) =>
      sharedJson<Due>("/api/flashcards/due", { maxAgeMs: 30_000, force })
        .then((r) => !huy && setD(r))
        .catch(() => !huy && setD(null));
    tai();
    const lai = () => tai(true);
    window.addEventListener("vocab:reviewed", lai);
    window.addEventListener("vocab:changed", lai);
    return () => {
      huy = true;
      window.removeEventListener("vocab:reviewed", lai);
      window.removeEventListener("vocab:changed", lai);
    };
  }, []);
  return d;
}

/** Nhiệm vụ ôn từ hôm nay còn dang dở không (0/1), hoặc không có (null). */
export function savedReviewLeft(d: Due | null): number | null {
  if (!d || d.total === 0) return null;
  return (d.reviewedToday ?? 0) >= MUC_TIEU_ON ? 0 : 1;
}

export function SavedReviewMission() {
  const d = useSavedReviewDue();

  if (!d || d.total === 0) return null;
  const da = Math.min(d.reviewedToday ?? 0, MUC_TIEU_ON);
  const xong = da >= MUC_TIEU_ON;

  return (
    <div
      className="flex items-center gap-3 rounded-xl px-4 py-3 mb-4"
      style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)" }}
    >
      <span
        aria-hidden
        className="shrink-0 flex items-center justify-center rounded-md text-xs font-black"
        style={{
          width: 22,
          height: 22,
          border: `2px solid ${xong ? "var(--accent-green)" : "var(--border)"}`,
          background: xong ? "var(--accent-green)" : "transparent",
          color: "#fff",
        }}
      >
        {xong ? "✓" : ""}
      </span>
      <div className="flex-1 min-w-0">
        <p className="font-bold text-[15px]" style={{ color: "var(--text-primary)", textDecoration: xong ? "line-through" : undefined }}>
          Ôn {MUC_TIEU_ON} từ đã lưu hôm nay
        </p>
        <p className="text-xs" style={{ color: "var(--text-muted)" }}>
          Đã ôn {da}/{MUC_TIEU_ON}
          {d.dueCount > 0 ? ` · ${d.dueCount} từ đến hạn` : ""}
        </p>
      </div>
      {!xong && (
        <button
          type="button"
          onClick={() => window.dispatchEvent(new Event(START_REVIEW_EVENT))}
          className="shrink-0 rounded-lg px-3 text-sm font-bold"
          style={{ minHeight: 40, background: "var(--accent-primary)", color: "#fff" }}
        >
          Bắt đầu
        </button>
      )}
    </div>
  );
}
