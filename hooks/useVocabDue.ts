"use client";

import { useCallback, useEffect, useState } from "react";
import { sharedJson } from "@/lib/shared-fetch";

export interface VocabDueStats {
  dueCount: number;
  total: number;
  mastered: number;
  /** Server tính: hết từ đến hạn nhưng đã 3 ngày không ôn → nhắc nhẹ */
  remind: boolean;
  /** ISO string, null nếu chưa ôn lần nào */
  lastReview: string | null;
}

let lastReviewEvent: Event | null = null;

const RONG: VocabDueStats = { dueCount: 0, total: 0, mastered: 0, remind: false, lastReview: null };

/**
 * Số từ đến hạn ôn, đọc từ Postgres qua /api/flashcards/due.
 *
 * Thay cách cũ là tải cả kho từ RTDB về rồi tự tính ở mỗi nơi — chính chỗ làm
 * badge nav lệch với trang vocab. Giờ chỉ một nguồn.
 *
 * Postgres không realtime như RTDB nên refetch khi tab được focus, và nghe
 * event "vocab:reviewed" do màn luyện bắn ra để badge đổi ngay sau khi ôn.
 * Không poll theo giờ: số này chỉ đổi khi chính học viên vừa ôn.
 */
export function useVocabDue(enabled = true): { stats: VocabDueStats; loading: boolean; refresh: () => void } {
  const [stats, setStats] = useState<VocabDueStats>(RONG);
  const [loading, setLoading] = useState(enabled);

  // Badge nav và dashboard cùng dùng hook này → gộp chung một request; focus
  // lại trong vài giây thì dùng số vừa lấy. Vừa ôn xong ("vocab:reviewed") thì hỏi lại.
  const load = useCallback(async (force: boolean) => {
    if (!enabled) return;
    try {
      setStats(await sharedJson<VocabDueStats>("/api/flashcards/due", { maxAgeMs: 5000, force }));
    } catch {
      /* mạng rớt — giữ số cũ, không nhảy về 0 */
    } finally {
      setLoading(false);
    }
  }, [enabled]);

  const refresh = useCallback(() => { void load(true); }, [load]);

  useEffect(() => {
    if (!enabled) {
      setLoading(false);
      return;
    }
    const onFocus = () => { void load(false); };
    // Mọi instance nhận cùng một object event: instance đầu force, các instance
    // sau dùng chung request đang bay thay vì mỗi cái tự gọi lại.
    const onReviewed = (e: Event) => {
      const first = lastReviewEvent !== e;
      lastReviewEvent = e;
      void load(first);
    };
    void load(false);
    window.addEventListener("focus", onFocus);
    window.addEventListener("vocab:reviewed", onReviewed);
    return () => {
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("vocab:reviewed", onReviewed);
    };
  }, [enabled, load]);

  return { stats, loading, refresh };
}
