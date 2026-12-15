/**
 * Lịch lặp từ sai trong Luyện nhớ (hw/PracticeRunner — dùng cho BTVN và bộ thẻ).
 *
 *  - Sai lần đầu: từ còn phải gặp lại 2–3 lần; lần gặp lại đầu sau 2–3 từ khác.
 *  - Gặp lại mà đúng: bớt một lần; còn lần nào thì quay lại sau 3–6 từ.
 *  - Gặp lại mà sai: thêm một lần (tối đa còn 4), quay lại sau 2–3 từ.
 *  - Từ chỉ "xong" khi đúng và không còn lần lặp nào.
 *  - Không hỏi một từ hai lần liền nhau, trừ khi chỉ còn mỗi từ đó.
 */

export const LAP_TOI_DA = 4;
const SAU_KHI_SAI: [number, number] = [2, 3];
const SAU_KHI_DUNG: [number, number] = [3, 6];

const ngauNhien = ([a, b]: [number, number]) => a + Math.floor(Math.random() * (b - a + 1));

export interface KetQuaLap {
  /** Số lần còn phải gặp lại sau câu này */
  con: number;
  /** Chen lại sau bao nhiêu từ (null = xong, bỏ khỏi hàng) */
  sau: number | null;
}

/** `con` = số lần còn phải gặp lại TRƯỚC câu trả lời này. */
export function sauTraLoi(con: number, ok: boolean): KetQuaLap {
  if (!ok) {
    const moi = con === 0 ? ngauNhien([2, 3]) : Math.min(con + 1, LAP_TOI_DA);
    return { con: moi, sau: ngauNhien(SAU_KHI_SAI) };
  }
  if (con > 1) return { con: con - 1, sau: ngauNhien(SAU_KHI_DUNG) };
  return { con: 0, sau: null };
}

/** Hàng đợi sau khi bỏ từ đầu hàng và (nếu cần) chen nó lại sau `sau` từ. */
export function hangKeTiep(queue: string[], sau: number | null): string[] {
  const [head, ...rest] = queue;
  if (sau === null || head === undefined) return rest;
  const i = Math.min(sau, rest.length);
  return [...rest.slice(0, i), head, ...rest.slice(i)];
}
