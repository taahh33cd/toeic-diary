import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { requireVocabUser } from "@/lib/vocab/guard";
import { moTaLoi } from "@/lib/vocab/deck";
import { SAVE_SOURCES } from "@/lib/vocab/save-source";
import { saveWords, unsaveCard } from "@/lib/vocab/save-server";

export const dynamic = "force-dynamic";

/** Chỉ nhận đường dẫn nội bộ — không lưu link ra ngoài */
const noiBo = z.string().trim().max(300).regex(/^\/(?!\/)/, "url phải là đường dẫn nội bộ");
/** Ảnh: link https (Unsplash, Cloudinary…) */
const anh = z.string().trim().max(600).regex(/^https:\/\//, "imageUrl phải là https");

const item = z.object({
  word: z.string().trim().min(1).max(120),
  vi: z.string().trim().max(300).optional(),
  ipa: z.string().trim().max(120).optional(),
  pos: z.string().trim().max(30).optional(),
  example: z.string().trim().max(1000).optional(),
  imageUrl: anh.optional(),
  audioUrl: z.string().trim().url().max(600).optional(),
  context: z.string().trim().max(400).optional(),
  label: z.string().trim().max(120).optional(),
  url: noiBo.optional(),
});

const body = z.object({
  source: z.enum(SAVE_SOURCES),
  items: z.array(item).min(1).max(80),
});

/**
 * Lưu từ từ trang bài tập (một từ hoặc "Lưu cả") vào bộ của nguồn:
 * Dictation → "Từ Dictation", Ngữ pháp → "Từ Ngữ pháp"…
 */
export async function POST(req: NextRequest) {
  const gate = await requireVocabUser();
  if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });

  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: moTaLoi(parsed.error) }, { status: 400 });

  try {
    const r = await saveWords(gate.userId, parsed.data.source, parsed.data.items);
    return NextResponse.json({ ok: true, ...r });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("[flashcards/words/save POST]", msg);
    return NextResponse.json({ error: "Không lưu được, thử lại" }, { status: 500 });
  }
}

/** Bỏ lưu: gỡ đúng thẻ vừa thêm (?cardId=…), giữ tiến độ ôn và thẻ ở bộ khác. */
export async function DELETE(req: NextRequest) {
  const gate = await requireVocabUser();
  if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });

  const cardId = new URL(req.url).searchParams.get("cardId");
  if (!cardId || cardId.length > 60) return NextResponse.json({ error: "Thiếu cardId" }, { status: 400 });

  try {
    const ok = await unsaveCard(gate.userId, cardId);
    if (!ok) return NextResponse.json({ error: "Không tìm thấy thẻ" }, { status: 404 });
    return NextResponse.json({ ok: true });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("[flashcards/words/save DELETE]", msg);
    return NextResponse.json({ error: "Không bỏ lưu được" }, { status: 500 });
  }
}
