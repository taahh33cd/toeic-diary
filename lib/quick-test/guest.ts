/**
 * Những gì khách làm ở trang chủ trước khi có tài khoản (kiểm tra nhanh, mục
 * tiêu đã chọn) — giữ ở localStorage để màn "Lần đầu mở nhật ký" điền sẵn.
 * Chỉ dùng ở client.
 */

const KEY = "td_guest_v1";

export type GuestData = {
  quickTest?: { estimate: number; low: number; high: number; weakest: number | null; at: string };
  goal?: { target: number; examMonth?: string; minutesPerDay?: number; startScore: number | null };
};

export function readGuest(): GuestData {
  if (typeof window === "undefined") return {};
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? "{}") as GuestData;
  } catch {
    return {};
  }
}

export function writeGuest(patch: GuestData): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...readGuest(), ...patch }));
  } catch {
    /* chế độ ẩn danh / hết chỗ — bỏ qua, chỉ mất phần điền sẵn */
  }
}

export function clearGuestGoal(): void {
  const g = readGuest();
  delete g.goal;
  try {
    localStorage.setItem(KEY, JSON.stringify(g));
  } catch {
    /* bỏ qua */
  }
}
