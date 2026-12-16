import Link from "next/link";
import { LEGAL_LINKS } from "@/lib/legal/info";
import { LANDING_LINKS } from "@/lib/seo/landing-links";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-[var(--border)] py-5 px-4">
      <nav
        aria-label="Luyện thi TOEIC"
        className="max-w-[1400px] mx-auto flex flex-wrap items-center justify-center gap-x-3 text-xs"
      >
        {LANDING_LINKS.map((l) => (
          <Link key={l.href} href={l.href} className="inline-flex items-center min-h-8 px-1 text-[var(--text-muted)] hover:underline">
            {l.label}
          </Link>
        ))}
      </nav>
      <nav
        aria-label="Chính sách"
        className="max-w-[1400px] mx-auto mb-2 flex flex-wrap items-center justify-center gap-x-3 text-xs"
      >
        {LEGAL_LINKS.map((l) => (
          // Vùng bấm cao 32px (Lighthouse/WCAG: tối thiểu 24×24) cho dễ bấm trên điện thoại.
          <Link key={l.href} href={l.href} className="inline-flex items-center min-h-8 px-1 text-[var(--text-muted)] hover:underline">
            {l.label}
          </Link>
        ))}
      </nav>
      <div className="max-w-[1400px] mx-auto flex flex-col md:flex-row items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
        <div>© 2026 TOEIC Diary</div>
        <div className="text-center">
          Audio và nội dung thuộc bản quyền của ETS. Ứng dụng chỉ dùng cho mục đích học tập cá nhân.
        </div>
        <div>v1.0 MVP</div>
      </div>
    </footer>
  );
}
