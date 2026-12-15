"use client";

import { useEffect, useRef } from "react";

/**
 * Hiện dần khi cuộn tới (một lần). Không có JS hoặc máy bật giảm chuyển động
 * thì nội dung vẫn hiện bình thường — CSS ở globals.css (.lp-reveal).
 */
export function Reveal({ children, className = "", as: Tag = "div", id }: { children: React.ReactNode; className?: string; as?: "div" | "section"; id?: string }) {
  const ref = useRef<HTMLElement | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!("IntersectionObserver" in window)) { el.classList.add("is-in"); return; }
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) if (e.isIntersecting) { e.target.classList.add("is-in"); io.unobserve(e.target); }
    }, { rootMargin: "0px 0px -10% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <Tag ref={ref as React.RefObject<HTMLDivElement>} id={id} className={`lp-reveal ${className}`.trim()}>
      {children}
    </Tag>
  );
}
