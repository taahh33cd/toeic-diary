/**
 * Gói Tự luyện (Khoá 0) — plans and pure helpers. Client-safe (no Node APIs);
 * server-only payment helpers live in ./khoa0.ts, which re-exports this file.
 */

/** Course id 0 == "Khoá 0" in components/course/CourseCards.tsx */
export const KHOA0_COURSE_ID = 0;

/** Public name of Khoá 0 — use this in every user-facing string. */
export const PRODUCT_NAME = "Gói Tự luyện";

export type PlanMonths = 1 | 6 | 12;

export type Plan = {
  months: PlanMonths;
  price: number; // VND
  label: string;
  recommended?: boolean;
};

/** Keep in sync with docs/marketing.md. */
export const PLANS: Plan[] = [
  { months: 1, price: 29000, label: "1 tháng" },
  { months: 6, price: 169000, label: "6 tháng" },
  { months: 12, price: 299000, label: "12 tháng", recommended: true },
];

export const DEFAULT_PLAN: PlanMonths = 12;

export function getPlan(months: unknown): Plan | null {
  const n = Number(months);
  return PLANS.find((p) => p.months === n) ?? null;
}

/** Price per month rounded to the nearest 100đ, for "chỉ ~25k/tháng" copy. */
export function perMonth(plan: Plan): number {
  return Math.round(plan.price / plan.months / 100) * 100;
}

/** "29.000đ" */
export function fmtVnd(n: number): string {
  return n.toLocaleString("vi-VN") + "đ";
}

/** "25k" */
export function fmtK(n: number): string {
  return `${Math.round(n / 1000)}k`;
}

/** New expiry after buying `months` on top of `current` (calendar months). */
export function extendExpiry(current: Date | null | undefined, months: number, now = new Date()): Date {
  const base = current && current.getTime() > now.getTime() ? new Date(current) : new Date(now);
  const d = new Date(base);
  d.setMonth(d.getMonth() + months);
  return d;
}

/** Whole days left until `until` (ceil), 0 if past. */
export function daysLeft(until: Date | string | null | undefined, now = new Date()): number {
  if (!until) return 0;
  const ms = new Date(until).getTime() - now.getTime();
  return ms > 0 ? Math.ceil(ms / 86_400_000) : 0;
}

/** "dd/mm/yyyy" in Vietnam time. */
export function fmtDateVn(d: Date | string): string {
  return new Date(d).toLocaleDateString("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}
