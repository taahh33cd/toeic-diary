import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { getCurrentUser } from "@/lib/supabase/server";
import { isKhoa0Plus, visibleLibraryWhere } from "@/lib/vocab/library-server";

export const dynamic = "force-dynamic";

/**
 * Thư viện bộ từ vựng do web admin soạn và đăng.
 *
 * Ai đăng nhập cũng xem được danh sách; chỉ Khoá 0 trở lên thêm được vào sổ
 * (locked = true với tài khoản miễn phí để giao diện hiện khoá + mời nâng cấp).
 *
 * Kèm: đã thêm chưa (bản sao clonedFrom trỏ về bộ này) và số từ trong bộ mình
 * ĐÃ học rồi — tiến độ gắn theo từ nên thêm bộ không phải học lại từ đầu.
 */
export async function GET(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Chưa đăng nhập" }, { status: 401 });

  const part = new URL(req.url).searchParams.get("part");
  const soPart = part ? Number(part) : null;

  try {
    const locked = !(await isKhoa0Plus(user.id));
    const decks = await prisma.vocabDeck.findMany({
      where: {
        ...visibleLibraryWhere(),
        ...(soPart && soPart >= 1 && soPart <= 7 ? { part: soPart } : {}),
      },
      orderBy: [{ publishedAt: "desc" }, { updatedAt: "desc" }],
      take: 200,
      select: {
        id: true,
        title: true,
        description: true,
        slug: true,
        part: true,
        cardCount: true,
        publishedAt: true,
        updatedAt: true,
        cards: locked ? false : { select: { wordKey: true } },
      },
    });
    if (decks.length === 0) return NextResponse.json({ decks: [], locked });

    let tapDaHoc = new Set<string>();
    let banSao = new Map<string, string>();
    if (!locked) {
      const moiKhoa = [...new Set(decks.flatMap((d) => d.cards.map((c) => c.wordKey)))];
      const [daHoc, daLay] = await Promise.all([
        prisma.vocabProgress.findMany({
          where: { userId: user.id, wordKey: { in: moiKhoa }, repCount: { gt: 0 } },
          select: { wordKey: true },
        }),
        prisma.vocabDeck.findMany({
          where: { ownerId: user.id, clonedFrom: { in: decks.map((d) => d.id) } },
          select: { id: true, clonedFrom: true },
        }),
      ]);
      tapDaHoc = new Set(daHoc.map((p) => p.wordKey));
      banSao = new Map(daLay.map((d) => [d.clonedFrom!, d.id]));
    }

    return NextResponse.json({
      locked,
      decks: decks.map((d) => ({
        id: d.id,
        title: d.title,
        description: d.description,
        slug: locked ? null : d.slug,
        part: d.part,
        cardCount: d.cardCount,
        capNhat: d.updatedAt,
        dangLuc: d.publishedAt,
        daHocTrongBo: locked ? 0 : (d.cards ?? []).filter((c) => tapDaHoc.has(c.wordKey)).length,
        banSaoCuaToi: banSao.get(d.id) ?? null,
      })),
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("[flashcards/library]", msg);
    return NextResponse.json({ error: `Lỗi máy chủ: ${msg}` }, { status: 500 });
  }
}
