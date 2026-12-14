"use client";

import { useSyncExternalStore } from "react";
import { GoalForm } from "./GoalForm";
import { readGuest } from "@/lib/quick-test/guest";
import type { SelfGoal } from "@/lib/journal/self/goal";

const noopSubscribe = () => () => {};

/**
 * Form mục tiêu lần đầu: điền sẵn từ những gì khách đã làm ở trang chủ trước
 * khi đăng ký (kiểm tra nhanh, mục tiêu đã chọn). Đọc localStorage qua
 * useSyncExternalStore để bản server và bản client khớp nhau; có dữ liệu thì
 * `key` đổi và form dựng lại với giá trị điền sẵn.
 */
export function GuestGoalForm({ initial, todayKey, next }: { initial: Partial<SelfGoal>; todayKey: string; next: string }) {
  const raw = useSyncExternalStore(noopSubscribe, () => JSON.stringify(readGuest()), () => "{}");
  const guest = JSON.parse(raw) as ReturnType<typeof readGuest>;
  const merged: Partial<SelfGoal> = {
    target: initial.target ?? guest.goal?.target,
    examMonth: initial.examMonth ?? guest.goal?.examMonth,
    minutesPerDay: initial.minutesPerDay ?? guest.goal?.minutesPerDay,
    startScore: initial.startScore ?? guest.quickTest?.estimate ?? guest.goal?.startScore ?? null,
  };
  return <GoalForm key={raw} initial={merged} todayKey={todayKey} next={next} />;
}
