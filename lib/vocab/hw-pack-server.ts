import "server-only";

/**
 * Phía server của BTVN từ vựng dạng gói (xem lib/vocab/hw-pack.ts).
 *
 * Quyền mở một gói KHÔNG đi theo quyền xem bộ thẻ (bộ thư viện chỉ mở cho
 * Khoá 0+, bộ giáo viên để riêng tư): giáo viên đã giao thì học viên được làm.
 * Nên mọi route ở đây kiểm bằng chính BTVN trong RTDB của học viên.
 */

import { prisma } from "@/lib/db/prisma";
import { getAdminDb } from "@/lib/firebase/admin";
import type { Homework, HwItem } from "@/lib/firebase/types";
import { HW_SECTION_KEYS, type HwSectionKey } from "@/lib/homework/content";
import { vnTodayKey } from "@/lib/homework/library";
import { makeId, makeSlug } from "./deck";
import { bamViDu } from "./wordform";
import { loiBoPhuongAn } from "./wordform-check";
import { isPack, packModes } from "./hw-pack";

export interface FoundPack {
  hw: Homework;
  sec: HwSectionKey;
  index: number;
  item: HwItem;
  modes: string[];
}

function asList(v: unknown): Homework[] {
  const raw = Array.isArray(v) ? v : v && typeof v === "object" ? Object.values(v) : [];
  return (raw as Homework[]).filter((h) => !!h?.id && !!h.date);
}

export function packsIn(hw: Homework): Omit<FoundPack, "hw">[] {
  const out: Omit<FoundPack, "hw">[] = [];
  for (const sec of HW_SECTION_KEYS) {
    const items = (hw[sec] as HwItem[] | undefined) ?? [];
    items.forEach((item, index) => {
      if (isPack(item)) out.push({ sec, index, item, modes: packModes(item.modes!) });
    });
  }
  return out;
}

export async function studentHomework(code: string): Promise<Homework[]> {
  const snap = await getAdminDb().ref(`students/${code}/homework`).get();
  return asList(snap.val());
}

/**
 * Tìm gói của bộ `deckId` trong BTVN của học viên. Có `hwId` thì đúng BTVN đó;
 * không có thì lấy BTVN mới nhất đã tới ngày giao.
 */
export async function findPack(code: string, deckId: string, hwId?: string | null): Promise<FoundPack | null> {
  const list = await studentHomework(code);
  const today = vnTodayKey();
  const cands = list
    .filter((h) => (hwId ? h.id === hwId : h.date <= today))
    .sort((a, b) => b.date.localeCompare(a.date));
  for (const hw of cands) {
    const p = packsIn(hw).find((x) => x.item.deckId === deckId);
    if (p) return { hw, ...p };
  }
  return null;
}

/** Thẻ của gói; `words` (gói ôn một số từ) thì chỉ lấy các từ đó. */
export async function packCards(deckId: string, words?: string[]) {
  const deck = await prisma.vocabDeck.findUnique({
    where: { id: deckId },
    select: {
      id: true,
      title: true,
      cards: {
        orderBy: { order: "asc" },
        select: {
          id: true, word: true, wordKey: true, ipa: true, pos: true, meaningVi: true,
          definition: true, example: true, imageUrl: true, audioUrl: true, order: true,
        },
      },
    },
  });
  if (!deck) return null;
  // Bộ có từ trùng (hai thẻ cùng word_key) thì giữ thẻ đầu: tiến độ khoá theo từ.
  const seen = new Set<string>();
  const chi = words?.length ? new Set(words) : null;
  const cards = deck.cards
    .filter((c) => (seen.has(c.wordKey) ? false : (seen.add(c.wordKey), true)))
    .filter((c) => !chi || chi.has(c.wordKey));
  return { id: deck.id, title: deck.title, cards };
}

/** Bộ phương án "chọn dạng từ" — cùng cách lọc với /api/flashcards/wordforms. */
export async function packWordForms(cards: { wordKey: string; example: string | null }[]) {
  const hopLe = new Map(cards.filter((c) => c.example).map((c) => [c.wordKey, bamViDu(c.example!)]));
  if (hopLe.size === 0) return [];
  const rows = await prisma.vocabWordForm.findMany({
    where: { wordKey: { in: [...hopLe.keys()] }, status: "ok" },
    select: { id: true, wordKey: true, exampleHash: true, cloze: true, answer: true, distractors: true },
  });
  return rows
    .filter((r) => hopLe.get(r.wordKey) === r.exampleHash && loiBoPhuongAn(r.answer, r.distractors) === null)
    .map((r) => ({ id: r.id, wordKey: r.wordKey, cloze: r.cloze, answer: r.answer, distractors: r.distractors }));
}

/** Tự tick mục BTVN — cùng chỗ học viên tự tick, nên mọi màn đếm tiến độ tự đúng. */
export async function tickPack(code: string, p: FoundPack): Promise<void> {
  await getAdminDb()
    .ref(`submissions/${code}/${p.hw.id}_${p.sec}_${p.index}`)
    .set({ ticked: true, auto: true, updatedAt: new Date().toISOString() });
}

/**
 * Xong Luyện nhớ → bộ vào sổ từ vựng của học viên (bản sao riêng, như "Thêm
 * vào sổ"). Bộ của chính mình hoặc đã thêm rồi thì thôi.
 */
export async function addToNotebook(
  userId: string,
  deckId: string,
  /** Nhãn nguồn "BTVN · <tên bài> · hạn dd/mm" để sổ hiện "Gặp trong" và lọc theo nguồn */
  nguon?: { label: string; url: string },
): Promise<void> {
  const goc = await prisma.vocabDeck.findUnique({
    where: { id: deckId },
    select: {
      id: true, title: true, description: true, part: true, ownerId: true,
      cards: {
        orderBy: { order: "asc" },
        select: {
          word: true, wordKey: true, ipa: true, pos: true, meaningVi: true,
          definition: true, example: true, imageUrl: true, audioUrl: true, order: true,
        },
      },
    },
  });
  if (!goc || goc.ownerId === userId || goc.cards.length === 0) return;
  const daCo = await prisma.vocabDeck.findFirst({
    where: { ownerId: userId, clonedFrom: goc.id },
    select: { id: true },
  });
  if (daCo) return;
  await prisma.vocabDeck.create({
    data: {
      id: makeId("vd"),
      ownerId: userId,
      title: goc.title,
      description: goc.description,
      slug: makeSlug(),
      visibility: "private",
      source: "manual",
      part: goc.part ?? undefined,
      clonedFrom: goc.id,
      cardCount: goc.cards.length,
      cards: {
        create: goc.cards.map((c, i) => ({
          id: makeId("vc"),
          ...c,
          order: i,
          sourceLabel: nguon?.label ?? null,
          sourceUrl: nguon?.url ?? null,
        })),
      },
    },
  });
}
