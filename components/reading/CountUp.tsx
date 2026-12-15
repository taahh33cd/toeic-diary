"use client";

import { useEffect, useState } from "react";

/** Số chạy từ 0 lên `to` trong ~0.9s. Tắt khi người dùng bật giảm chuyển động. */
export function CountUp({ to, duration = 900 }: { to: number; duration?: number }) {
  const [v, setV] = useState(to);

  useEffect(() => {
    if (to === 0 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const t0 = performance.now();
    const step = (t: number) => {
      const p = Math.min(1, (t - t0) / duration);
      setV(Math.round(to * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [to, duration]);

  return <span style={{ fontVariantNumeric: "tabular-nums" }}>{v.toLocaleString("vi-VN")}</span>;
}
