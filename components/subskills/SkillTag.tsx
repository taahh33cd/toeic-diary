import { BookOpen, Headphones, Mic, PenLine, type LucideIcon } from "lucide-react";
import { FS } from "@/lib/ui/scale";
import { familyLabel, type SkillFamily } from "@/lib/subskills/registry";

const ICON: Record<SkillFamily, LucideIcon> = {
  listening: Headphones,
  reading: BookOpen,
  speaking: Mic,
  writing: PenLine,
};

/** Màu của một kỹ năng — biến CSS khai trong globals.css (:root / .dark). */
export const skillColor = (f: SkillFamily) => `var(--skill-${f})`;
/** Nền tô: pct% màu kỹ năng trộn vào nền trang (đục, dùng được ở cả sáng/tối). */
export const skillTint = (f: SkillFamily, pct: number) => `color-mix(in srgb, var(--skill-${f}) ${pct}%, var(--bg-primary))`;

export function SkillIcon({ family, size = 14, color }: { family: SkillFamily; size?: number; color?: string }) {
  const Icon = ICON[family];
  return <Icon size={size} strokeWidth={2} color={color ?? skillColor(family)} aria-hidden />;
}

const caps = { fontSize: FS.xs, fontWeight: 700, letterSpacing: "0.06em", textTransform: "uppercase", lineHeight: 1.2 } as const;

/** Nhãn phân loại: pill đặc màu kỹ năng (icon nét mảnh + "LISTENING"), chi tiết part đứng sau cùng màu. */
export function SkillTag({ family, detail }: { family: SkillFamily; detail?: string }) {
  return (
    <span style={{ display: "inline-flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
      <span
        style={{
          ...caps, display: "inline-flex", alignItems: "center", gap: 5, padding: "3px 9px 3px 7px", borderRadius: 999,
          background: skillColor(family), color: "var(--skill-on)",
        }}
      >
        <SkillIcon family={family} size={13} color="var(--skill-on)" />
        {familyLabel(family)}
      </span>
      {detail ? <span style={{ ...caps, fontWeight: 600, color: skillColor(family) }}>{detail}</span> : null}
    </span>
  );
}
