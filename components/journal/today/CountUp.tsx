"use client";

import { useEffect, useState } from "react";

/**
 * Đếm từ 0 lên `target` (ease-out). Server và lần vẽ đầu hiện luôn `target`;
 * người dùng chọn giảm chuyển động thì không đếm.
 */
export function useCountUp(target: number, ms = 1100): number {
  const [frame, setFrame] = useState<{ target: number; v: number } | null>(null);
  useEffect(() => {
    if (target === 0 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const start = performance.now();
    const step = (now: number) => {
      const k = Math.min(1, (now - start) / ms);
      setFrame(k < 1 ? { target, v: Math.round(target * (1 - Math.pow(1 - k, 3))) } : null);
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return frame && frame.target === target ? frame.v : target;
}

/** Số đếm dần — đặt được trong server component. */
export function CountUp({ value }: { value: number }) {
  return <>{useCountUp(value).toLocaleString("vi-VN")}</>;
}
