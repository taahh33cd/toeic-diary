"use client";

import { IntentLink } from "@/components/shared/IntentLink";
import { BrandLogo } from "@/components/shared/BrandLogo";

/**
 * Góc trái header các khu: logo có chữ TOEIC Diary (V2) | tên khu · tên học viên.
 * Header các khu đều có nền đậm nên viền sổ màu kem; chữ ăn theo `color` của header.
 * Tên dài thì cắt "…", logo không co lại.
 */
export function AreaBrand({ href, area, name, logoHeight = 44 }: { href: string; area: string; name?: string | null; logoHeight?: number }) {
  return (
    <IntentLink
      href={href}
      aria-label={`TOEIC Diary — ${area}`}
      style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0, color: "inherit", textDecoration: "none" }}
    >
      <BrandLogo height={logoHeight} outline="#FFFDF6" />
      <span aria-hidden="true" style={{ width: 1, height: 22, background: "currentColor", opacity: 0.35, flexShrink: 0 }} />
      <span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontWeight: 700 }}>
        {area}
        {name && <span style={{ fontWeight: 500, opacity: 0.75 }}> · {name}</span>}
      </span>
    </IntentLink>
  );
}
