import { NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requirePackStudent } from "@/lib/vocab/hw-pack-auth";
import { normState } from "@/lib/vocab/hw-pack";

export const dynamic = "force-dynamic";

/** Tiến độ mọi gói từ vựng của học viên, cho chip ở danh sách Nhiệm vụ. Khoá `${hwId}:${deckId}`. */
export async function GET() {
  const gate = await requirePackStudent();
  if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });
  const rows = await prisma.vocabHwProgress.findMany({
    where: { userId: gate.userId },
    select: { hwId: true, deckId: true, state: true, doneAt: true },
    orderBy: { updatedAt: "desc" },
    take: 300,
  });
  const out: Record<string, { learnDone: boolean; started: boolean; flipped: number; doneModes: string[]; done: boolean }> = {};
  for (const r of rows) {
    const s = normState(r.state);
    out[`${r.hwId}:${r.deckId}`] = {
      learnDone: s.learnDone,
      started: s.started,
      flipped: s.flipped.length,
      doneModes: Object.entries(s.modes).filter(([, m]) => m.done).map(([k]) => k),
      done: !!r.doneAt,
    };
  }
  return NextResponse.json({ packs: out });
}
