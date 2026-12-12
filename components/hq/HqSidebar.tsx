"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOutAll } from "@/hooks/firebase/useFirebaseAuthBridge";
import { usePushSubscription } from "@/hooks/usePushSubscription";

export interface HqNavUser {
  name: string;
  isOwner: boolean;
  canDashboard: boolean;
}

export function HqSidebar({ user }: { user: HqNavUser }) {
  const pathname = usePathname();
  const router = useRouter();
  const push = usePushSubscription();

  const nav = [
    ...(user.canDashboard ? [{ href: "/hq", icon: "monitoring", label: "Tổng quan", short: "Tổng quan", exact: true }] : []),
    { href: "/hq/vocab", icon: "library_books", label: "Xưởng soạn bộ", short: "Soạn bộ", exact: false },
    ...(user.isOwner ? [{ href: "/hq/members", icon: "group", label: "Thành viên", short: "Thành viên", exact: false }] : []),
  ];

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

  const pushLabel =
    push.state === "subscribed" ? "Đã bật thông báo" : push.state === "denied" ? "Thông báo bị chặn" : "Bật thông báo";

  return (
    <>
      {/* Desktop */}
      <aside
        className="hidden md:flex flex-col shrink-0 h-screen sticky top-0 w-[232px]"
        style={{ background: "#121a16", borderRight: "1px solid rgba(255,255,255,0.05)" }}
      >
        <div className="px-5 pt-6 pb-6 flex items-center gap-3">
          <div
            className="w-9 h-9 rounded-lg flex items-center justify-center text-white font-bold text-sm shrink-0"
            style={{ background: "#0f7a4f" }}
          >
            HQ
          </div>
          <div className="min-w-0">
            <p className="text-sm font-semibold leading-tight" style={{ color: "#e8f6ef" }}>Web admin</p>
            <p className="text-[11px] mt-0.5 truncate" style={{ color: "#6f847a" }}>
              {user.name} · {user.isOwner ? "Admin tổng" : "Sub-admin"}
            </p>
          </div>
        </div>
        <nav className="flex-1 px-3 space-y-0.5" aria-label="Web admin">
          {nav.map((n) => item(n.href, n.icon, n.label, n.exact ? pathname === n.href : pathname.startsWith(n.href)))}
        </nav>
        <div className="px-3 py-4 space-y-0.5" style={{ borderTop: "1px solid rgba(255,255,255,0.07)" }}>
          {push.state !== "unsupported" && (
            <button
              onClick={() => push.state === "unsubscribed" && push.subscribe()}
              disabled={push.state !== "unsubscribed"}
              title={push.state === "denied" ? "Mở lại quyền thông báo trong cài đặt trình duyệt" : "Nhận thông báo khi có bộ chờ duyệt"}
              className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-[13px] font-semibold disabled:cursor-default"
              style={{ color: push.state === "subscribed" ? "#6fbf97" : "#8fa39a" }}
            >
              <span className="material-symbols-outlined text-[20px]" style={{ fontVariationSettings: "'wght' 300" }}>
                {push.state === "subscribed" ? "notifications_active" : "notifications"}
              </span>
              {push.state === "loading" ? "…" : pushLabel}
            </button>
          )}
          {user.isOwner && item("/admin", "school", "Web giáo viên", false)}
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
        className="md:hidden fixed top-0 inset-x-0 z-40 h-12 flex items-center gap-3 px-3"
        style={{ background: "#121a16", color: "#e8f6ef" }}
      >
        <span className="text-sm font-bold px-2 py-0.5 rounded" style={{ background: "#0f7a4f" }}>HQ</span>
        {nav.map((n) => (
          <Link key={n.href} href={n.href} className="text-sm font-semibold">{n.short}</Link>
        ))}
        {user.isOwner ? (
          <Link href="/admin" className="ml-auto text-xs" style={{ color: "#8fa39a" }}>Web GV →</Link>
        ) : (
          <button onClick={signOut} className="ml-auto text-xs" style={{ color: "#c8605a" }}>Đăng xuất</button>
        )}
      </div>
    </>
  );
}
