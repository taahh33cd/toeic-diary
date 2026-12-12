import { NextResponse, after, type NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { applySheet, notifyNewDeck, requireHqAdmin } from "@/lib/vocab/library-server";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

type Ctx = { params: Promise<{ id: string }> };

const input = z.object({
  mode: z.enum(["now", "later"]).default("now"),
  publishAt: z.string().datetime({ offset: true }).optional(),
  push: z.boolean().default(false),
});

/**
 * Đăng bộ lên thư viện (ngay hoặc hẹn giờ), hoặc — với bộ đã đăng — cập nhật
 * bản đăng từ bản soạn. Server kiểm lại bảng 5 cột; lỗi thì không đăng.
 * Mọi bản học viên đã thêm được chép lại theo bản mới.
 */
export async function POST(req: NextRequest, { params }: Ctx) {
  const gate = await requireHqAdmin();
  if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });
  const parsed = input.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });

  const { id } = await params;
  const d = await prisma.vocabDeck.findFirst({
    where: { id, libraryStatus: { not: null } },
    select: { libraryStatus: true },
  });
  if (!d) return NextResponse.json({ error: "Không tìm thấy bộ" }, { status: 404 });

  const { mode, push } = parsed.data;
  let publishAt: Date | null = null;
  if (d.libraryStatus !== "published" && mode === "later") {
    if (!parsed.data.publishAt) return NextResponse.json({ error: "Chọn giờ đăng" }, { status: 400 });
    publishAt = new Date(parsed.data.publishAt);
    if (publishAt.getTime() <= Date.now()) {
      return NextResponse.json({ error: "Giờ hẹn phải ở tương lai" }, { status: 400 });
    }
  }

  try {
    const r = await applySheet(id);
    if (!r.ok) {
      return NextResponse.json(
        { error: "Bảng còn lỗi, chưa đăng được", errors: r.report.errors.slice(0, 20) },
        { status: 422 }
      );
    }

    // Bộ đã đăng: chỉ cập nhật nội dung, giữ nguyên giờ đăng.
    if (d.libraryStatus === "published") {
      return NextResponse.json({ ok: true, updated: true, cards: r.report.wordCount, clones: r.clones });
    }

    await prisma.vocabDeck.update({
      where: { id },
      data: {
        visibility: "library",
        libraryStatus: "published",
        publishAt,
        publishedAt: publishAt ?? new Date(),
        notifyPending: push && !!publishAt,
      },
    });
    if (push && !publishAt) after(() => notifyNewDeck(id).catch((e) => console.error("[hq publish push]", e)));

    return NextResponse.json({ ok: true, cards: r.report.wordCount, clones: r.clones, publishAt });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("[hq/vocab/:id/publish]", msg);
    return NextResponse.json({ error: `Lỗi máy chủ: ${msg}` }, { status: 500 });
  }
}
