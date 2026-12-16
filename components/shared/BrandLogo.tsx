import type { JSX } from "react";
import { B1, B1_SMALL, OUTLINE, V1, V2, type LogoArt } from "@/lib/brand/logo-art";

/**
 * Logo TOEIC Diary, vẽ từ lib/brand/logo-art.ts (sinh bởi scripts/brand/build-logo.py).
 * Không dùng hook / "use client" để next/og (Satori) cũng vẽ được.
 * `outline` là màu viền cuốn sổ: nền sáng dùng espresso, nền tối dùng kem.
 */
export function renderArt(art: LogoArt, outline: string): JSX.Element[] {
  return art.nodes.map((n, i) => {
    const attrs = Object.fromEntries(Object.entries(n.attrs).map(([k, v]) => [k, v === OUTLINE ? outline : v]));
    return n.tag === "rect" ? <rect key={i} {...attrs} /> : <path key={i} {...attrs} />;
  });
}

function a11y(title?: string) {
  return title ? { role: "img", "aria-label": title } : { "aria-hidden": true as const };
}

/** Biểu tượng B1 (cuốn sổ + mũi tên). `detailed` = bản có dòng kẻ, chỉ nên dùng từ ~64px. */
export function BrandMark({ size, outline = "#2C1E0F", detailed = false, title }: { size: number; outline?: string; detailed?: boolean; title?: string }) {
  const art = detailed ? B1 : B1_SMALL;
  return (
    <svg width={size} height={size} viewBox={art.viewBox} style={{ flexShrink: 0 }} {...a11y(title)}>
      {renderArt(art, outline)}
    </svg>
  );
}

/** Logo ngang V2: cuốn sổ nằm ngang, tên "TOEIC Diary" trên bìa. */
export function BrandLogo({ height, outline = "#2C1E0F", title }: { height: number; outline?: string; title?: string }) {
  return (
    <svg width={Math.round((height * V2.width) / V2.height)} height={height} viewBox={V2.viewBox} style={{ flexShrink: 0 }} {...a11y(title)}>
      {renderArt(V2, outline)}
    </svg>
  );
}

/** Logo V1: cuốn sổ đứng, tên "TOEIC Diary" in trên bìa (hẹp, hợp chỗ chật như header điện thoại). */
export function BrandBook({ height, outline = "#2C1E0F", title }: { height: number; outline?: string; title?: string }) {
  return (
    <svg width={Math.round((height * V1.width) / V1.height)} height={height} viewBox={V1.viewBox} style={{ flexShrink: 0 }} {...a11y(title)}>
      {renderArt(V1, outline)}
    </svg>
  );
}
