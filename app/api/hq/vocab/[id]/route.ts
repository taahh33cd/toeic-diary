import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { sheetFrom } from "@/lib/vocab/library-sheet";
import { metaFrom, requireHqAdmin } from "@/lib/vocab/library-server";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

async function layBo(id: string) {
  return prisma.vocabDeck.findFirst({
    where: { id, libraryStatus: { not: null } },
    select: {
      id: true, title: true, description: true, part: true, sheet: true, libraryStatus: true,
      sheetDirty: true, publishAt: true, publishedAt: true, cardCount: true, updatedAt: true,
    },
  });
}

export async function GET(_req: NextRequest, { params }: Ctx) {
  const gate = await requireHqAdmin();
  if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });
  const { id } = await params;
  const d = await layBo(id);
  if (!d) return NextResponse.json({ error: "Không tìm thấy bộ" }, { status: 404 });

  const clones = await prisma.vocabDeck.count({ where: { clonedFrom: id } });
  const meta = metaFrom(d.sheet, { title: d.title, description: d.description ?? "", part: d.part });
  return NextResponse.json({
    id: d.id,
    meta,
    sheet: sheetFrom(d.sheet),
    status: d.libraryStatus,
    dirty: d.sheetDirty,
    publishAt: d.publishAt,
    publishedAt: d.publishedAt,
    cardCount: d.cardCount,
    clones,
    updatedAt: d.updatedAt,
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
});

/**
 * Lưu bản soạn (tự lưu khi gõ). Bộ chưa đăng: ghi luôn tên/Part vào bộ.
 * Bộ đã đăng: chỉ lưu bản soạn và bật cờ "có sửa chưa cập nhật" — học viên
 * thấy thay đổi khi admin bấm "Cập nhật bản đăng".
 */
export async function PUT(req: NextRequest, { params }: Ctx) {
  const gate = await requireHqAdmin();
  if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });
  const parsed = putInput.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });

  const { id } = await params;
  const d = await layBo(id);
  if (!d) return NextResponse.json({ error: "Không tìm thấy bộ" }, { status: 404 });

  const { meta, sheet } = parsed.data;
  const live = d.libraryStatus === "published";
  const r = await prisma.vocabDeck.update({
    where: { id },
    data: {
      sheet: { ...sheet, meta },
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
  return NextResponse.json({ ok: true, updatedAt: r.updatedAt, dirty: r.sheetDirty });
}

/** Xoá bộ chưa đăng hoặc đã gỡ. Bản học viên đã thêm vẫn giữ nguyên. */
export async function DELETE(_req: NextRequest, { params }: Ctx) {
  const gate = await requireHqAdmin();
  if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });
  const { id } = await params;
  const d = await layBo(id);
  if (!d) return NextResponse.json({ error: "Không tìm thấy bộ" }, { status: 404 });
  if (d.libraryStatus === "published") {
    return NextResponse.json({ error: "Gỡ bộ khỏi thư viện trước rồi mới xoá" }, { status: 400 });
  }
  await prisma.vocabDeck.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
