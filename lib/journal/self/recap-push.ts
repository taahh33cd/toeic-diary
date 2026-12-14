/**
 * Thông báo tổng kết tuần — gọi từ cron daily-student (20:00 giờ VN), chỉ chạy
 * vào Chủ nhật. Gửi cho mọi học viên đã bật thông báo và có học trong tuần.
 */

import { prisma } from "@/lib/db/prisma";
import { isUsageExempt } from "@/lib/access";
import { sendPushToUser } from "@/lib/push";
import { mondayOf, vnDateKey } from "@/lib/roadmap/vn-date";
import { fmtMinutes, loadWeeklyRecap } from "./recap";

export async function sendWeeklyRecaps(now = new Date()): Promise<{ sent: number; skipped: number }> {
  const today = vnDateKey(now);
  if (new Date(`${today}T00:00:00Z`).getUTCDay() !== 0) return { sent: 0, skipped: 0 };
  const monday = mondayOf(today);

  const subs = await prisma.pushSubscription.findMany({ distinct: ["userId"], select: { userId: true } });
  const profiles = await prisma.profile.findMany({
    where: { id: { in: subs.map((s) => s.userId) }, role: "student" },
    select: { id: true, role: true, studentCode: true, enrolledCourses: true, premiumUntil: true },
  });

  let sent = 0, skipped = 0;
  // Lần lượt từng người: mỗi bản tổng kết đọc vài bảng, chạy song song hết
  // một lúc sẽ dồn kết nối DB.
  for (const p of profiles) {
    try {
      const r = await loadWeeklyRecap(p.id, monday);
      if (r.minutes === 0) { skipped++; continue; }
      const deep = isUsageExempt(p);
      const highlight = r.milestones.find((m) => deep || !m.deep)?.title;
      const parts = [
        `${r.daysStudied}/7 ngày có học`,
        deep && r.estimate?.delta ? `điểm ước tính ${r.estimate.delta > 0 ? "+" : ""}${r.estimate.delta}` : null,
        highlight ?? null,
      ].filter(Boolean);
      const res = await sendPushToUser(p.id, {
        title: `📒 Tuần ${r.weekNo}: ${fmtMinutes(r.minutes)} luyện TOEIC`,
        body: `${parts.join(" · ")}. Xem & chia sẻ tổng kết tuần.`,
        url: `/journal/recap?week=${monday}`,
      });
      if (res.sent > 0) sent++; else skipped++;
    } catch (e) {
      skipped++;
      console.error("[recap-push] failed for", p.id, e);
    }
  }
  return { sent, skipped };
}
