import { NextResponse, after, type NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { analyzeSheet, sheetFrom } from "@/lib/vocab/library-sheet";
import { audit, requireHq } from "@/lib/hq/access";
import { notifyReviewers } from "@/lib/hq/review";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

/**
 * Sub-admin gửi bộ cho người duyệt. Bộ chưa đăng: chờ được đăng. Bộ đã đăng:
 * bản soạn chờ được cập nhật lên — học viên vẫn thấy bản cũ tới khi duyệt.
 */
export async function POST(_req: NextRequest, { params }: Ctx) {
  const gate = await requireHq();
  if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });
  const { id } = await params;
  const d = await prisma.vocabDeck.findFirst({
    where: { id, libraryStatus: { not: null } },
    select: { libraryStatus: true, sheetDirty: true, sheet: true, title: true, reviewStatus: true },
  });
  if (!d) return NextResponse.json({ error: "Không tìm thấy bộ" }, { status: 404 });
  if (d.reviewStatus === "pending") return NextResponse.json({ error: "Bộ đang chờ duyệt rồi" }, { status: 400 });
  if (d.libraryStatus === "published" && !d.sheetDirty) {
    return NextResponse.json({ error: "Chưa có sửa đổi nào so với bản đang đăng" }, { status: 400 });
  }
  const report = analyzeSheet(sheetFrom(d.sheet));
  if (!report.canPublish) {
    return NextResponse.json(
      { error: "Bảng còn lỗi, sửa xong mới gửi duyệt được", errors: report.errors.slice(0, 20) },
      { status: 422 }
    );
  }

  const r = await prisma.vocabDeck.update({
    where: { id },
    data: {
      reviewStatus: "pending",
      reviewNote: null,
      reviewRequestedBy: gate.userId,
      reviewRequestedAt: new Date(),
    },
    select: { updatedAt: true },
  });
  const live = d.libraryStatus === "published";
  await audit(gate.userId, "deck.submit", { deckId: id, detail: { title: d.title, words: report.wordCount, live } });
  after(() =>
    notifyReviewers(gate.userId, {
      title: live ? "Bản sửa chờ duyệt ✏️" : "Bộ mới chờ duyệt 📝",
      body: `${gate.actor.name} gửi “${d.title}” · ${report.wordCount} từ`,
      url: `/hq/vocab/${id}`,
    })
  );
  return NextResponse.json({ ok: true, updatedAt: r.updatedAt });
}
