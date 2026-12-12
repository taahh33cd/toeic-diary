import { NextResponse, type NextRequest } from "next/server";
import { can, requireHq } from "@/lib/hq/access";
import { DASHBOARD_PERMS } from "@/lib/hq/perms";
import { getOverview, RANGES, type OverviewView, type RangeDays } from "@/lib/hq/metrics";

export const dynamic = "force-dynamic";

/**
 * Số liệu Tổng quan web admin. ?range=7|30|90 (ngày, theo giờ VN).
 * Phần nào người xem không có quyền thì trả null (cắt ở máy chủ, không chỉ ẩn ở giao diện).
 */
export async function GET(req: NextRequest) {
  const gate = await requireHq(DASHBOARD_PERMS);
  if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });
  const a = gate.actor;

  const r = Number(new URL(req.url).searchParams.get("range") ?? 30);
  const range = (RANGES as readonly number[]).includes(r) ? (r as RangeDays) : 30;
  try {
    const o = await getOverview(range);
    const ov = can(a, "overview");
    const rev = can(a, "revenue");
    const view: OverviewView = {
      range: o.range, from: o.from, to: o.to, prevFrom: o.prevFrom, prevTo: o.prevTo,
      active: ov ? o.active : null,
      signups: ov ? o.signups : null,
      daily: ov ? o.daily : null,
      features: ov ? o.features : null,
      library: ov ? o.library : null,
      revenue: rev ? o.revenue : null,
      pendingOrders: rev ? o.pendingOrders : null,
      subs: rev ? o.subs : null,
      funnel: rev ? o.funnel : null,
      atRisk: can(a, "students") ? o.atRisk : null,
      isOwner: a.isOwner,
    };
    return NextResponse.json(view);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("[hq/metrics]", msg);
    return NextResponse.json({ error: `Lỗi máy chủ: ${msg}` }, { status: 500 });
  }
}
