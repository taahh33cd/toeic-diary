"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOutAll } from "@/hooks/firebase/useFirebaseAuthBridge";

const NAV = [
  { href: "/hq", icon: "monitoring", label: "Tổng quan", exact: true },
  { href: "/hq/vocab", icon: "library_books", label: "Xưởng soạn bộ" },
];

export function HqSidebar() {
  const pathname = usePathname();
  const router = useRouter();

  async function signOut() {
    await signOutAll();
    router.push("/auth/login");
  }

  const item = (href: string, icon: string, label: string, active: boolean) => (
    <Link
      key={href}
      href={href}
      aria-current={active ? "page" : undefined}
      className="flex items-center gap-3 px-3 py-2.5 rounded-lg text-[13px] font-semibold transition-colors"
      style={{
        background: active ? "rgba(46,170,115,0.16)" : "transparent",
        color: active ? "#e8f6ef" : "#8fa39a",
      }}
    >
      <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'wght' 300" }}>
        {icon}
      </span>
      <span className="truncate">{label}</span>
    </Link>
  );

  return (
    <>
      {/* Desktop */}
      <aside
        className="hidden md:flex flex-col shrink-0 h-screen sticky top-0 w-[232px]"
        style={{ background: "#121a16", borderRight: "1px solid rgba(255,255,255,0.05)" }}
      >
        <div className="px-5 pt-6 pb-6 flex items-center gap-3">
          <div
            className="w-9 h-9 rounded-lg flex items-center justify-center text-white font-bold text-sm"
            style={{ background: "#0f7a4f" }}
          >
            HQ
          </div>
          <div>
            <p className="text-sm font-semibold leading-tight" style={{ color: "#e8f6ef" }}>Web admin</p>
            <p className="text-[11px] mt-0.5" style={{ color: "#6f847a" }}>Anh Hiếu²</p>
          </div>
        </div>
        <nav className="flex-1 px-3 space-y-0.5" aria-label="Web admin">
          {NAV.map((n) => item(n.href, n.icon, n.label, n.exact ? pathname === n.href : pathname.startsWith(n.href)))}
        </nav>
        <div className="px-3 py-4 space-y-0.5" style={{ borderTop: "1px solid rgba(255,255,255,0.07)" }}>
          {item("/admin", "school", "Web giáo viên", false)}
          <button
            onClick={signOut}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-[13px] font-semibold hover:bg-red-500/10"
            style={{ color: "#c8605a" }}
          >
            <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'wght' 300" }}>
              logout
            </span>
            Đăng xuất
          </button>
        </div>
      </aside>

      {/* Mobile */}
      <div
        className="md:hidden fixed top-0 inset-x-0 z-40 h-12 flex items-center gap-2 px-3"
        style={{ background: "#121a16", color: "#e8f6ef" }}
      >
        <span className="text-sm font-bold px-2 py-0.5 rounded" style={{ background: "#0f7a4f" }}>HQ</span>
        <Link href="/hq" className="text-sm font-semibold">Tổng quan</Link>
        <Link href="/hq/vocab" className="text-sm font-semibold">Soạn bộ</Link>
        <Link href="/admin" className="ml-auto text-xs" style={{ color: "#8fa39a" }}>Web giáo viên →</Link>
      </div>
    </>
  );
}
