import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/db/prisma";
import {
  KHOA0_COURSE_ID,
  PRODUCT_NAME,
  BANK_ACCOUNT,
  BANK_CODE,
  BANK_LABEL,
  BANK_OWNER,
  buildVietQrUrl,
  generateOrderCode,
  generatePurchaseCode,
  getPlan,
} from "@/lib/payment/khoa0";
import { getPayOS, payosConfigured } from "@/lib/payment/payos";

export const dynamic = "force-dynamic";

// VietQR BIN → bank name, for the few banks payOS links personal accounts to.
const BIN_LABEL: Record<string, string> = {
  "970452": "KienlongBank",
  "970426": "MSB",
  "970422": "MB Bank",
  "970416": "ACB",
  "970448": "OCB",
  "970418": "BIDV",
};

type OrderRow = {
  status: string;
  code: string;
  amount: number;
  planMonths: number | null;
  orderCode: bigint | null;
  checkoutUrl: string | null;
  qrBankBin: string | null;
  qrAccountNumber: string | null;
  qrAccountName: string | null;
};

/** Shape the checkout screen renders: QR + bank rows (+ payOS page link). */
function toResponse(p: OrderRow) {
  const payos = p.orderCode !== null && !!p.qrBankBin && !!p.qrAccountNumber;
  const bank = payos
    ? {
        label: BIN_LABEL[p.qrBankBin!] ?? "Ngân hàng nhận",
        account: p.qrAccountNumber!,
        owner: p.qrAccountName ?? "",
      }
    : { label: BANK_LABEL, account: BANK_ACCOUNT, owner: BANK_OWNER };
  return {
    status: p.status, // "pending" | "submitted"
    mode: payos ? "payos" : "manual",
    code: p.code,
    amount: p.amount,
    planMonths: p.planMonths,
    checkoutUrl: p.checkoutUrl,
    qrUrl: buildVietQrUrl({
      bank: payos ? p.qrBankBin! : BANK_CODE,
      account: bank.account,
      owner: bank.owner,
      amount: p.amount,
      note: p.code,
    }),
    bank,
  };
}

/**
 * POST /api/payment/khoa-0   body: { months: 1 | 6 | 12 }
 * Creates (or re-uses) the open Gói Tự luyện order for the logged-in user.
 * With payOS configured the order gets a payOS payment link and is confirmed
 * automatically; otherwise it falls back to manual admin approval.
 */
export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await req.json().catch(() => ({}))) as { months?: unknown };
  const plan = getPlan(body.months);
  if (!plan) return NextResponse.json({ error: "Gói không hợp lệ" }, { status: 400 });

  const profile = await prisma.profile.findUnique({
    where: { id: user.id },
    select: { enrolledCourses: true },
  });
  if (!profile) return NextResponse.json({ error: "Profile not found" }, { status: 404 });

  // Legacy 49k lifetime owners never need to buy.
  if (profile.enrolledCourses.includes(KHOA0_COURSE_ID)) {
    return NextResponse.json({ status: "already_owned" });
  }

  const usePayos = payosConfigured();

  const open = await prisma.coursePurchase.findMany({
    where: { userId: user.id, courseId: KHOA0_COURSE_ID, status: { in: ["pending", "submitted"] } },
    orderBy: { createdAt: "desc" },
  });

  // A manual order the buyer already reported as transferred: keep showing it
  // until an admin decides, whatever plan they click now.
  const submitted = open.find((p) => p.status === "submitted");
  if (submitted) return NextResponse.json(toResponse(submitted));

  // Re-use an open order for the same plan and payment mode.
  const reusable = open.find(
    (p) => p.planMonths === plan.months && (p.orderCode !== null) === usePayos,
  );
  if (reusable) return NextResponse.json(toResponse(reusable));

  // Switching plan: retire the other open orders. If the buyer still pays an
  // old payOS link, the webhook grants it anyway (see grantPurchase).
  if (open.length > 0) {
    await prisma.coursePurchase.updateMany({
      where: { id: { in: open.map((p) => p.id) }, status: "pending" },
      data: { status: "cancelled" },
    });
  }

  const code = generatePurchaseCode();

  if (!usePayos) {
    const purchase = await prisma.coursePurchase.create({
      data: {
        userId: user.id,
        email: user.email ?? null,
        courseId: KHOA0_COURSE_ID,
        code,
        amount: plan.price,
        planMonths: plan.months,
      },
    });
    return NextResponse.json(toResponse(purchase));
  }

  const orderCode = generateOrderCode();
  const back = `${req.nextUrl.origin}/course/khoa-0?plan=${plan.months}`;
  try {
    const link = await getPayOS().paymentRequests.create({
      orderCode,
      amount: plan.price,
      description: code,
      returnUrl: back,
      cancelUrl: back,
      items: [{ name: `${PRODUCT_NAME} ${plan.label}`, quantity: 1, price: plan.price }],
      ...(user.email ? { buyerEmail: user.email } : {}),
    });
    const purchase = await prisma.coursePurchase.create({
      data: {
        userId: user.id,
        email: user.email ?? null,
        courseId: KHOA0_COURSE_ID,
        code,
        amount: plan.price,
        planMonths: plan.months,
        provider: "payos",
        orderCode: BigInt(orderCode),
        checkoutUrl: link.checkoutUrl,
        qrBankBin: link.bin,
        qrAccountNumber: link.accountNumber,
        qrAccountName: link.accountName,
      },
    });
    return NextResponse.json(toResponse(purchase));
  } catch (e) {
    console.error("[khoa-0] payOS create failed:", e instanceof Error ? e.message : e);
    return NextResponse.json({ error: "Không tạo được đơn thanh toán" }, { status: 502 });
  }
}
