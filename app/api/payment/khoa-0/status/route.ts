import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/db/prisma";
import { KHOA0_COURSE_ID } from "@/lib/payment/khoa0";
import { getPayOS, payosConfigured } from "@/lib/payment/payos";
import { grantPurchase } from "@/lib/payment/grant";

export const dynamic = "force-dynamic";

/**
 * GET /api/payment/khoa-0/status
 * Polled by the checkout screen. Returns the latest order's status. For payOS
 * orders it also asks payOS directly, so a missed or delayed webhook never
 * leaves a paid buyer waiting.
 */
export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const purchase = await prisma.coursePurchase.findFirst({
    where: { userId: user.id, courseId: KHOA0_COURSE_ID, status: { not: "cancelled" } },
    orderBy: { createdAt: "desc" },
    select: { id: true, status: true, orderCode: true },
  });
  if (!purchase) return NextResponse.json({ status: "none" });

  if (
    (purchase.status === "pending" || purchase.status === "submitted") &&
    purchase.orderCode !== null &&
    payosConfigured()
  ) {
    try {
      const link = await getPayOS().paymentRequests.get(Number(purchase.orderCode));
      if (link.status === "PAID") {
        await grantPurchase(purchase.id, "payos");
        purchase.status = "paid";
      }
    } catch (e) {
      console.error("[khoa-0/status] payOS lookup failed:", e instanceof Error ? e.message : e);
    }
  }

  if (purchase.status === "paid") {
    const profile = await prisma.profile.findUnique({
      where: { id: user.id },
      select: { premiumUntil: true },
    });
    return NextResponse.json({ status: "paid", premiumUntil: profile?.premiumUntil ?? null });
  }

  return NextResponse.json({ status: purchase.status });
}
