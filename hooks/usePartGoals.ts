"use client";

import { useCallback, useEffect, useState } from "react";
import { sharedJson } from "@/lib/shared-fetch";
import type { MonthProgress, PartGoalDTO } from "@/lib/part-goals/core";

export interface PartGoalMonth {
  goal: PartGoalDTO;
  progress: MonthProgress;
}

/**
 * Mục tiêu part theo tháng + tiến độ (tính ở server từ mọi nguồn bài làm).
 * `code` chỉ truyền khi GV xem HV khác; HV để trống = của chính mình.
 */
export function usePartGoals(code?: string | null, enabled = true) {
  const [months, setMonths] = useState<PartGoalMonth[]>([]);
  const [celebrate, setCelebrate] = useState<string | null>(null);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState(false);

  // Dashboard và khối mục tiêu tháng cùng mở → gộp chung một request.
  // reload() gọi tay (sau khi sửa mục tiêu) thì luôn hỏi lại server.
  const load = useCallback(async (force: boolean) => {
    if (!enabled) return;
    setLoading(true);
    try {
      const data = await sharedJson<{ months: PartGoalMonth[]; celebrate: string | null }>(
        `/api/part-goals${code ? `?code=${encodeURIComponent(code)}` : ""}`,
        { maxAgeMs: 3000, force },
      );
      setMonths(data.months ?? []);
      if (data.celebrate) setCelebrate(data.celebrate);
      setError(false);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [code, enabled]);

  const reload = useCallback(() => load(true), [load]);

  useEffect(() => { void load(false); }, [load]);

  return { months, celebrate, dismissCelebrate: () => setCelebrate(null), loading, error, reload };
}
