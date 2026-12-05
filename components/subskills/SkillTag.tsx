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

export function SkillIcon({ family, size = 14 }: { family: SkillFamily; size?: number }) {
  const Icon = ICON[family];
  return <Icon size={size} strokeWidth={2} color={skillColor(family)} aria-hidden />;
}

/** Nhãn phân loại nhỏ: icon nét mảnh + "LISTENING · PART 2", cùng màu kỹ năng. */
export function SkillTag({ family, detail }: { family: SkillFamily; detail?: string }) {
  return (
    <span
      style={{
        display: "inline-flex", alignItems: "center", gap: 6, fontSize: FS.xs, fontWeight: 700,
        letterSpacing: "0.06em", textTransform: "uppercase", color: skillColor(family), lineHeight: 1.2,
      }}
    >
      <SkillIcon family={family} />
      {familyLabel(family)}
      {detail ? <span style={{ fontWeight: 600 }}>· {detail}</span> : null}
    </span>
  );
}
