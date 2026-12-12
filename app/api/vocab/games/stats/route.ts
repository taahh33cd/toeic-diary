import { NextResponse } from "next/server";
import { requireVocabUser } from "@/lib/vocab/guard";
import { gameStats } from "@/lib/vocab/games";

export const dynamic = "force-dynamic";

/** Số liệu cho trang Ôn tập: XP hôm nay / mục tiêu, chuỗi ngày, kỷ lục, top 3 tuần. */
export async function GET() {
  const gate = await requireVocabUser();
  if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });
  try {
    return NextResponse.json(await gameStats(gate.userId));
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("[vocab/games/stats]", msg);
    return NextResponse.json({ error: `Lỗi máy chủ: ${msg}` }, { status: 500 });
  }
}
