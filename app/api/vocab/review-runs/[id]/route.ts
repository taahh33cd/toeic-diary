import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { dungView, requireTeacher, tuKetThuc } from "@/lib/vocab/review-run-server";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

/** GET — bảng theo dõi cho màn chiếu (giáo viên gọi vài giây một lần). */
export async function GET(_req: NextRequest, { params }: Ctx) {
  const gate = await requireTeacher();
  if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });
  const { id } = await params;
  const run = await prisma.vocabReviewRun.findUnique({ where: { id } });
  if (!run) return NextResponse.json({ error: "Không tìm thấy lần giao ôn" }, { status: 404 });
  return NextResponse.json(await dungView(await tuKetThuc(run)));
}

const input = z.discriminatedUnion("action", [
  z.object({ action: z.literal("start"), timeLimitSec: z.number().int().min(60).max(3600).nullable().default(null) }),
  z.object({ action: z.literal("end") }),
]);

/** POST — bắt đầu đua (cả lớp xuất phát cùng lúc) hoặc kết thúc. */
export async function POST(req: NextRequest, { params }: Ctx) {
  const gate = await requireTeacher();
  if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });
  const { id } = await params;
  const parsed = input.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });
  const run = await prisma.vocabReviewRun.findUnique({ where: { id } });
  if (!run) return NextResponse.json({ error: "Không tìm thấy lần giao ôn" }, { status: 404 });

  const now = new Date();
  const next =
    parsed.data.action === "start"
      ? await prisma.vocabReviewRun.update({
          where: { id },
          data: { status: "racing", startedAt: now, endedAt: null, timeLimitSec: parsed.data.timeLimitSec },
        })
      : await prisma.vocabReviewRun.update({ where: { id }, data: { status: "ended", endedAt: now } });
  return NextResponse.json(await dungView(next));
}
