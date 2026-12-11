import { sendPushToAdminSubs } from "@/lib/push";
import { getOverview, todayVn } from "./metrics";

const tr = (v: number) => (v >= 1e6 ? `${(v / 1e6).toLocaleString("vi-VN", { maximumFractionDigits: 1 })} tr` : `${v.toLocaleString("vi-VN")} đ`);
const delta = (a: number, b: number) => (a === b ? "=" : a > b ? `+${a - b}` : `−${b - a}`);

/** Thứ 2 theo giờ VN: push tóm tắt 7 ngày qua cho admin. Ngày khác không làm gì. */
export async function weeklySummary(now = new Date()): Promise<boolean> {
  const day = new Date(`${todayVn(now)}T00:00:00Z`).getUTCDay();
  if (day !== 1) return false;
  const o = await getOverview(7);
  await sendPushToAdminSubs({
    title: "Tuần qua 📊",
    body:
      `${o.active.now} HV hoạt động (${delta(o.active.now, o.active.prev)}) · ` +
      `${o.signups.now} đăng ký mới · doanh thu ${tr(o.revenue.now)}` +
      (o.atRisk.length ? ` · ${o.atRisk.length} HV sắp bỏ cuộc` : ""),
    url: "/hq",
  });
  return true;
}
