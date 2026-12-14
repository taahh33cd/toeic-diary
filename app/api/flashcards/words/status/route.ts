import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { requireVocabUser } from "@/lib/vocab/guard";
import { moTaLoi } from "@/lib/vocab/deck";
import { wordStatus } from "@/lib/vocab/save-server";

export const dynamic = "force-dynamic";

const body = z.object({
  words: z.array(z.string().trim().min(1).max(120)).max(200),
  url: z.string().trim().max(300).regex(/^\/(?!\/)/).optional(),
});

/** Từ nào của bài này đã có trong sổ, từ nào đã lưu từ chính trang này. */
export async function POST(req: NextRequest) {
  const gate = await requireVocabUser();
  if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });

  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: moTaLoi(parsed.error) }, { status: 400 });

  try {
    return NextResponse.json(await wordStatus(gate.userId, parsed.data.words, parsed.data.url ?? null));
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("[flashcards/words/status]", msg);
    return NextResponse.json({ error: "Lỗi máy chủ" }, { status: 500 });
  }
}
