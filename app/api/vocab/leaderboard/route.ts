import { NextResponse, type NextRequest } from "next/server";
import { requireVocabUser } from "@/lib/vocab/guard";
import { leaderboard } from "@/lib/vocab/games";

export const dynamic = "force-dynamic";

/** Bảng xếp hạng XP từ vựng toàn trung tâm. ?period=week|month */
export async function GET(req: NextRequest) {
  const gate = await requireVocabUser();
  if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });
  const period = new URL(req.url).searchParams.get("period") === "month" ? "month" : "week";
  try {
    return NextResponse.json(await leaderboard(period, gate.userId, 30));
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("[vocab/leaderboard]", msg);
    return NextResponse.json({ error: `Lỗi máy chủ: ${msg}` }, { status: 500 });
  }
}
