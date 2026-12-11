import { NextResponse, type NextRequest } from "next/server";
import { requireHqAdmin } from "@/lib/vocab/library-server";
import { getOverview, RANGES, type RangeDays } from "@/lib/hq/metrics";

export const dynamic = "force-dynamic";

/** Số liệu Tổng quan web admin. ?range=7|30|90 (ngày, theo giờ VN). */
export async function GET(req: NextRequest) {
  const gate = await requireHqAdmin();
  if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });

  const r = Number(new URL(req.url).searchParams.get("range") ?? 30);
  const range = (RANGES as readonly number[]).includes(r) ? (r as RangeDays) : 30;
  try {
    return NextResponse.json(await getOverview(range));
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("[hq/metrics]", msg);
    return NextResponse.json({ error: `Lỗi máy chủ: ${msg}` }, { status: 500 });
  }
}
