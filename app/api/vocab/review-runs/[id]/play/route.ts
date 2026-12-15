import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import type { Prisma } from "@prisma/client";
import { requirePackStudent } from "@/lib/vocab/hw-pack-auth";
import { GAME_MODES, diemCau, diemGame } from "@/lib/vocab/review-run";
import { hangCua, tenHocVien, tuKetThuc } from "@/lib/vocab/review-run-server";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

const input = z.discriminatedUnion("kind", [
  /** Vào phòng / nhắc mình còn đây — trả trạng thái phòng + hạng */
  z.object({ kind: z.literal("hello"), live: z.boolean().default(false) }),
  z.object({
    kind: z.literal("q"),
    wordKey: z.string().min(1).max(200),
    ok: z.boolean(),
    first: z.boolean(),
    ms: z.number().int().min(0).max(600_000).nullable(),
    progress: z.number().int().min(0).max(100),
  }),
  z.object({
    kind: z.literal("game"),
    game: z.enum(GAME_MODES),
    seconds: z.number().min(0).max(3600).optional(),
    cleared: z.number().int().min(0).max(200).optional(),
    progress: z.number().int().min(0).max(100),
  }),
  z.object({ kind: z.literal("done") }),
]);

/** POST — học viên trong cuộc đua: vào phòng, gửi từng câu, gửi kết quả game. */
export async function POST(req: NextRequest, { params }: Ctx) {
  const gate = await requirePackStudent();
  if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });
  const { id } = await params;
  const parsed = input.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });
  const d = parsed.data;

  try {
    const found = await prisma.vocabReviewRun.findUnique({ where: { id } });
    if (!found || !found.codes.includes(gate.code)) {
      return NextResponse.json({ error: "Bạn không có trong lần giao ôn này" }, { status: 404 });
    }
    const run = await tuKetThuc(found);
    const key = { runId: run.id, userId: gate.userId };
    let cu = await prisma.vocabReviewPlayer.findUnique({ where: { runId_userId: key } });
    if (!cu) {
      cu = await prisma.vocabReviewPlayer.create({
        data: { ...key, studentCode: gate.code, name: await tenHocVien(gate.userId, gate.code), live: d.kind === "hello" && d.live },
      });
    }

    let gained = 0;
    if (d.kind === "hello") {
      if (d.live && !cu.live) await prisma.vocabReviewPlayer.update({ where: { runId_userId: key }, data: { live: true } });
    } else if (d.kind === "q") {
      gained = diemCau({ first: d.first, ok: d.ok, ms: d.ms, streak: cu.streak });
      const wrong = { ...((cu.wrong ?? {}) as Record<string, number>) };
      if (!d.ok) wrong[d.wordKey] = (wrong[d.wordKey] ?? 0) + 1;
      const streak = d.ok ? cu.streak + 1 : 0;
      await prisma.vocabReviewPlayer.update({
        where: { runId_userId: key },
        data: {
          score: { increment: gained },
          answered: { increment: d.first ? 1 : 0 },
          correct: { increment: d.first && d.ok ? 1 : 0 },
          streak,
          bestStreak: Math.max(cu.bestStreak, streak),
          progress: Math.max(cu.progress, d.progress),
          wrong: wrong as Prisma.InputJsonValue,
        },
      });
    } else if (d.kind === "game") {
      gained = diemGame(d);
      await prisma.vocabReviewPlayer.update({
        where: { runId_userId: key },
        data: { score: { increment: gained }, progress: Math.max(cu.progress, d.progress) },
      });
    } else {
      await prisma.vocabReviewPlayer.updateMany({
        where: { ...key, finishedAt: null },
        data: { progress: 100, finishedAt: new Date() },
      });
    }
    return NextResponse.json(await hangCua(run, gate.userId, gained));
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("[review-runs play]", msg);
    return NextResponse.json({ error: `Lỗi máy chủ: ${msg}` }, { status: 500 });
  }
}
