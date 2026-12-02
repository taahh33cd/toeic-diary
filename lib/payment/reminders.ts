import { prisma } from "@/lib/db/prisma";
import { sendPushToUser } from "@/lib/push";
import { PRODUCT_NAME, fmtDateVn } from "@/lib/payment/khoa0-plans";

/** "yyyy-mm-dd" of a date in Vietnam time. */
function ictDay(d: Date): string {
  return new Date(d.getTime() + 7 * 3_600_000).toISOString().slice(0, 10);
}

/**
 * Push a renewal reminder to Gói Tự luyện subscribers whose plan ends in
 * 3 days or today (VN calendar days). Runs once a day from the daily cron, so
 * each subscriber gets each reminder once without extra bookkeeping.
 */
export async function remindExpiringSubscriptions(now = new Date()): Promise<number> {
  const today = ictDay(now);
  const in3 = ictDay(new Date(now.getTime() + 3 * 86_400_000));

  // Window wide enough to cover both target days whatever the hour.
  const subs = await prisma.profile.findMany({
    where: {
      premiumUntil: {
        gte: new Date(now.getTime() - 86_400_000),
        lte: new Date(now.getTime() + 5 * 86_400_000),
      },
    },
    select: { id: true, premiumUntil: true },
  });

  let sent = 0;
  for (const s of subs) {
    const day = ictDay(s.premiumUntil!);
    const isToday = day === today;
    if (!isToday && day !== in3) continue;
    await sendPushToUser(s.id, {
      title: isToday ? `${PRODUCT_NAME} hết hạn hôm nay` : `${PRODUCT_NAME} còn 3 ngày`,
      body: isToday
        ? "Gia hạn để tiếp tục luyện không giới hạn — kết quả cũ vẫn được giữ nguyên."
        : `Gói của bạn hết hạn ngày ${fmtDateVn(s.premiumUntil!)}. Gia hạn sớm vẫn được cộng nối tiếp.`,
      url: "/course/khoa-0",
    }).catch((e) => console.error("[remindExpiringSubscriptions] push failed:", e));
    sent++;
  }
  return sent;
}
