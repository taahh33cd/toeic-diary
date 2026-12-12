import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { makeId, makeSlug } from "@/lib/vocab/deck";
import { analyzeSheet, sheetFrom, EMPTY_SHEET } from "@/lib/vocab/library-sheet";
import { audit, requireHq } from "@/lib/hq/access";
import { namesOf } from "@/lib/hq/review";

export const dynamic = "force-dynamic";

export type HqDeckStatus = "draft" | "scheduled" | "published" | "archived";
export type HqReview = "pending" | "returned" | null;

export interface HqDeckRow {
  id: string;
  title: string;
  part: number | null;
  words: number;
  clones: number;
  status: HqDeckStatus;
  dirty: boolean;
  publishAt: string | null;
  updatedAt: string;
  review: HqReview;
  reviewBy: string | null;
  creator: string | null;
  editor: string | null;
}

/** Danh sách bộ thư viện cho web admin, mọi trạng thái. Ai vào web admin cũng xem được. */
export async function GET() {
  const gate = await requireHq();
  if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });

  const decks = await prisma.vocabDeck.findMany({
    where: { libraryStatus: { not: null } },
    orderBy: { updatedAt: "desc" },
    select: {
      id: true, title: true, part: true, cardCount: true, libraryStatus: true,
      publishAt: true, sheetDirty: true, updatedAt: true, sheet: true,
      reviewStatus: true, reviewRequestedBy: true, ownerId: true, lastEditedBy: true,
    },
  });
  const [dem, ten] = await Promise.all([
    prisma.vocabDeck.groupBy({
      by: ["clonedFrom"],
      where: { clonedFrom: { in: decks.map((d) => d.id) } },
      _count: { _all: true },
    }),
    namesOf(decks.flatMap((d) => [d.ownerId, d.lastEditedBy, d.reviewRequestedBy])),
  ]);
  const soBan = new Map(dem.map((d) => [d.clonedFrom!, d._count._all]));
  const now = Date.now();

  const rows: HqDeckRow[] = decks.map((d) => {
    let status: HqDeckStatus = (d.libraryStatus as HqDeckStatus) ?? "draft";
    if (status === "published" && d.publishAt && d.publishAt.getTime() > now) status = "scheduled";
    return {
      id: d.id,
      title: d.title,
      part: d.part,
      words: d.libraryStatus === "draft" ? analyzeSheet(sheetFrom(d.sheet)).wordCount : d.cardCount,
      clones: soBan.get(d.id) ?? 0,
      status,
      dirty: d.sheetDirty,
      publishAt: d.publishAt?.toISOString() ?? null,
      updatedAt: d.updatedAt.toISOString(),
      review: (d.reviewStatus as HqReview) ?? null,
      reviewBy: d.reviewRequestedBy ? ten.get(d.reviewRequestedBy) ?? null : null,
      creator: ten.get(d.ownerId) ?? null,
      editor: d.lastEditedBy ? ten.get(d.lastEditedBy) ?? null : null,
    };
  });
  return NextResponse.json({ decks: rows });
}

/** Tạo bộ nháp trống, trả id để mở trang soạn. */
export async function POST() {
  const gate = await requireHq();
  if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });

  const deck = await prisma.vocabDeck.create({
    data: {
      id: makeId("vd"),
      ownerId: gate.userId,
      lastEditedBy: gate.userId,
      title: "Bộ mới chưa đặt tên",
      slug: makeSlug(),
      visibility: "private",
      source: "manual",
      libraryStatus: "draft",
      sheet: { ...EMPTY_SHEET, meta: { title: "", description: "", part: null } },
    },
    select: { id: true },
  });
  await audit(gate.userId, "deck.create", { deckId: deck.id });
  return NextResponse.json({ id: deck.id }, { status: 201 });
}
