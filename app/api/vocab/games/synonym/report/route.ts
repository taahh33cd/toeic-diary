import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireVocabUser } from "@/lib/vocab/guard";

export const dynamic = "force-dynamic";

const input = z.object({ wordKey: z.string().trim().min(1).max(120), note: z.string().trim().max(300).optional() });

/**
 * Học viên báo câu "Săn từ đồng nghĩa" sai → TẮT NGAY cho mọi người.
 * Câu cũ giữ lại trong {reported} để thầy xem; từ này không được soạn lại tự
 * động (khác null), tránh AI lặp lại đúng lỗi cũ.
 */
export async function POST(req: NextRequest) {
  const gate = await requireVocabUser();
  if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });
  const parsed = input.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });

  try {
    const row = await prisma.vocabLexicon.findUnique({ where: { wordKey: parsed.data.wordKey }, select: { synonym: true } });
    if (!row?.synonym) return NextResponse.json({ error: "Không tìm thấy câu hỏi" }, { status: 404 });
    await prisma.vocabLexicon.update({
      where: { wordKey: parsed.data.wordKey },
      data: { synonym: { reported: true, item: row.synonym, note: parsed.data.note ?? null, at: new Date().toISOString() } as object },
    });
    return NextResponse.json({ ok: true });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("[vocab/games/synonym/report]", msg);
    return NextResponse.json({ error: `Lỗi máy chủ: ${msg}` }, { status: 500 });
  }
}
