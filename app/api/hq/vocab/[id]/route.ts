import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { imagesFrom, sheetFrom } from "@/lib/vocab/library-sheet";
import { naturalCompare, tagsFrom } from "@/lib/vocab/deck-facets";
import { metaFrom } from "@/lib/vocab/library-server";
import { audit, auditEdit, can, requireHq } from "@/lib/hq/access";
import { namesOf } from "@/lib/hq/review";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

async function layBo(id: string) {
  return prisma.vocabDeck.findFirst({
    where: { id, libraryStatus: { not: null } },
    select: {
      id: true, title: true, description: true, part: true, sheet: true, libraryStatus: true,
      sheetDirty: true, publishAt: true, publishedAt: true, cardCount: true, updatedAt: true,
      ownerId: true, lastEditedBy: true, reviewStatus: true, reviewNote: true,
      reviewRequestedBy: true, reviewRequestedAt: true,
    },
  });
}

export async function GET(_req: NextRequest, { params }: Ctx) {
  const gate = await requireHq();
  if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });
  const { id } = await params;
  const d = await layBo(id);
  if (!d) return NextResponse.json({ error: "Không tìm thấy bộ" }, { status: 404 });

  const [clones, ten] = await Promise.all([
    prisma.vocabDeck.count({ where: { clonedFrom: id } }),
    namesOf([d.ownerId, d.lastEditedBy, d.reviewRequestedBy]),
  ]);
  const meta = metaFrom(d.sheet, { title: d.title, description: d.description ?? "", part: d.part });
  const a = gate.actor;
  return NextResponse.json({
    id: d.id,
    meta,
    sheet: sheetFrom(d.sheet),
    images: imagesFrom(d.sheet),
    tags: tagsFrom(d.sheet),
    allTags: await tatCaNhan(),
    status: d.libraryStatus,
    dirty: d.sheetDirty,
    publishAt: d.publishAt,
    publishedAt: d.publishedAt,
    cardCount: d.cardCount,
    clones,
    updatedAt: d.updatedAt,
    review: d.reviewStatus,
    reviewNote: d.reviewNote,
    reviewBy: d.reviewRequestedBy ? ten.get(d.reviewRequestedBy) ?? null : null,
    reviewAt: d.reviewRequestedAt,
    creator: ten.get(d.ownerId) ?? null,
    editor: d.lastEditedBy ? ten.get(d.lastEditedBy) ?? null : null,
    canReview: can(a, "review"),
    canDelete: can(a, "review") || d.ownerId === a.userId,
  });
}

const col = z.string().max(200_000);
const putInput = z.object({
  meta: z.object({
    title: z.string().max(120),
    description: z.string().max(500),
    part: z.number().int().min(1).max(7).nullable(),
  }),
  sheet: z.object({ word: col, pos: col, ipa: col, meaning: col, example: col }),
  /** Ảnh theo word_key; thiếu = giữ ảnh đang lưu */
  images: z.record(z.string().max(120), z.string().url().max(1000)).optional(),
  /** updatedAt bản đang mở; người khác đã lưu sau mốc này thì từ chối để khỏi ghi đè */
  base: z.string().datetime({ offset: true }).optional(),
});

/**
 * Lưu bản soạn (tự lưu khi gõ). Bộ chưa đăng: ghi luôn tên/Part vào bộ.
 * Bộ đã đăng: chỉ lưu bản soạn và bật cờ "có sửa chưa cập nhật" — học viên
 * thấy thay đổi khi người có quyền duyệt bấm "Cập nhật bản đăng".
 */
export async function PUT(req: NextRequest, { params }: Ctx) {
  const gate = await requireHq();
  if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });
  const parsed = putInput.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });

  const { id } = await params;
  const d = await layBo(id);
  if (!d) return NextResponse.json({ error: "Không tìm thấy bộ" }, { status: 404 });

  const { meta, sheet, base } = parsed.data;
  const images = parsed.data.images ?? imagesFrom(d.sheet);
  if (base && d.updatedAt.getTime() !== new Date(base).getTime() && d.lastEditedBy !== gate.userId) {
    const ten = await namesOf([d.lastEditedBy]);
    const ai = (d.lastEditedBy && ten.get(d.lastEditedBy)) || "Người khác";
    return NextResponse.json(
      { error: `${ai} vừa sửa bộ này. Tải lại trang để xem bản mới rồi sửa tiếp.`, conflict: true },
      { status: 409 }
    );
  }

  const live = d.libraryStatus === "published";
  const r = await prisma.vocabDeck.update({
    where: { id },
    data: {
      sheet: { ...sheet, meta, images, tags: tagsFrom(d.sheet) },
      lastEditedBy: gate.userId,
      ...(live
        ? { sheetDirty: true }
        : {
            title: meta.title.trim() || "Bộ mới chưa đặt tên",
            description: meta.description.trim() || null,
            part: meta.part,
          }),
    },
    select: { updatedAt: true, sheetDirty: true },
  });
  await auditEdit(gate.userId, id);
  return NextResponse.json({ ok: true, updatedAt: r.updatedAt, dirty: r.sheetDirty });
}

/** Xoá bộ chưa đăng hoặc đã gỡ. Sub-admin chỉ xoá bộ mình tạo (trừ khi có quyền duyệt). */
export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const gate = await requireHq();
  if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });
  const { id } = await params;
  const d = await layBo(id);
  if (!d) return NextResponse.json({ error: "Không tìm thấy bộ" }, { status: 404 });
  if (!can(gate.actor, "review") && d.ownerId !== gate.userId) {
    return NextResponse.json({ error: "Chỉ xoá được bộ do bạn tạo" }, { status: 403 });
  }
  if (d.libraryStatus === "published") {
    return NextResponse.json({ error: "Gỡ bộ khỏi thư viện trước rồi mới xoá" }, { status: 400 });
  }
  await prisma.vocabDeck.delete({ where: { id } });
  await audit(gate.userId, "deck.delete", { deckId: id, detail: { title: d.title } });
  return NextResponse.json({ ok: true });
}

/** Mọi nhãn đã dùng ở các bộ thư viện, để gợi ý khi gắn nhãn. */
async function tatCaNhan(): Promise<string[]> {
  const ds = await prisma.vocabDeck.findMany({ where: { libraryStatus: { not: null } }, select: { sheet: true } });
  const m = new Map<string, string>();
  for (const d of ds) for (const t of tagsFrom(d.sheet)) if (!m.has(t.toLowerCase())) m.set(t.toLowerCase(), t);
  return [...m.values()].sort(naturalCompare);
}
