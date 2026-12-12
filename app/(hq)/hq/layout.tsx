import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getHqActor, NOT_HQ } from "@/lib/hq/access";
import { DASHBOARD_PERMS } from "@/lib/hq/perms";
import { HqSidebar } from "@/components/hq/HqSidebar";
import { HqBlocked, HqChangePassword } from "@/components/hq/HqGate";

export const metadata: Metadata = {
  title: { default: "Web admin", template: "%s | Web admin" },
  robots: { index: false, follow: false },
};

/** Web admin: admin tổng + sub-admin. Giáo viên dùng web giáo viên (/admin). */
export default async function HqLayout({ children }: { children: React.ReactNode }) {
  const r = await getHqActor();
  if (!r.ok) {
    if (r.status === 401) redirect("/auth/login");
    if (r.error === NOT_HQ) redirect("/admin");
    return <HqBlocked message={r.error} />;
  }
  const a = r.actor;
  if (a.mustChangePassword) return <HqChangePassword name={a.name} />;

  return (
    <div
      className="min-h-screen flex"
      // Web admin dùng một kiểu chữ sans cho cả tiêu đề (globals.css đặt h1–h3 là chữ display)
      style={{
        background: "#f6f8f7",
        color: "#16201b",
        fontFamily: "var(--font-admin-sans)",
        ["--font-display" as string]: "var(--font-admin-sans)",
      }}
    >
      <HqSidebar
        user={{
          name: a.name,
          isOwner: a.isOwner,
          canDashboard: a.isOwner || DASHBOARD_PERMS.some((p) => a.perms.includes(p)),
        }}
      />
      <main id="main-content" className="flex-1 min-w-0 pt-12 md:pt-0">
        {children}
      </main>
    </div>
  );
}
