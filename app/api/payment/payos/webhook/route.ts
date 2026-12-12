import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { getPayOS, payosConfigured } from "@/lib/payment/payos";
import { grantPurchase } from "@/lib/payment/grant";

export const dynamic = "force-dynamic";

/**
 * POST /api/payment/payos/webhook
 * payOS calls this when a transfer lands. The signature is verified with the
 * checksum key before anything is trusted. Unknown order codes (including
 * payOS's own test call when the URL is registered) get a plain 200.
 */
export async function POST(req: NextRequest) {
  if (!payosConfigured()) return NextResponse.json({ error: "payOS not configured" }, { status: 503 });

  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "Bad request" }, { status: 400 });

  let data;
  try {
    data = await getPayOS().webhooks.verify(body);
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  const purchase = await prisma.coursePurchase.findUnique({
    where: { orderCode: BigInt(data.orderCode) },
    select: { id: true, amount: true },
  });
  if (!purchase) return NextResponse.json({ ok: true });

  if (data.code !== "00") return NextResponse.json({ ok: true });

  if (data.amount < purchase.amount) {
    // Underpaid: leave it for an admin to sort out in /admin/purchases.
    console.error(`[payos/webhook] underpaid order ${data.orderCode}: ${data.amount} < ${purchase.amount}`);
    return NextResponse.json({ ok: true });
  }

  await grantPurchase(purchase.id, "payos");
  return NextResponse.json({ ok: true });
}
