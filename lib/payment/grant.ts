import { prisma } from "@/lib/db/prisma";
import { sendPushToUser } from "@/lib/push";
import { PRODUCT_NAME, extendExpiry, fmtDateVn } from "@/lib/payment/khoa0";

/**
 * Marks an order paid and grants access. Idempotent and race-safe: the
 * status flip is a conditional update, so a webhook and a status poll landing
 * together extend the subscription only once.
 *
 * A cancelled or rejected order is still granted when money really arrived
 * (payOS confirmed it) — the buyer paid, so they get what they paid for.
 *
 * Returns the new expiry for subscription orders, null for legacy lifetime
 * orders, or false if the order was already paid / doesn't exist.
 */
export async function grantPurchase(purchaseId: string, approvedBy: string): Promise<Date | null | false> {
  const result = await prisma.$transaction(async (tx) => {
    const { count } = await tx.coursePurchase.updateMany({
      where: { id: purchaseId, status: { not: "paid" } },
      data: { status: "paid", paidAt: new Date(), approvedBy },
    });
    if (count === 0) return false as const;

    const purchase = await tx.coursePurchase.findUniqueOrThrow({ where: { id: purchaseId } });
    const profile = await tx.profile.findUnique({
      where: { id: purchase.userId },
      select: { enrolledCourses: true, premiumUntil: true },
    });
    if (!profile) return false as const;

    if (purchase.planMonths) {
      const until = extendExpiry(profile.premiumUntil, purchase.planMonths);
      await tx.profile.update({ where: { id: purchase.userId }, data: { premiumUntil: until } });
      return { userId: purchase.userId, until };
    }

    // Legacy lifetime order.
    if (!profile.enrolledCourses.includes(purchase.courseId)) {
      await tx.profile.update({
        where: { id: purchase.userId },
        data: { enrolledCourses: { set: [...profile.enrolledCourses, purchase.courseId] } },
      });
    }
    return { userId: purchase.userId, until: null };
  });

  if (result === false) return false;

  // Best-effort; the in-app celebration popup covers users without push.
  await sendPushToUser(result.userId, {
    title: "🎉 Đã kích hoạt " + PRODUCT_NAME,
    body: result.until
      ? `Toàn bộ bài luyện đã mở khoá đến ${fmtDateVn(result.until)}.`
      : "Toàn bộ bài luyện nghe, ngữ pháp và đọc hiểu giờ đã mở khoá không giới hạn.",
    url: "/dictation",
  }).catch((e) => console.error("[grantPurchase] sendPushToUser failed:", e));

  return result.until;
}
