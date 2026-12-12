import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireVocabUser } from "@/lib/vocab/guard";
import { synonymItems } from "@/lib/vocab/lexicon";

export const dynamic = "force-dynamic";

const LUOT = 5;

function tron<T>(a: T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

/**
 * Một lượt "Săn từ đồng nghĩa": 5 câu lấy từ sổ của học viên — từ đến hạn
 * trước, rồi từ đang học. Câu hỏi do AI soạn một lần mỗi từ (xem synonymItems).
 */
export async function GET() {
  const gate = await requireVocabUser();
  if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });

  try {
    const [cards, progress] = await Promise.all([
      prisma.vocabCard.findMany({ where: { deck: { ownerId: gate.userId } }, select: { word: true, wordKey: true, meaningVi: true }, distinct: ["wordKey"] }),
      prisma.vocabProgress.findMany({ where: { userId: gate.userId }, select: { wordKey: true, dueAt: true, mastered: true } }),
    ]);
    const td = new Map(progress.map((p) => [p.wordKey, p]));
    const now = Date.now();
    const diem = (k: string) => {
      const p = td.get(k);
      if (!p) return 0; // chưa học: đến hạn
      if (p.mastered) return 2;
      return !p.dueAt || p.dueAt.getTime() <= now ? 0 : 1;
    };
    const ungVien = tron(cards).sort((a, b) => diem(a.wordKey) - diem(b.wordKey)).slice(0, 16);

    const { items, message } = await synonymItems(ungVien.map((c) => c.word), gate.userId);
    const questions = ungVien
      .filter((c) => items.has(c.wordKey))
      .slice(0, LUOT)
      .map((c) => {
        const it = items.get(c.wordKey)!;
        const m = new RegExp(`\\b${c.word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i").exec(it.sentence);
        const i = m?.index ?? 0;
        const len = m?.[0].length ?? 0;
        return {
          wordKey: c.wordKey,
          word: c.word,
          meaningVi: c.meaningVi,
          before: it.sentence.slice(0, i),
          target: it.sentence.slice(i, i + len),
          after: it.sentence.slice(i + len),
          options: tron([it.answer, ...it.distractors]),
          answer: it.answer,
          note: it.note,
        };
      });
    return NextResponse.json({ questions, message });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("[vocab/games/synonym]", msg);
    return NextResponse.json({ error: `Lỗi máy chủ: ${msg}` }, { status: 500 });
  }
}
