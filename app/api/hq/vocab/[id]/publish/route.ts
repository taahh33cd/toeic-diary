import { NextResponse, after, type NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { applySheet, notifyNewDeck } from "@/lib/vocab/library-server";
import { audit, requireHq } from "@/lib/hq/access";
import { namesOf, notifyUser } from "@/lib/hq/review";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

type Ctx = { params: Promise<{ id: string }> };

const input = z.object({
  mode: z.enum(["now", "later"]).default("now"),
  publishAt: z.string().datetime({ offset: true }).optional(),
  push: z.boolean().default(false),
  /** updatedAt bản người duyệt đang xem; bộ đổi sau mốc này thì không đăng */
  base: z.string().datetime({ offset: true }).optional(),
});

/**
 * Đăng bộ lên thư viện (ngay hoặc hẹn giờ), hoặc — với bộ đã đăng — cập nhật
 * bản đăng từ bản soạn. Chỉ admin tổng và sub-admin có quyền duyệt.
 * Server kiểm lại bảng 5 cột; lỗi thì không đăng. Mọi bản học viên đã thêm
 * được chép lại theo bản mới. Bộ đang chờ duyệt thì coi như được duyệt.
 */
export async function POST(req: NextRequest, { params }: Ctx) {
  const gate = await requireHq("review");
  if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });
  const parsed = input.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });

  const { id } = await params;
  const d = await prisma.vocabDeck.findFirst({
    where: { id, libraryStatus: { not: null } },
    select: { libraryStatus: true, title: true, updatedAt: true, lastEditedBy: true, reviewStatus: true, reviewRequestedBy: true },
  });
  if (!d) return NextResponse.json({ error: "Không tìm thấy bộ" }, { status: 404 });

  const { mode, push, base } = parsed.data;
  if (base && d.updatedAt.getTime() !== new Date(base).getTime() && d.lastEditedBy !== gate.userId) {
    const ten = await namesOf([d.lastEditedBy]);
    const ai = (d.lastEditedBy && ten.get(d.lastEditedBy)) || "Người khác";
    return NextResponse.json(
      { error: `${ai} vừa sửa bộ này. Tải lại trang để xem bản mới nhất rồi mới đăng.`, conflict: true },
      { status: 409 }
    );
  }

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

    const wasPending = d.reviewStatus === "pending";
    const requester = d.reviewRequestedBy;
    const clearReview = { reviewStatus: null, reviewNote: null, reviewRequestedBy: null, reviewRequestedAt: null };
    const live = d.libraryStatus === "published";

    // Bộ đã đăng: chỉ cập nhật nội dung, giữ nguyên giờ đăng.
    const upd = await prisma.vocabDeck.update({
      where: { id },
      select: { updatedAt: true },
      data: live
        ? clearReview
        : {
            ...clearReview,
            visibility: "library",
            libraryStatus: "published",
            publishAt,
            publishedAt: publishAt ?? new Date(),
            notifyPending: push && !!publishAt,
          },
    });
    await audit(gate.userId, live ? "deck.update_live" : "deck.approve", {
      deckId: id,
      detail: { title: d.title, cards: r.report.wordCount, wasPending, requestedBy: requester, publishAt: publishAt?.toISOString() ?? null },
    });

    if (push && !publishAt && !live) after(() => notifyNewDeck(id).catch((e) => console.error("[hq publish push]", e)));
    if (wasPending && requester && requester !== gate.userId) {
      after(() =>
        notifyUser(requester, {
          title: "Bộ đã được duyệt ✅",
          body: `${d.title} · ${live ? "đã cập nhật bản đăng" : publishAt ? "đã hẹn giờ đăng" : "đã lên thư viện"}`,
          url: `/hq/vocab/${id}`,
        })
      );
    }

    return NextResponse.json(
      live
        ? { ok: true, updated: true, cards: r.report.wordCount, clones: r.clones, updatedAt: upd.updatedAt }
        : { ok: true, cards: r.report.wordCount, clones: r.clones, publishAt, updatedAt: upd.updatedAt }
    );
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("[hq/vocab/:id/publish]", msg);
    return NextResponse.json({ error: `Lỗi máy chủ: ${msg}` }, { status: 500 });
  }
}
