import { NextResponse, after, type NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { audit, requireHq } from "@/lib/hq/access";
import { notifyUser } from "@/lib/hq/review";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

const input = z.object({ note: z.string().trim().min(1, "Ghi lý do trả lại").max(1000) });

/** Người duyệt trả bộ lại kèm ghi chú. Bản soạn giữ nguyên để người gửi sửa tiếp. */
export async function POST(req: NextRequest, { params }: Ctx) {
  const gate = await requireHq("review");
  if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });
  const parsed = input.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" }, { status: 400 });
  }
  const { id } = await params;
  const d = await prisma.vocabDeck.findFirst({
    where: { id, libraryStatus: { not: null }, reviewStatus: "pending" },
    select: { title: true, reviewRequestedBy: true },
  });
  if (!d) return NextResponse.json({ error: "Bộ không ở trạng thái chờ duyệt" }, { status: 404 });

  const r = await prisma.vocabDeck.update({
    where: { id },
    data: { reviewStatus: "returned", reviewNote: parsed.data.note },
    select: { updatedAt: true },
  });
  await audit(gate.userId, "deck.return", {
    deckId: id,
    detail: { title: d.title, note: parsed.data.note, requestedBy: d.reviewRequestedBy },
  });
  const requester = d.reviewRequestedBy;
  if (requester && requester !== gate.userId) {
    after(() =>
      notifyUser(requester, {
        title: "Bộ bị trả lại ↩️",
        body: `${d.title}: ${parsed.data.note.slice(0, 120)}`,
        url: `/hq/vocab/${id}`,
      })
    );
  }
  return NextResponse.json({ ok: true, updatedAt: r.updatedAt });
}
