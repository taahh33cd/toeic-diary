import Link from "next/link";
import { BrandLogo, BrandMark } from "./BrandLogo";

interface BrandProps {
  /** Size variant */
  size?: "sm" | "md" | "lg";
  /** Link destination — defaults to "/" */
  href?: string;
  /** Extra className on wrapper */
  className?: string;
  /** Override the wordmark text (e.g. personalised journal title) */
  label?: string;
}

const sizes = {
  sm: { text: "text-base", gap: "gap-1.5", mark: 24, logo: 28 },
  md: { text: "text-xl",   gap: "gap-2",   mark: 32, logo: 36 },
  lg: { text: "text-2xl",  gap: "gap-2.5", mark: 40, logo: 44 },
};

/**
 * Logo TOEIC Diary. Không có `label`: logo ngang V2. Có `label` (vd "Lan's TOEIC
 * Diary"): biểu tượng cuốn sổ kèm chữ. Viền sổ theo --text-primary nên hợp cả
 * nền sáng lẫn tối.
 */
export function Brand({ size = "md", href = "/", className = "", label }: BrandProps) {
  const s = sizes[size];

  return (
    <Link
      href={href}
      className={`inline-flex items-center ${s.gap} no-underline group ${className}`}
      style={{ color: "var(--text-primary, #2C1E0F)" }}
      aria-label={label ?? "TOEIC Diary"}
    >
      {label ? (
        <>
          <BrandMark size={s.mark} outline="currentColor" />
          <span className={`${s.text} font-bold leading-none tracking-tight`}>{label}</span>
        </>
      ) : (
        <BrandLogo height={s.logo} outline="currentColor" />
      )}
    </Link>
  );
}
