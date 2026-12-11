import { NextResponse, type NextRequest } from "next/server";
import { isManagedCopy } from "@/lib/vocab/library-server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { requireVocabUser } from "@/lib/vocab/guard";
import { makeSlug } from "@/lib/vocab/deck";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

const input = z.object({
  /** Giữ dạng cũ cho màn chia sẻ bằng link. */
  enabled: z.boolean().optional(),
  /** Dạng mới, nói rõ muốn đặt bộ ở mức nào. */
  visibility: z.enum(["private", "link", "library"]).optional(),
});

/**
 * Đổi mức chia sẻ của một bộ thẻ.
 *
 *   private — chỉ mình
 *   link    — ai có link cũng học được
 *   library — nằm trong thư viện bộ mẫu, mọi học viên thấy và lấy về được
 *
 * Chỉ giáo viên/admin đặt được mức "library": thư viện là nội dung trung tâm
 * đứng tên, không phải chỗ ai cũng đăng lên được.
 *
 * Hạ từ link/library xuống private sẽ sinh slug MỚI: link cũ phải chết hẳn,
 * nếu không thì "tắt chia sẻ" chỉ là tạm ẩn — ai lưu link cũ vẫn vào được khi
 * chủ bộ bật lại.
 */
export async function POST(req: NextRequest, { params }: Ctx) {
  const gate = await requireVocabUser();
  if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });

  const parsed = input.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });
  }

  // Dạng cũ { enabled } vẫn chạy; dạng mới { visibility } ưu tiên hơn.
  const muon =
    parsed.data.visibility ?? (parsed.data.enabled === false ? "private" : "link");

  // Thư viện giờ chỉ đăng qua web admin (/hq) để có kiểm tra 5 cột + hẹn giờ.
  if (muon === "library") {
    return NextResponse.json(
      { error: "Bộ thư viện được đăng từ web admin" },
      { status: 403 }
    );
  }

  const { id } = await params;
  try {
    const deck = await prisma.vocabDeck.findFirst({
      where: { id, ownerId: gate.userId },
      select: { id: true, slug: true, visibility: true, cardCount: true },
    });
    if (!deck) return NextResponse.json({ error: "Không tìm thấy bộ thẻ" }, { status: 404 });
    // Bản sao bộ thư viện là nội dung Khoá 0 — không mở link công khai cho người ngoài.
    if (muon !== "private" && (await isManagedCopy(id))) {
      return NextResponse.json(
        { error: "Bộ thư viện không chia sẻ link được" },
        { status: 403 }
      );
    }

    if (muon === "private") {
      const slugMoi = makeSlug();
      await prisma.vocabDeck.update({
        where: { id },
        data: { visibility: "private", slug: slugMoi },
      });
      return NextResponse.json({ visibility: "private", slug: null });
    }

    if (deck.cardCount === 0) {
      return NextResponse.json({ error: "Bộ chưa có thẻ nào để chia sẻ" }, { status: 400 });
    }

    await prisma.vocabDeck.update({ where: { id }, data: { visibility: muon } });
    return NextResponse.json({ visibility: muon, slug: deck.slug });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("[flashcards/decks/:id/share]", msg);
    return NextResponse.json({ error: `Lỗi máy chủ: ${msg}` }, { status: 500 });
  }
}
