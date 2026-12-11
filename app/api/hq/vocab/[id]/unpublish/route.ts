import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { makeSlug } from "@/lib/vocab/deck";
import { requireHqAdmin } from "@/lib/vocab/library-server";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

/** Gỡ bộ khỏi thư viện (huỷ cả lịch hẹn). Bản học viên đã thêm vẫn giữ. */
export async function POST(_req: NextRequest, { params }: Ctx) {
  const gate = await requireHqAdmin();
  if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });
  const { id } = await params;
  const d = await prisma.vocabDeck.findFirst({
    where: { id, libraryStatus: "published" },
    select: { id: true },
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
  return NextResponse.json({ ok: true });
}
