"use client";

import { IntentLink } from "@/components/shared/IntentLink";
import { BrandBook, BrandLogo } from "@/components/shared/BrandLogo";

/**
 * Góc trái header các khu: logo có chữ TOEIC Diary (V2) | tên khu · tên học viên.
 * Header các khu đều có nền đậm nên viền sổ màu kem; chữ ăn theo `color` của header.
 * Tên dài thì cắt "…", logo không co lại.
 * `compactOnMobile`: dưới 640px thay V2 (rộng ~120px) bằng V1 (sổ đứng, rộng ~38px) để còn chỗ cho tên.
 */
export function AreaBrand({
  href,
  area,
  name,
  logoHeight = 44,
  compactOnMobile = false,
}: {
  href: string;
  area: string;
  name?: string | null;
  logoHeight?: number;
  compactOnMobile?: boolean;
}) {
  return (
    <IntentLink
      href={href}
      aria-label={`TOEIC Diary — ${area}`}
      style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0, color: "inherit", textDecoration: "none" }}
    >
      {compactOnMobile ? (
        <>
          <span className="flex sm:hidden shrink-0"><BrandBook height={logoHeight} outline="#FFFDF6" /></span>
          <span className="hidden sm:flex shrink-0"><BrandLogo height={logoHeight} outline="#FFFDF6" /></span>
        </>
      ) : (
        <BrandLogo height={logoHeight} outline="#FFFDF6" />
      )}
      <span aria-hidden="true" style={{ width: 1, height: 22, background: "currentColor", opacity: 0.35, flexShrink: 0 }} />
      <span style={{ minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontWeight: 700 }}>
        {area}
        {name && <span style={{ fontWeight: 500, opacity: 0.75 }}> · {name}</span>}
      </span>
    </IntentLink>
  );
}
