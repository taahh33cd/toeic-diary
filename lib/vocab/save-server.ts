import { prisma } from "@/lib/db/prisma";
import { makeId, makeSlug } from "./deck";
import { normalizeWord } from "./normalize";
import { KIND_LABEL, SOURCE_DECK, type SaveSource } from "./save-source";

export interface SaveItem {
  word: string;
  vi?: string;
  ipa?: string;
  pos?: string;
  example?: string;
  imageUrl?: string;
  audioUrl?: string;
  context?: string;
  label?: string;
  url?: string;
}

export interface SaveResult {
  wordKey: string;
  cardId: string;
  /** false = từ đã có sẵn trong bộ này từ trước (không tạo thẻ mới) */
  created: boolean;
}

/** Bộ đích của nguồn — tìm theo tên, chưa có thì tạo. */
async function boCuaNguon(userId: string, source: SaveSource): Promise<{ id: string; title: string }> {
  const title = SOURCE_DECK[source];
  const co = await prisma.vocabDeck.findFirst({
    where: { ownerId: userId, title },
    orderBy: { createdAt: "asc" },
    select: { id: true, title: true },
  });
  if (co) return co;
  return prisma.vocabDeck.create({
    data: {
      id: makeId("vd"),
      ownerId: userId,
      title,
      description: `Từ lưu từ bài ${KIND_LABEL[source]}`,
      slug: makeSlug(),
      source: "manual",
      cardCount: 0,
    },
    select: { id: true, title: true },
  });
}

/**
 * Lưu một hoặc nhiều từ vào bộ của nguồn.
 *
 * Từ đã có ở BỘ KHÁC vẫn được thêm vào bộ này (tiến độ ôn khoá theo từ nên vẫn
 * chỉ một), nhờ vậy sổ biết từ được gặp ở nhiều bài. Trong cùng bộ thì một từ
 * một thẻ: trả lại thẻ cũ với created=false.
 */
export async function saveWords(userId: string, source: SaveSource, items: SaveItem[]) {
  const deck = await boCuaNguon(userId, source);

  // Gộp trùng trong chính lô gửi lên (giữ lần xuất hiện đầu)
  const lo = new Map<string, SaveItem>();
  for (const it of items) {
    const key = normalizeWord(it.word);
    if (key && !lo.has(key)) lo.set(key, it);
  }
  const keys = [...lo.keys()];

  const daCo = await prisma.vocabCard.findMany({
    where: { deckId: deck.id, wordKey: { in: keys } },
    select: { id: true, wordKey: true },
  });
  const cuTheoKey = new Map(daCo.map((c) => [c.wordKey, c.id]));

  const moi = keys
    .filter((k) => !cuTheoKey.has(k))
    .map((k) => {
      const it = lo.get(k)!;
      return {
        id: makeId("vc"),
        deckId: deck.id,
        word: it.word.trim(),
        wordKey: k,
        ipa: it.ipa || null,
        pos: it.pos || null,
        meaningVi: it.vi || null,
        example: it.example || null,
        imageUrl: it.imageUrl || null,
        audioUrl: it.audioUrl || null,
        context: it.context || null,
        sourceUrl: it.url || null,
        sourceLabel: it.label || null,
        order: 9999,
      };
    });

  if (moi.length) {
    await prisma.$transaction([
      prisma.vocabCard.createMany({ data: moi, skipDuplicates: true }),
      prisma.vocabDeck.update({
        where: { id: deck.id },
        data: { cardCount: { increment: moi.length } },
      }),
    ]);
  }
  const moiTheoKey = new Map(moi.map((c) => [c.wordKey, c.id]));

  const results: SaveResult[] = keys.map((k) => ({
    wordKey: k,
    cardId: (moiTheoKey.get(k) ?? cuTheoKey.get(k))!,
    created: moiTheoKey.has(k),
  }));
  return { deckId: deck.id, deckTitle: deck.title, results };
}

/** Bỏ lưu: gỡ đúng thẻ vừa tạo, không đụng thẻ ở bộ khác và tiến độ ôn. */
export async function unsaveCard(userId: string, cardId: string): Promise<boolean> {
  const card = await prisma.vocabCard.findFirst({
    where: { id: cardId, deck: { ownerId: userId } },
    select: { id: true, deckId: true },
  });
  if (!card) return false;
  await prisma.$transaction([
    prisma.vocabCard.delete({ where: { id: card.id } }),
    prisma.vocabDeck.update({
      where: { id: card.deckId },
      data: { cardCount: { decrement: 1 } },
    }),
  ]);
  return true;
}

/**
 * Trạng thái các từ của một bài với học viên:
 *  - inBook: từ đã nằm trong sổ (bất kỳ bộ nào, hoặc còn tiến độ ôn)
 *  - here:   từ đã lưu TỪ CHÍNH TRANG NÀY (cùng sourceUrl) → wordKey → cardId
 */
export async function wordStatus(userId: string, words: string[], url: string | null) {
  const keys = [...new Set(words.map(normalizeWord).filter(Boolean))];
  if (!keys.length) return { inBook: [] as string[], here: {} as Record<string, string> };
  const [cards, progress] = await Promise.all([
    prisma.vocabCard.findMany({
      where: { wordKey: { in: keys }, deck: { ownerId: userId } },
      select: { id: true, wordKey: true, sourceUrl: true },
    }),
    prisma.vocabProgress.findMany({
      where: { userId, wordKey: { in: keys } },
      select: { wordKey: true },
    }),
  ]);
  const inBook = new Set<string>([...cards.map((c) => c.wordKey), ...progress.map((p) => p.wordKey)]);
  const here: Record<string, string> = {};
  if (url) {
    for (const c of cards) if (c.sourceUrl === url && !here[c.wordKey]) here[c.wordKey] = c.id;
  }
  return { inBook: [...inBook], here };
}
