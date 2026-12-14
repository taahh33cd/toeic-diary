"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

/** Thanh "Mở nhật ký" dính đáy màn hình điện thoại, hiện khi đã cuộn qua hero. */
export function StickyCta({ href }: { href: string }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 640);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <div
      className="md:hidden fixed left-3 right-3 z-40 flex items-center gap-2.5 rounded-2xl py-2.5 pl-4 pr-2.5 transition-transform duration-300"
      style={{ bottom: "calc(12px + env(safe-area-inset-bottom))", background: "#3D2B1F", boxShadow: "0 10px 30px rgba(0,0,0,.3)", transform: show ? "none" : "translateY(140%)" }}
      aria-hidden={!show}
    >
      <span className="flex-1 text-[13px]" style={{ color: "#FFFDF6" }}>120 phút miễn phí · không cần thẻ</span>
      <Link href={href} tabIndex={show ? 0 : -1} className="rounded-xl px-3.5 py-3 font-bold text-sm no-underline" style={{ background: "#E8885C", color: "#3D2B1F" }}>
        Mở nhật ký →
      </Link>
    </div>
  );
}
