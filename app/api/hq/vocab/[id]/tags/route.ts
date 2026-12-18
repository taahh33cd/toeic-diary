import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireHq } from "@/lib/hq/access";
import { cleanTags } from "@/lib/vocab/deck-facets";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

const input = z.object({ tags: z.array(z.string().max(60)).max(30) });

/**
 * Đổi nhãn của một bộ. Nhãn chỉ để phân loại trong web admin, học viên không
 * thấy — nên không đánh dấu "có sửa chưa cập nhật" cho bộ đã đăng.
 */
export async function PUT(req: NextRequest, { params }: Ctx) {
  const gate = await requireHq();
  if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });
  const parsed = input.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });
  const { id } = await params;
  const d = await prisma.vocabDeck.findFirst({ where: { id, libraryStatus: { not: null } }, select: { sheet: true } });
  if (!d) return NextResponse.json({ error: "Không tìm thấy bộ" }, { status: 404 });
  const tags = cleanTags(parsed.data.tags);
  const o = (d.sheet && typeof d.sheet === "object" ? d.sheet : {}) as Record<string, unknown>;
  const r = await prisma.vocabDeck.update({
    where: { id },
    data: { sheet: { ...o, tags } as object },
    select: { updatedAt: true },
  });
  return NextResponse.json({ ok: true, tags, updatedAt: r.updatedAt });
}
