"use client";

import { useEffect, useState } from "react";

/**
 * Số đơn Khoá 0 đang chờ xác nhận (status = "submitted").
 *
 * Badge này từng là chỗ ngốn Fluid Active CPU số một: hook được mount ở cả
 * Sidebar lẫn MobileNav (một cái ẩn bằng CSS nhưng hook vẫn chạy) nên poll
 * 2 lượt/45 giây suốt thời gian tab admin còn mở — hàng chục nghìn lượt gọi
 * mỗi tháng chỉ để đếm một bảng vài dòng. Nay:
 *
 * - Trạng thái nằm ở cấp module: bao nhiêu component dùng cũng chỉ MỘT nhịp poll.
 * - Nhịp giãn ra POLL_MS, và ngưng hẳn khi tab bị ẩn (máy để mở qua đêm không
 *   còn gọi nữa).
 * - Quay lại tab (focus / visibilitychange) hay trang purchases bắn event
 *   "purchases:changed" (duyệt/từ chối) thì nạp lại ngay, nên badge vẫn kịp.
 */
const POLL_MS = 300_000; // 5 phút

let currentCount = 0;
let timer: ReturnType<typeof setInterval> | null = null;
let inFlight = false;
const listeners = new Set<(n: number) => void>();

async function refresh() {
  // Tab ẩn thì khỏi hỏi — quay lại tab sẽ có nhịp nạp riêng.
  if (typeof document !== "undefined" && document.visibilityState === "hidden") return;
  if (inFlight) return;
  inFlight = true;
  try {
    const res = await fetch("/api/admin/purchases/count", { cache: "no-store" });
    if (!res.ok) return;
    const data = await res.json();
    const next = typeof data.count === "number" ? data.count : 0;
    if (next !== currentCount) {
      currentCount = next;
      listeners.forEach((fn) => fn(next));
    }
  } catch {
    /* ignore */
  } finally {
    inFlight = false;
  }
}

function onVisible() {
  if (document.visibilityState === "visible") void refresh();
}

function start() {
  void refresh();
  timer = setInterval(() => void refresh(), POLL_MS);
  window.addEventListener("focus", refresh);
  window.addEventListener("purchases:changed", refresh);
  document.addEventListener("visibilitychange", onVisible);
}

function stop() {
  if (timer) clearInterval(timer);
  timer = null;
  window.removeEventListener("focus", refresh);
  window.removeEventListener("purchases:changed", refresh);
  document.removeEventListener("visibilitychange", onVisible);
}

export function usePendingPurchases(): number {
  // Giá trị khởi tạo lấy luôn từ cấp module, nên component mount sau không phải
  // chờ nhịp poll kế tiếp mới có số.
  const [count, setCount] = useState(currentCount);

  useEffect(() => {
    listeners.add(setCount);
    if (listeners.size === 1) start();
    return () => {
      listeners.delete(setCount);
      if (listeners.size === 0) stop();
    };
  }, []);

  return count;
}
