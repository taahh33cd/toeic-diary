/**
 * lib/homework/repair-links.ts — đưa link của bài kho trong BTVN đã lưu về
 * đúng link hiện tại của kho.
 *
 * Mỗi bài lấy từ kho lưu cả `catalogId` lẫn `link` (khung soạn chỉ giữ
 * `catalogId` khi link còn y như link kho). Khi kho đổi link — vd sửa lỗi full
 * test / luyện part từng ghép slug thay vì số đề — các BTVN đã giao vẫn giữ link
 * cũ. Ở đây so `link` với link kho theo `catalogId` và sửa lại.
 *
 * Không đụng bài không có `catalogId` (link ngoài, bài gõ tay) và bài mà mã kho
 * không còn (đề đã bị bỏ khỏi kho): không có link đúng nào để thay.
 */

import { getAdminDb } from "@/lib/firebase/admin";
import { getCatalogItem } from "@/lib/roadmap/catalog";
import type { Homework, HwItem } from "@/lib/firebase/types";
import { HW_SECTION_KEYS } from "./content";

/** Sửa link trong một BTVN. Trả BTVN mới (hoặc chính nó nếu không có gì đổi). */
export function repairHomework<T extends Partial<Homework>>(hw: T): { hw: T; changed: number } {
  let changed = 0;
  let out: T | null = null;
  for (const k of HW_SECTION_KEYS) {
    const items = hw[k] as HwItem[] | undefined;
    if (!Array.isArray(items)) continue;
    let next: HwItem[] | null = null;
    items.forEach((it, i) => {
      if (!it?.catalogId) return;
      const href = getCatalogItem(it.catalogId)?.href;
      if (!href || it.link === href) return;
      next ??= items.slice();
      next[i] = { ...it, link: href };
      changed++;
    });
    if (next) {
      out ??= { ...hw };
      (out as Record<string, unknown>)[k] = next;
    }
  }
  return { hw: out ?? hw, changed };
}

/** Sửa link trong cả danh sách BTVN (mảng hoặc object như RTDB trả về). */
export function repairHomeworkList(raw: unknown): { value: unknown; changed: number } {
  if (!raw || typeof raw !== "object") return { value: raw, changed: 0 };
  let changed = 0;
  if (Array.isArray(raw)) {
    const value = raw.map((h) => {
      if (!h || typeof h !== "object") return h;
      const r = repairHomework(h as Homework);
      changed += r.changed;
      return r.hw;
    });
    return { value: changed ? value : raw, changed };
  }
  const value: Record<string, unknown> = {};
  for (const [key, h] of Object.entries(raw as Record<string, unknown>)) {
    if (!h || typeof h !== "object") {
      value[key] = h;
      continue;
    }
    const r = repairHomework(h as Homework);
    changed += r.changed;
    value[key] = r.hw;
  }
  return { value: changed ? value : raw, changed };
}

/**
 * Sửa link trong một danh sách BTVN ở RTDB (`students/{code}/homework` hoặc
 * `classes/{id}/homework`). Ghi bằng transaction nên không đè thay đổi giáo
 * viên vừa lưu cùng lúc. Trả số bài đã sửa.
 */
export async function repairHomeworkAt(path: string): Promise<number> {
  let changed = 0;
  await getAdminDb()
    .ref(path)
    .transaction((cur: unknown) => {
      // Lần gọi đầu có thể chưa có dữ liệu (null): trả nguyên để server gửi
      // giá trị thật và gọi lại. Trả undefined ở đây là huỷ luôn cả lượt.
      if (cur === null) return cur;
      const r = repairHomeworkList(cur);
      changed = r.changed;
      // undefined = huỷ transaction, không ghi gì khi không có gì để sửa.
      return r.changed ? r.value : undefined;
    });
  return changed;
}

/** Sửa link trong BTVN của mọi lớp. Dùng cho cron chạy hằng ngày. */
export async function repairAllClasses(): Promise<number> {
  const snap = await getAdminDb().ref("classes").get();
  const ids = Object.keys((snap.val() ?? {}) as Record<string, unknown>);
  let total = 0;
  for (const id of ids) total += await repairHomeworkAt(`classes/${id}/homework`).catch(() => 0);
  return total;
}
