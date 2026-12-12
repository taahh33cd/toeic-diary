import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireGrader } from "@/lib/submissions/guard";
import { firstPct, normState } from "@/lib/vocab/hw-pack";

export const dynamic = "force-dynamic";

/**
 * Tiến độ một gói Học + Luyện nhớ của cả lớp: từng học viên (lật bao nhiêu
 * thẻ, từng hoạt động xong chưa + % đúng ngay lần đầu) và các từ cả lớp sai
 * nhiều nhất.
 */
export async function GET(req: NextRequest) {
  const gate = await requireGrader();
  if (gate.error) return NextResponse.json({ error: gate.error }, { status: gate.status });

  const sp = req.nextUrl.searchParams;
  const hwId = sp.get("hw");
  const deckId = sp.get("deck");
  const codes = (sp.get("codes") ?? "").split(",").map((s) => s.trim()).filter(Boolean).slice(0, 200);
  if (!hwId || !deckId) return NextResponse.json({ error: "Thiếu hw/deck" }, { status: 400 });

  try {
    const [rows, cards] = await Promise.all([
      prisma.vocabHwProgress.findMany({
        where: { hwId, deckId, ...(codes.length ? { studentCode: { in: codes } } : {}) },
        select: { studentCode: true, state: true, doneAt: true },
      }),
      prisma.vocabCard.findMany({ where: { deckId }, select: { wordKey: true, word: true, meaningVi: true } }),
    ]);
    const total = new Set(cards.map((c) => c.wordKey)).size;
    const missed = new Map<string, { n: number; students: number }>();
    const students: Record<
      string,
      { flipped: number; learnDone: boolean; done: boolean; modes: Record<string, { done: boolean; pct: number | null }> }
    > = {};
    for (const r of rows) {
      const s = normState(r.state);
      const modes: Record<string, { done: boolean; pct: number | null }> = {};
      for (const [k, m] of Object.entries(s.modes)) modes[k] = { done: m.done, pct: firstPct(m) };
      students[r.studentCode] = { flipped: s.flipped.length, learnDone: s.learnDone, done: !!r.doneAt, modes };
      for (const [k, n] of Object.entries(s.missed)) {
        if (!n) continue;
        const cur = missed.get(k) ?? { n: 0, students: 0 };
        cur.n += n;
        cur.students += 1;
        missed.set(k, cur);
      }
    }
    const byKey = new Map(cards.map((c) => [c.wordKey, c]));
    const topMissed = [...missed.entries()]
      .sort((a, b) => b[1].n - a[1].n || b[1].students - a[1].students)
      .slice(0, 12)
      .map(([k, v]) => ({ word: byKey.get(k)?.word ?? k, meaning: byKey.get(k)?.meaningVi ?? null, ...v }));
    return NextResponse.json({ total, students, topMissed });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("[admin/vocab-hw/report]", msg);
    return NextResponse.json({ error: `Lỗi máy chủ: ${msg}` }, { status: 500 });
  }
}
