import type { TodayTask } from "@/lib/journal/self/today";
import type { IconKey } from "./icons";
import type { TodayItem } from "./TodayCard";

const WEEKDAY = ["Chủ nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"];

/** "Thứ Ba 15/12" từ "2026-12-15". */
export function dateLabel(todayKey: string): string {
  const [, m, d] = todayKey.split("-");
  return `${WEEKDAY[new Date(`${todayKey}T00:00:00Z`).getUTCDay()]} ${d}/${m}`;
}

function iconFor(key: string): IconKey {
  if (key === "vocab") return "cards";
  if (key.startsWith("resume-")) return "play";
  if (key.startsWith("lis-") || key === "start-dict") return "pen";
  return "head";
}

/** Việc do sổ gợi ý (server, theo dữ liệu học) → dòng của thẻ Hôm nay. */
export function itemFromTask(t: TodayTask): TodayItem {
  const mins = t.meta && /^~(\d+) phút$/.exec(t.meta);
  // "vì sót đuôi -s 9 lần" → "Vì sót đuôi -s 9 lần"
  // Gọn: bỏ phần giải thích trong ngoặc và vế sau dấu chấm phẩy.
  const short = t.reason?.replace(/\s*\([^)]*\)/g, "").split(";")[0].trim();
  const reason = short ? short.charAt(0).toUpperCase() + short.slice(1) : undefined;
  return {
    key: t.key,
    href: t.href,
    title: t.title,
    reason,
    minutes: mins ? Number(mins[1]) : undefined,
    meta: mins ? undefined : t.meta,
    tone: "todo",
    done: t.done,
    icon: iconFor(t.key),
  };
}
