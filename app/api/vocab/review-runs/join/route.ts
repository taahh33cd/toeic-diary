import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requirePackStudent } from "@/lib/vocab/hw-pack-auth";
import { btvnCuaRun, themBtvn } from "@/lib/vocab/review-run-server";
import { packPath } from "@/lib/vocab/hw-pack";

export const dynamic = "force-dynamic";

/**
 * GET ?code=48271 — học viên vào phòng bằng mã/QR. Trả đường dẫn tới bài ôn.
 * HV không có trong danh sách được giao (vd mới vào lớp) thì được thêm luôn
 * BTVN đó, để quét mã là làm được ngay.
 */
export async function GET(req: NextRequest) {
  const gate = await requirePackStudent();
  if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });
  const code = (req.nextUrl.searchParams.get("code") ?? "").replace(/\D/g, "");
  if (code.length !== 5) return NextResponse.json({ error: "Mã phòng gồm 5 chữ số" }, { status: 400 });

  try {
    const run = await prisma.vocabReviewRun.findFirst({
      where: { code, status: { not: "ended" } },
      orderBy: { createdAt: "desc" },
    });
    if (!run) return NextResponse.json({ error: "Không thấy phòng nào với mã này (hoặc đã kết thúc)" }, { status: 404 });

    if (!run.codes.includes(gate.code)) {
      const deck = await prisma.vocabDeck.findUnique({ where: { id: run.deckId }, select: { title: true, cardCount: true } });
      if (!deck) return NextResponse.json({ error: "Bộ thẻ không còn" }, { status: 404 });
      await themBtvn(`students/${gate.code}/homework`, btvnCuaRun(run, deck.title, deck.cardCount));
      await prisma.vocabReviewRun.update({ where: { id: run.id }, data: { codes: { push: gate.code } } });
    }
    return NextResponse.json({ path: `${packPath(run.deckId, run.hwId)}&live=1` });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("[review-runs join]", msg);
    return NextResponse.json({ error: `Lỗi máy chủ: ${msg}` }, { status: 500 });
  }
}
