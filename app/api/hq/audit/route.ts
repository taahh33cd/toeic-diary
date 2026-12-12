import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireHq } from "@/lib/hq/access";
import { namesOf } from "@/lib/hq/review";

export const dynamic = "force-dynamic";

export interface HqAuditRow {
  id: string;
  at: string;
  actor: string;
  action: string;
  deckId: string | null;
  deckTitle: string | null;
  target: string | null;
  detail: Record<string, unknown> | null;
}

/** Nhật ký web admin, mới nhất trước. ?user= lọc theo người làm, ?before= trang sau. Chỉ admin tổng. */
export async function GET(req: NextRequest) {
  const gate = await requireHq("owner");
  if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });
  const sp = new URL(req.url).searchParams;
  const user = sp.get("user");
  const before = sp.get("before");
  const take = 50;

  const rows = await prisma.hqAudit.findMany({
    where: {
      ...(user ? { OR: [{ actorId: user }, { targetUser: user }] } : {}),
      ...(before && /^\d+$/.test(before) ? { id: { lt: BigInt(before) } } : {}),
    },
    orderBy: { id: "desc" },
    take: take + 1,
  });
  const page = rows.slice(0, take);
  const deckIds = [...new Set(page.map((r) => r.deckId).filter((x): x is string => !!x))];
  const [ten, decks] = await Promise.all([
    namesOf(page.flatMap((r) => [r.actorId, r.targetUser])),
    prisma.vocabDeck.findMany({ where: { id: { in: deckIds } }, select: { id: true, title: true } }),
  ]);
  const tenBo = new Map(decks.map((d) => [d.id, d.title]));

  const out: HqAuditRow[] = page.map((r) => {
    const detail = (r.detail as Record<string, unknown> | null) ?? null;
    return {
      id: r.id.toString(),
      at: r.at.toISOString(),
      actor: ten.get(r.actorId) ?? "Không rõ",
      action: r.action,
      deckId: r.deckId,
      deckTitle: (r.deckId && tenBo.get(r.deckId)) || (typeof detail?.title === "string" ? detail.title : null),
      target: r.targetUser ? ten.get(r.targetUser) ?? null : null,
      detail,
    };
  });
  return NextResponse.json({ rows: out, next: rows.length > take ? page[page.length - 1].id.toString() : null });
}
