import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db/prisma";
import { getCurrentUser } from "@/lib/supabase/server";
import PublicDeck from "@/components/vocab/PublicDeck";
import { isKhoa0Plus, visibleLibraryWhere } from "@/lib/vocab/library-server";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

/**
 * Chỉ trả bộ đang bật chia sẻ. Lọc luôn visibility trong truy vấn để bộ
 * private trả 404 y như bộ không tồn tại — không hé ra là slug đó có thật.
 */
async function layBo(slug: string) {
  return prisma.vocabDeck.findFirst({
    // Bộ thư viện (đã đăng, tới giờ) cũng xem trước được — trang chặn tiếp
    // nếu người xem chưa phải Khoá 0 trở lên.
    where: { slug, OR: [{ visibility: "link" }, visibleLibraryWhere()] },
    select: {
      id: true,
      visibility: true,
      title: true,
      description: true,
      cardCount: true,
      // KHÔNG lấy ownerId: trang công khai không cần biết bộ của ai
      cards: {
        orderBy: { order: "asc" },
        select: {
          id: true,
          word: true,
          wordKey: true,
          ipa: true,
          pos: true,
          meaningVi: true,
          definition: true,
          example: true,
          imageUrl: true,
          audioUrl: true,
          order: true,
        },
      },
    },
  });
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const deck = await layBo(slug);
  if (!deck) return { title: "Không tìm thấy bộ thẻ" };
  return {
    title: `${deck.title} — Bộ thẻ từ vựng`,
    description: deck.description ?? `${deck.cardCount} từ vựng tiếng Anh, học bằng flashcard.`,
    robots: { index: false, follow: false }, // link riêng tư, không để lọt lên Google
  };
}

export default async function PublicDeckPage({ params }: Props) {
  const { slug } = await params;
  const deck = await layBo(slug);
  if (!deck) notFound();

  // Người đã đăng nhập mở link của người khác thì vẫn ghi tiến độ thật vào tài
  // khoản họ: tiến độ gắn theo TỪ chứ không theo bộ, nên học từ bộ của ai cũng
  // được tính. Đẩy vào localStorage là vứt công ôn của họ đi.
  const user = await getCurrentUser();
  if (deck.visibility === "library" && (!user || !(await isKhoa0Plus(user.id)))) notFound();

  return (
    <PublicDeck
      slug={slug}
      title={deck.title}
      description={deck.description}
      cards={deck.cards}
      daDangNhap={!!user}
    />
  );
}
