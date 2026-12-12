import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/supabase/server";
import { HqSidebar } from "@/components/hq/HqSidebar";

export const metadata: Metadata = {
  title: { default: "Web admin", template: "%s | Web admin" },
  robots: { index: false, follow: false },
};

/** Web admin: chỉ admin. Giáo viên dùng web giáo viên (/admin). */
export default async function HqLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/auth/login");
  if (user.app_metadata?.role !== "admin") redirect("/admin");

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
      <HqSidebar />
      <main id="main-content" className="flex-1 min-w-0 pt-12 md:pt-0">
        {children}
      </main>
    </div>
  );
}
