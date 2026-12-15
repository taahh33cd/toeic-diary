import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/db/prisma";
import { gradeSet, isSetLevel, LEVELS, SET_SECONDS_PER_QUESTION, validateSet } from "@/lib/reading/sets";

/**
 * Nộp một set thi thử Part 7. Server tự chấm (client chỉ gửi đáp án + số giây).
 * Ghi 1 dòng reading_set_attempts + 1 dòng reading_attempts cho mỗi bài có ít nhất
 * 1 câu trả lời (bài chưa đụng tới không ghi để khỏi kéo điểm bài lẻ xuống giả).
 */
export async function POST(req: Request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = (await req.json().catch(() => null)) as {
    level?: string;
    passageIds?: unknown;
    answers?: Record<string, Record<string, string>>;
    durations?: Record<string, number>;
    elapsed?: number;
    timedOut?: boolean;
  } | null;

  const level = body?.level ?? "";
  const ids = Array.isArray(body?.passageIds) ? body!.passageIds.filter((x): x is string => typeof x === "string") : [];
  if (!isSetLevel(level) || ids.length === 0) return NextResponse.json({ error: "Invalid payload" }, { status: 400 });

  const pool = await prisma.readingPassage.findMany({
    select: { id: true, type: true, _count: { select: { questions: true } } },
  });
  const poolItems = pool.map((p) => ({ id: p.id, type: p.type, questionCount: p._count.questions }));
  if (!validateSet(level, ids, poolItems)) return NextResponse.json({ error: "Invalid set" }, { status: 400 });

  const rows = await prisma.readingPassage.findMany({
    where: { id: { in: ids } },
    select: { id: true, questions: { orderBy: { orderIndex: "asc" }, select: { correct: true } } },
  });
  const byId = new Map(rows.map((r) => [r.id, r]));
  const passages = ids.map((id) => byId.get(id)!);

  const answers = body?.answers && typeof body.answers === "object" ? body.answers : {};
  const graded = gradeSet(passages, answers);

  const total = graded.total;
  const limit = total * SET_SECONDS_PER_QUESTION;
  const sec = (x: unknown) => (typeof x === "number" && Number.isFinite(x) && x >= 0 ? Math.round(x) : 0);
  // Không cho vượt quá giờ cho phép quá xa (đồng hồ client), nhưng vẫn ghi đúng nếu nộp sớm
  const elapsed = Math.min(sec(body?.elapsed), limit + 60);

  await prisma.$transaction([
    ...graded.perPassage
      .filter((p) => p.answered > 0)
      .map((p) => {
        const a = answers[p.passageId] ?? {};
        const clean: Record<string, string> = {};
        for (const [k, v] of Object.entries(a)) if (typeof v === "string" && /^[A-D]$/.test(v) && /^\d+$/.test(k)) clean[k] = v;
        const d = sec(body?.durations?.[p.passageId]);
        return prisma.readingAttempt.create({
          data: { userId: user.id, passageId: p.passageId, answers: clean, score: p.score, durationSeconds: d > 0 ? d : null },
        });
      }),
    prisma.readingSetAttempt.create({
      data: {
        userId: user.id,
        level,
        passageIds: ids,
        correct: graded.correct,
        total,
        durationSeconds: elapsed,
        timeLimitSeconds: limit,
        timedOut: body?.timedOut === true,
      },
    }),
  ]);

  return NextResponse.json({ ok: true, label: LEVELS[level].label, correct: graded.correct, total, perPassage: graded.perPassage });
}
