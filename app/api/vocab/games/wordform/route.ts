import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireVocabUser } from "@/lib/vocab/guard";
import { loiBoPhuongAn } from "@/lib/vocab/wordform-check";

export const dynamic = "force-dynamic";

function tron<T>(a: T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

/**
 * Một lượt "Chọn dạng từ 60 giây" (Part 5): câu khoét lỗ + 4 dạng cùng gốc.
 * Lấy từ kho vocab_word_forms (đã qua AI kiểm chéo, học viên báo sai thì tắt):
 * từ trong sổ của mình trước, thiếu thì bù câu của cả trung tâm.
 */
export async function GET() {
  const gate = await requireVocabUser();
  if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });

  try {
    const cuaToi = await prisma.vocabCard.findMany({
      where: { deck: { ownerId: gate.userId } },
      select: { wordKey: true },
      distinct: ["wordKey"],
    });
    const keys = cuaToi.map((c) => c.wordKey);
    const sel = { id: true, wordKey: true, cloze: true, answer: true, distractors: true } as const;
    const mine = keys.length ? await prisma.vocabWordForm.findMany({ where: { status: "ok", wordKey: { in: keys } }, select: sel }) : [];
    const chung = await prisma.vocabWordForm.findMany({ where: { status: "ok", wordKey: { notIn: keys } }, select: sel, take: 300 });
    // Luật cứng chặn câu nhiễu khác gốc / dạng sở hữu lọt qua lượt kiểm của AI
    const dat = (r: { answer: string; distractors: string[] }) => loiBoPhuongAn(r.answer, r.distractors) === null;
    const ds = [...tron(mine.filter(dat)), ...tron(chung.filter(dat))].slice(0, 40).map((r) => ({
      id: r.id,
      wordKey: r.wordKey,
      cloze: r.cloze,
      answer: r.answer,
      options: tron([r.answer, ...r.distractors]),
      mine: keys.includes(r.wordKey),
    }));
    return NextResponse.json({ questions: ds });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("[vocab/games/wordform]", msg);
    return NextResponse.json({ error: `Lỗi máy chủ: ${msg}` }, { status: 500 });
  }
}
