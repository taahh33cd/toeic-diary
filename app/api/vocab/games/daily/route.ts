import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { requireVocabUser } from "@/lib/vocab/guard";
import { checkDaily, dailyStats } from "@/lib/vocab/games";

export const dynamic = "force-dynamic";

/** Từ của ngày: độ dài từ + cả trung tâm đã đoán đúng bao nhiêu + mình chơi chưa. */
export async function GET() {
  const gate = await requireVocabUser();
  if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });
  try {
    return NextResponse.json(await dailyStats(gate.userId));
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("[vocab/games/daily GET]", msg);
    return NextResponse.json({ error: `Lỗi máy chủ: ${msg}` }, { status: 500 });
  }
}

const input = z.object({ guesses: z.array(z.string().trim().regex(/^[a-zA-Z]{3,10}$/)).min(1).max(6) });

/** Chấm các lượt đoán (đáp án chỉ ở server). Lộ đáp án khi đúng hoặc hết lượt. */
export async function POST(req: NextRequest) {
  const gate = await requireVocabUser();
  if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });
  const parsed = input.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Lượt đoán không hợp lệ" }, { status: 400 });
  return NextResponse.json(checkDaily(parsed.data.guesses));
}
