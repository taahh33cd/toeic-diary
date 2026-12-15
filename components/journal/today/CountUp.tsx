"use client";

import { useEffect, useState } from "react";

/** Đếm từ 0 lên `target` (ease-out). Giảm chuyển động hoặc chưa mount: trả luôn `target`. */
export function useCountUp(target: number, ms = 1100): number {
  const [v, setV] = useState(target);
  useEffect(() => {
    if (typeof window === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches || target === 0) {
      setV(target);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const step = (now: number) => {
      const k = Math.min(1, (now - start) / ms);
      setV(Math.round(target * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    setV(0);
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target, ms]);
  return v;
}

/** Số đếm dần — dùng được trong server component. */
export function CountUp({ value }: { value: number }) {
  return <>{useCountUp(value).toLocaleString("vi-VN")}</>;
}
