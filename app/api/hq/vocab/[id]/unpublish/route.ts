import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { makeSlug } from "@/lib/vocab/deck";
import { audit, requireHq } from "@/lib/hq/access";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

/** Gỡ bộ khỏi thư viện (huỷ cả lịch hẹn). Bản học viên đã thêm vẫn giữ. Cần quyền duyệt. */
export async function POST(_req: NextRequest, { params }: Ctx) {
  const gate = await requireHq("review");
  if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });
  const { id } = await params;
  const d = await prisma.vocabDeck.findFirst({
    where: { id, libraryStatus: "published" },
    select: { id: true, title: true },
  });
  if (!d) return NextResponse.json({ error: "Bộ chưa đăng" }, { status: 404 });

  await prisma.vocabDeck.update({
    where: { id },
    data: {
      visibility: "private",
      slug: makeSlug(),
      libraryStatus: "archived",
      publishAt: null,
      notifyPending: false,
    },
  });
  await audit(gate.userId, "deck.unpublish", { deckId: id, detail: { title: d.title } });
  return NextResponse.json({ ok: true });
}
