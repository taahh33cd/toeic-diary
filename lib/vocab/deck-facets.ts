/**
 * Phân loại bộ thư viện cho bộ lọc ở xưởng soạn bộ.
 *
 * Phần lớn bộ đặt tên kiểu "TEST 7 - ETS 2024 (LC) - P1": nguồn đề, số test
 * và Nghe/Đọc đọc thẳng từ tên, không bắt ai nhập. Bộ chủ đề không theo mẫu
 * thì nguồn là "Khác" và được phân loại bằng nhãn gắn tay.
 */

export type Skill = "LC" | "RC";

export interface DeckFacets {
  /** "ETS 2026", "ETS 2024", … hoặc "Khác" */
  src: string;
  test: number | null;
  skill: Skill | null;
}

export function facetsFromTitle(title: string, part: number | null): DeckFacets {
  const t = title || "";
  const ets = t.match(/\bETS\s*[-–]?\s*(20\d{2})\b/i);
  const test = t.match(/\bTEST\s*(\d{1,2})\b/i);
  const sk = t.match(/\b(LC|RC)\b/i);
  const skill: Skill | null = sk ? (sk[1].toUpperCase() as Skill) : part ? (part <= 4 ? "LC" : "RC") : null;
  return {
    src: ets ? `ETS ${ets[1]}` : "Khác",
    test: test ? Number(test[1]) : null,
    skill,
  };
}

/** Nhãn gắn tay, lưu trong cột sheet của bộ (`sheet.tags`). */
export function tagsFrom(sheet: unknown): string[] {
  const v = (sheet && typeof sheet === "object" ? (sheet as Record<string, unknown>).tags : null) as unknown;
  if (!Array.isArray(v)) return [];
  return cleanTags(v.filter((x): x is string => typeof x === "string"));
}

/** Bỏ khoảng trắng thừa, bỏ trùng (không phân biệt hoa thường), tối đa 12 nhãn × 30 ký tự. */
export function cleanTags(tags: string[]): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const raw of tags) {
    const t = raw.replace(/\s+/g, " ").trim().slice(0, 30);
    const k = t.toLowerCase();
    if (!t || seen.has(k)) continue;
    seen.add(k);
    out.push(t);
    if (out.length >= 12) break;
  }
  return out;
}

/** So sánh tên theo kiểu tự nhiên: "TEST 2" đứng trước "TEST 10". */
export const naturalCompare = (a: string, b: string) => a.localeCompare(b, "vi", { numeric: true, sensitivity: "base" });
