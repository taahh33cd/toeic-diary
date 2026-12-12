import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { requireVocabUser } from "@/lib/vocab/guard";
import { checkLimit } from "@/lib/vocab/ratelimit";
import { finishGame } from "@/lib/vocab/games";

export const dynamic = "force-dynamic";

const input = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("session"),
    results: z.array(z.boolean()).min(1).max(60),
    extra: z.number().int().min(0).max(300).optional(),
    allMastered: z.boolean().optional(),
    mastered: z.number().int().min(0).max(60).optional(),
    preset: z.enum(["normal", "quick"]).optional(),
  }),
  // Dưới 4 giây cho 6 cặp là không phải người chơi thật
  z.object({ kind: z.literal("match"), timeMs: z.number().int().min(4000).max(600_000), pairs: z.number().int().min(0).max(6), misses: z.number().int().min(0).max(100) }),
  z.object({ kind: z.literal("synonym"), correct: z.number().int().min(0).max(10), total: z.number().int().min(1).max(10), leftSec: z.number().min(0).max(60) }),
  // 60 giây: hơn 40 câu đúng là không phải người đọc thật
  z.object({ kind: z.literal("wordform"), correct: z.number().int().min(0).max(40), total: z.number().int().min(1).max(60) }),
  z.object({ kind: z.literal("rain"), cleared: z.number().int().min(0).max(80), level: z.number().int().min(1).max(20) }),
  z.object({ kind: z.literal("daily"), guesses: z.array(z.string().trim().regex(/^[a-zA-Z]{3,10}$/)).min(1).max(6) }),
]);

/**
 * Kết thúc một lượt game ôn từ: server tự tính XP (có trần mỗi ngày), ghi
 * xp_events, trả về XP nhận được, kỷ lục, mục tiêu ngày, chuỗi ngày và hạng tuần.
 */
export async function POST(req: NextRequest) {
  const gate = await requireVocabUser();
  if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });

  const parsed = input.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Kết quả không hợp lệ" }, { status: 400 });
  const d = parsed.data;
  if ((d.kind === "synonym" || d.kind === "wordform") && d.correct > d.total) {
    return NextResponse.json({ error: "Kết quả không hợp lệ" }, { status: 400 });
  }

  const lim = await checkLimit("game-finish", gate.userId);
  if (!lim.ok) return NextResponse.json({ error: lim.message }, { status: 429 });

  try {
    return NextResponse.json(await finishGame(gate.userId, parsed.data));
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("[vocab/games/finish]", msg);
    return NextResponse.json({ error: `Lỗi máy chủ: ${msg}` }, { status: 500 });
  }
}
