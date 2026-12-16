"use client";

import { useState, useRef, useEffect } from "react";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { AreaGrid } from "@/components/shared/AreaNav";
import { JOURNAL_AREA_COLORS } from "./area-colors";

/** Nút ☰ trên bìa sổ (<1024px): bảng chọn khu dạng lưới. */
export function JournalMobileNav({ role }: { role?: string | null }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const ref = useRef<HTMLDivElement>(null);

  // Close on outside click
  useEffect(() => {
    function handle(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handle);
    return () => document.removeEventListener("mousedown", handle);
  }, []);

  // Close on route change
  useEffect(() => { setOpen(false); }, [pathname]);

  return (
    <div ref={ref} style={{ position: "relative" }}>
      {/* Hamburger button */}
      <button
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? "Đóng menu" : "Mở menu điều hướng"}
        aria-expanded={open}
        aria-haspopup="menu"
        style={{
          background: "none",
          border: "none",
          cursor: "pointer",
          color: "rgba(255,255,255,0.85)",
          padding: "6px 8px",
          display: "flex",
          alignItems: "center",
          borderRadius: 8,
          transition: "background 0.15s",
        }}
        onMouseEnter={(e) => { e.currentTarget.style.background = "rgba(255,255,255,0.1)"; }}
        onMouseLeave={(e) => { e.currentTarget.style.background = "none"; }}
      >
        {open ? <X size={20} /> : <Menu size={20} />}
      </button>

      {/* Dropdown */}
      {open && (
        <div
          style={{
            position: "absolute",
            right: 0,
            top: "calc(100% + 6px)",
            width: "min(360px, calc(100vw - 24px))",
            padding: 10,
            background: "var(--journal-header-bg, #3D2B1F)",
            border: "1px solid rgba(255,255,255,0.12)",
            borderRadius: 14,
            boxShadow: "0 8px 24px rgba(0,0,0,0.3)",
            zIndex: 60,
          }}
        >
          <AreaGrid colors={JOURNAL_AREA_COLORS} role={role} onNavigate={() => setOpen(false)} />
        </div>
      )}
    </div>
  );
}
