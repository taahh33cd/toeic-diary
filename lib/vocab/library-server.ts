import { prisma } from "@/lib/db/prisma";
import { isUsageExempt } from "@/lib/access";
import { sendPushToUser } from "@/lib/push";
import { analyzeSheet, imagesFrom, sheetFrom, sheetToCards, type SheetImages, type SheetReport } from "./library-sheet";
import { normalizeWord } from "./normalize";
import { isRehosted, rehostImage } from "./image-search";

/** Thông tin bộ đang soạn, lưu cùng bảng 5 cột trong cột sheet. */
export interface SheetMeta {
  title: string;
  description: string;
  part: number | null;
}

export function metaFrom(sheet: unknown, fallback: SheetMeta): SheetMeta {
  const m = (sheet as { meta?: Partial<SheetMeta> } | null)?.meta;
  if (!m) return fallback;
  return {
    title: typeof m.title === "string" ? m.title : fallback.title,
    description: typeof m.description === "string" ? m.description : fallback.description,
    part: typeof m.part === "number" && m.part >= 1 && m.part <= 7 ? m.part : null,
  };
}
import { makeId } from "./deck";

/** Bộ thư viện học viên đang thấy: đã đăng và tới giờ. */
export function visibleLibraryWhere(now = new Date()) {
  return {
    visibility: "library",
    libraryStatus: "published",
    OR: [{ publishAt: null }, { publishAt: { lte: now } }],
  };
}

/** Học viên Khoá 0 trở lên (cùng điều kiện bỏ đồng hồ dùng thử). */
export async function isKhoa0Plus(userId: string): Promise<boolean> {
  const p = await prisma.profile.findUnique({
    where: { id: userId },
    select: { role: true, studentCode: true, enrolledCourses: true, premiumUntil: true },
  });
  return isUsageExempt(p);
}

/**
 * Dựng lại thẻ của bộ gốc từ bảng 5 cột rồi chép sang mọi bản học viên đã thêm.
 * Tiến độ khoá theo word_key nên thay thẻ không làm mất số lần đã ôn.
 */
export async function applySheet(
  deckId: string
): Promise<{ ok: true; report: SheetReport; clones: number } | { ok: false; report: SheetReport }> {
  const deck = await prisma.vocabDeck.findUniqueOrThrow({
    where: { id: deckId },
    select: { sheet: true, title: true, description: true, part: true },
  });
  const report = analyzeSheet(sheetFrom(deck.sheet));
  if (!report.canPublish) return { ok: false, report };
  const meta = metaFrom(deck.sheet, {
    title: deck.title,
    description: deck.description ?? "",
    part: deck.part,
  });

  // Ảnh lấy từ nguồn ngoài (Pixabay/Openverse) được tải lên Cloudinary lúc đăng:
  // điều khoản Pixabay không cho dẫn link lâu dài, link Openverse có thể chết.
  const images = await rehostSheetImages(deckId, deck.sheet, report);
  const cards = sheetToCards(report, images);
  await prisma.$transaction([
    prisma.vocabCard.deleteMany({ where: { deckId } }),
    prisma.vocabCard.createMany({
      data: cards.map((c) => ({ id: makeId("vc"), deckId, ...c })),
    }),
    prisma.vocabDeck.update({
      where: { id: deckId },
      data: {
        cardCount: cards.length,
        sheetDirty: false,
        title: meta.title.trim() || deck.title,
        description: meta.description.trim() || null,
        part: meta.part,
      },
    }),
  ]);
  const clones = await syncClones(deckId);
  return { ok: true, report, clones };
}

/** Chép tiêu đề, mô tả, Part và toàn bộ thẻ của bộ gốc sang các bản sao. */
export async function syncClones(deckId: string): Promise<number> {
  const goc = await prisma.vocabDeck.findUniqueOrThrow({
    where: { id: deckId },
    select: {
      title: true,
      description: true,
      part: true,
      cards: {
        orderBy: { order: "asc" },
        select: { word: true, wordKey: true, ipa: true, pos: true, meaningVi: true, example: true, imageUrl: true, order: true },
      },
    },
  });
  const clones = await prisma.vocabDeck.findMany({
    where: { clonedFrom: deckId },
    select: { id: true },
  });
  for (const c of clones) {
    await prisma.$transaction([
      prisma.vocabCard.deleteMany({ where: { deckId: c.id } }),
      prisma.vocabCard.createMany({
        data: goc.cards.map((x) => ({ id: makeId("vc"), deckId: c.id, ...x })),
      }),
      prisma.vocabDeck.update({
        where: { id: c.id },
        data: {
          title: goc.title,
          description: goc.description,
          part: goc.part,
          cardCount: goc.cards.length,
        },
      }),
    ]);
  }
  return clones.length;
}

/** Bộ thư viện bị khoá sửa ở phía học viên: bản sao của một bộ do web admin quản lý. */
export async function isManagedCopy(deckId: string): Promise<boolean> {
  const d = await prisma.vocabDeck.findUnique({ where: { id: deckId }, select: { clonedFrom: true } });
  if (!d?.clonedFrom) return false;
  const goc = await prisma.vocabDeck.findUnique({
    where: { id: d.clonedFrom },
    select: { libraryStatus: true },
  });
  return !!goc?.libraryStatus;
}

/** Push "Bộ mới" tới học viên Khoá 0 trở lên đã bật thông báo. */
export async function notifyNewDeck(deckId: string): Promise<{ users: number; sent: number }> {
  const deck = await prisma.vocabDeck.findUnique({
    where: { id: deckId },
    select: { title: true, cardCount: true, part: true },
  });
  if (!deck) return { users: 0, sent: 0 };

  const subs = await prisma.pushSubscription.findMany({ select: { userId: true }, distinct: ["userId"] });
  const profiles = await prisma.profile.findMany({
    where: { id: { in: subs.map((s) => s.userId) }, role: "student" },
    select: { id: true, role: true, studentCode: true, enrolledCourses: true, premiumUntil: true },
  });
  const nhan = profiles.filter((p) => isUsageExempt(p));

  let sent = 0;
  for (const p of nhan) {
    const r = await sendPushToUser(p.id, {
      title: "Bộ từ vựng mới 📚",
      body: `${deck.title} · ${deck.cardCount} từ${deck.part ? ` · Part ${deck.part}` : ""}`,
      url: "/journal/vocab?tab=library",
    }).catch(() => null);
    if (r?.sent) sent++;
  }
  await prisma.vocabDeck.update({ where: { id: deckId }, data: { notifyPending: false } });
  return { users: nhan.length, sent };
}

/** Cron: gửi push cho các bộ hẹn giờ đã tới giờ. */
export async function notifyDueDecks(now = new Date()): Promise<number> {
  const due = await prisma.vocabDeck.findMany({
    where: { notifyPending: true, ...visibleLibraryWhere(now) },
    select: { id: true },
  });
  for (const d of due) await notifyNewDeck(d.id);
  return due.length;
}

/**
 * Tải ảnh chưa nằm trên Cloudinary của những từ có trong bộ lên Cloudinary và
 * ghi link mới lại vào bảng (lần đăng sau khỏi tải lại). Ảnh tải hỏng thì giữ
 * link gốc — thẻ vẫn có ảnh, chỉ chưa được lưu bền.
 */
async function rehostSheetImages(deckId: string, sheet: unknown, report: SheetReport): Promise<SheetImages> {
  const images = imagesFrom(sheet);
  const keys = new Set(report.rows.map((r) => normalizeWord(r.word)));
  const can = Object.entries(images).filter(([k, u]) => keys.has(k) && !isRehosted(u));
  if (!can.length) return images;
  const moi = { ...images };
  for (let i = 0; i < can.length; i += 6) {
    await Promise.all(
      can.slice(i, i + 6).map(async ([k, u]) => {
        const r = await rehostImage(u);
        if (r) moi[k] = r;
      })
    );
  }
  const o = (sheet && typeof sheet === "object" ? sheet : {}) as Record<string, unknown>;
  await prisma.vocabDeck.update({ where: { id: deckId }, data: { sheet: { ...o, images: moi } as object } });
  return moi;
}
