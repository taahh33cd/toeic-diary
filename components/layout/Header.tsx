"use client";

import { IntentLink as Link } from "@/components/shared/IntentLink";
import { useRouter, usePathname } from "next/navigation";
import { Moon, Sun, LogOut, Menu, X } from "lucide-react";
import { useUIStore } from "@/stores/uiStore";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils/cn";
import { useState, useEffect } from "react";
import { headerZone, activeZoneTab } from "./header-zones";
import { AreaBrand } from "@/components/shared/AreaBrand";
import { AreaGrid, AreaNav } from "@/components/shared/AreaNav";
import { UserAvatarMenu } from "./UserAvatarMenu";

interface HeaderProps {
  userEmail?: string | null;
  userDisplayName?: string | null;
  /** Màu nền thanh header (mặc định sky-blue). Cho phép từng khu đổi tone. */
  bg?: string;
}

const AREA_COLORS = { fg: "#FFFFFF", dim: "rgba(255,255,255,0.78)", accent: "#FFD66B" };

export function Header({ userEmail, userDisplayName, bg = "#4DA8DA" }: HeaderProps) {
  const { theme, toggleTheme } = useUIStore();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const router = useRouter();
  const pathname = usePathname();

  // Close mobile nav on route change
  useEffect(() => { setMobileNavOpen(false); }, [pathname]);

  // Escape đóng menu ☰
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setMobileNavOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  // Lock body scroll when mobile nav is open
  useEffect(() => {
    document.body.style.overflow = mobileNavOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [mobileNavOpen]);

  const handleSignOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/auth/login");
    router.refresh();
  };

  const displayName = userDisplayName ?? userEmail?.split("@")[0] ?? "User";

  // Khu đang đứng quyết định tên cạnh logo và các tab riêng (Dictation: Overview ·
  // Part Practice · Progress). Chuyển sang khu khác: AreaNav / AreaGrid.
  const zone = headerZone(pathname);
  const tab = activeZoneTab(zone, pathname);

  return (
    <>
    <header className={styles.header} style={{ background: bg }}>
      <div className={styles.inner}>
        {/* Logo TOEIC Diary + tên khu · tên học viên */}
        <div className="min-w-0 text-white text-base font-display">
          <AreaBrand href={zone.href} area={zone.area} name={displayName} />
        </div>

        {/* Tab riêng của khu */}
        {zone.tabs.length > 0 && (
          <nav className={styles.nav} aria-label={zone.label}>
            {zone.tabs.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                className={cn(styles.navLink, tab === href && styles.navLinkActive)}
                aria-current={tab === href ? "page" : undefined}
              >
                {label}
              </Link>
            ))}
          </nav>
        )}

        <div className="flex-1" />

        <AreaNav colors={AREA_COLORS} labelsFrom={zone.tabs.length > 0 ? "2xl" : "xl"} />

        {/* Right side actions */}
        <div className={styles.actions}>
          {/* Theme toggle */}
          <button
            onClick={toggleTheme}
            className="btn btn-ghost btn-icon text-white hover:text-white hover:bg-white/10"
            aria-label={theme === "dark" ? "Chuyển sang Light mode" : "Chuyển sang Dark mode"}
            title={theme === "dark" ? "Light mode" : "Dark mode"}
          >
            {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
          </button>

          {userEmail && <UserAvatarMenu userEmail={userEmail} userDisplayName={userDisplayName} />}

          {/* Mobile hamburger */}
          <button
            className="lg:hidden btn btn-ghost btn-icon text-white hover:bg-white/10"
            onClick={() => setMobileNavOpen((v) => !v)}
            aria-label={mobileNavOpen ? "Đóng menu" : "Mở menu"}
            aria-expanded={mobileNavOpen}
          >
            {mobileNavOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>
    </header>

    {/* Mobile nav overlay */}
    {mobileNavOpen && (
      <div
        className="lg:hidden fixed inset-0 z-40"
        style={{ background: "rgba(0,0,0,0.3)" }}
        onClick={() => setMobileNavOpen(false)}
        aria-hidden="true"
      />
    )}

    {/* Mobile nav drawer */}
    <nav
      className="lg:hidden fixed left-0 right-0 z-50 transition-transform duration-200"
      style={{
        top: 64,
        background: bg,
        borderBottom: "1px solid rgba(255,255,255,0.15)",
        transform: mobileNavOpen ? "translateY(0)" : "translateY(calc(-100% - 64px))",
        boxShadow: "0 4px 20px rgba(0,0,0,0.2)",
      }}
      aria-label="Mobile navigation"
      aria-hidden={!mobileNavOpen}
    >
      <div className="px-4 py-3 flex flex-col gap-1">
        {zone.tabs.map(({ href, label }) => (
          <Link
            key={href}
            href={href}
            onClick={() => setMobileNavOpen(false)}
            className="flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium text-white transition-colors"
            style={{
              background: tab === href ? "rgba(255,214,107,0.25)" : "transparent",
              textDecoration: "none",
            }}
          >
            {label}
          </Link>
        ))}
        {zone.tabs.length > 0 && <div className="h-px bg-white/20 my-1" />}

        <AreaGrid colors={AREA_COLORS} onNavigate={() => setMobileNavOpen(false)} />

        {userEmail && (
          <>
            <div className="h-px bg-white/20 my-1" />
            <button
              onClick={() => { setMobileNavOpen(false); handleSignOut(); }}
              className="flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium text-white/80 w-full text-left"
            >
              <LogOut size={16} />
              Đăng xuất
            </button>
          </>
        )}
      </div>
    </nav>
    </>
  );
}

// ── Inline styles object (avoids CSS Module file dependency) ──
const styles = {
  header: `
    sticky top-0 z-50 w-full
  `,
  inner: `
    max-w-[1400px] mx-auto px-4 md:px-6
    h-16 flex items-center gap-4
  `,
  nav: `
    hidden lg:flex self-stretch items-stretch gap-1
  `,
  navLink: `
    flex items-center px-2.5 pt-0.5
    text-sm text-white/75 font-medium whitespace-nowrap flex-shrink-0
    border-b-2 border-transparent
    hover:text-white
    transition-colors
  `,
  navLinkActive: `
    !text-white !border-[#FFD66B]
  `,
  actions: `
    flex items-center gap-2 flex-shrink-0
  `,
};
