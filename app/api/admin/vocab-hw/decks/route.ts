import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireGrader } from "@/lib/submissions/guard";
import { visibleLibraryWhere } from "@/lib/vocab/library-server";
import type { PackDeckRow } from "@/lib/vocab/hw-pack";

export const dynamic = "force-dynamic";

/** Bộ giáo viên giao được thành gói Học + Luyện nhớ: Thư viện (web admin đã đăng) + bộ của mình. */
export async function GET() {
  const gate = await requireGrader();
  if (gate.error) return NextResponse.json({ error: gate.error }, { status: gate.status });

  const select = {
    id: true,
    title: true,
    slug: true,
    part: true,
    cardCount: true,
    _count: {
      select: {
        cards: true,
      },
    },
  } as const;

  try {
    const [library, mine] = await Promise.all([
      prisma.vocabDeck.findMany({
        where: { ...visibleLibraryWhere(), cardCount: { gt: 0 } },
        select,
        orderBy: [{ part: "asc" }, { title: "asc" }],
      }),
      prisma.vocabDeck.findMany({
        // Bộ gộp tạm khi giao ôn nhiều bộ một lúc (review-runs) không hiện ở đây
        where: { ownerId: gate.user!.id, cardCount: { gt: 0 }, source: { not: "review-mix" } },
        select,
        orderBy: { updatedAt: "desc" },
      }),
    ]);
    const ids = [...library, ...mine].map((d) => d.id);
    const [img, ex] = await Promise.all([
      prisma.vocabCard.groupBy({ by: ["deckId"], where: { deckId: { in: ids }, imageUrl: { not: null } }, _count: true }),
      prisma.vocabCard.groupBy({ by: ["deckId"], where: { deckId: { in: ids }, example: { not: null } }, _count: true }),
    ]);
    const imgMap = new Map(img.map((r) => [r.deckId, r._count]));
    const exMap = new Map(ex.map((r) => [r.deckId, r._count]));
    const row = (d: (typeof library)[number]): PackDeckRow => ({
      id: d.id,
      title: d.title,
      slug: d.slug,
      part: d.part,
      cardCount: d._count.cards,
      withImage: imgMap.get(d.id) ?? 0,
      withExample: exMap.get(d.id) ?? 0,
    });
    return NextResponse.json({ library: library.map(row), mine: mine.map(row) });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("[admin/vocab-hw/decks]", msg);
    return NextResponse.json({ error: `Lỗi máy chủ: ${msg}` }, { status: 500 });
  }
}
