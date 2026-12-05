/**
 * Thang level của nghe chép. Màu đi theo LOẠI BÀI chứ không theo số level:
 * Part 1–2 chỉ có 2 level và level 2 của chúng là chép cả câu (cùng màu với L3 của Part 3–4).
 * Biến màu khai trong app/globals.css (--lvl-*).
 */
export type StepKind = "fill" | "more" | "full" | "summary";

export type LevelStep = { level: number; kind: StepKind; label: string; short: string };

const FILL: Omit<LevelStep, "level"> = { kind: "fill", label: "Điền từ", short: "Điền từ" };
const MORE: Omit<LevelStep, "level"> = { kind: "more", label: "Nhiều chỗ trống", short: "Nhiều trống" };
const FULL: Omit<LevelStep, "level"> = { kind: "full", label: "Chép cả câu", short: "Chép câu" };
const SUMMARY: Omit<LevelStep, "level"> = { kind: "summary", label: "Tóm tắt ý (AI chấm)", short: "Tóm tắt" };

export function stepsOf(part: number): LevelStep[] {
  return part <= 2
    ? [{ level: 1, ...FILL }, { level: 2, ...FULL }]
    : [{ level: 1, ...FILL }, { level: 2, ...MORE }, { level: 3, ...FULL }, { level: 4, ...SUMMARY }];
}

export function stepOf(part: number, level: number): LevelStep | undefined {
  return stepsOf(part).find((s) => s.level === level);
}

export const stepColor = (k: StepKind) => `var(--lvl-${k})`;
export const stepTint = (k: StepKind, pct: number) => `color-mix(in srgb, var(--lvl-${k}) ${pct}%, var(--bg-primary))`;

export const PART_NAMES: Record<number, string> = { 1: "Photographs", 2: "Question–Response", 3: "Conversations", 4: "Talks" };

/** Điểm tối thiểu để tính là xong một bài × level (giống trang Part). */
export const PASS = 70;
