import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { makeId } from "@/lib/vocab/deck";
import { MODE_ORDER } from "@/lib/vocab/hw-pack";
import { GAME_MODES } from "@/lib/vocab/review-run";
import { baoHocVien, btvnCuaRun, docLop, requireTeacher, taoMa, themBtvn } from "@/lib/vocab/review-run-server";

export const dynamic = "force-dynamic";

/**
 * GET — các lần giao ôn gần đây của giáo viên, kèm danh sách lớp và HV có mã
 * để chọn khi giao (`?targets=1`).
 */
export async function GET(req: NextRequest) {
  const gate = await requireTeacher();
  if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });
  try {
    const runs = await prisma.vocabReviewRun.findMany({
      where: { teacherId: gate.userId },
      orderBy: { createdAt: "desc" },
      take: 30,
      select: { id: true, code: true, title: true, deckId: true, status: true, createdAt: true, codes: true },
    });
    let targets: { classes: { id: string; name: string; size: number }[]; students: { code: string; name: string }[] } | null = null;
    if (req.nextUrl.searchParams.get("targets")) {
      const [lop, hv] = await Promise.all([
        docLop(),
        prisma.profile.findMany({
          where: { studentCode: { not: null }, role: "student" },
          select: { studentCode: true, displayName: true },
          orderBy: { studentCode: "asc" },
          take: 2000,
        }),
      ]);
      targets = {
        classes: lop.filter((c) => c.members.length > 0).map((c) => ({ id: c.id, name: c.name, size: c.members.length })),
        students: hv
          .filter((p) => p.studentCode && p.studentCode !== "TEST")
          .map((p) => ({ code: p.studentCode!, name: p.displayName?.trim() || p.studentCode! })),
      };
    }
    return NextResponse.json({ runs, targets });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("[review-runs GET]", msg);
    return NextResponse.json({ error: `Lỗi máy chủ: ${msg}` }, { status: 500 });
  }
}

const MODES = new Set<string>([...MODE_ORDER, ...GAME_MODES]);
const input = z.object({
  deckId: z.string().min(1).max(100),
  classIds: z.array(z.string().min(1).max(100)).max(20).default([]),
  codes: z.array(z.string().min(1).max(40)).max(300).default([]),
  modes: z.array(z.string()).min(1).max(20),
  learn: z.boolean().default(false),
  /** Chỉ ôn các từ này (ôn lại từ cả lớp sai nhiều) */
  words: z.array(z.string().min(1).max(200)).max(200).default([]),
});

/** POST — giao ôn tập: tạo BTVN gói cho lớp/HV + mở phòng đua. */
export async function POST(req: NextRequest) {
  const gate = await requireTeacher();
  if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });
  const parsed = input.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });
  const d = parsed.data;
  const modes = d.modes.filter((m) => MODES.has(m));
  if (modes.length === 0) return NextResponse.json({ error: "Chọn ít nhất một hoạt động" }, { status: 400 });

  try {
    const deck = await prisma.vocabDeck.findUnique({ where: { id: d.deckId }, select: { id: true, title: true, cardCount: true } });
    if (!deck || deck.cardCount === 0) return NextResponse.json({ error: "Bộ thẻ không còn hoặc chưa có thẻ" }, { status: 404 });

    const lop = d.classIds.length ? (await docLop()).filter((c) => d.classIds.includes(c.id)) : [];
    const codes = [...new Set([...lop.flatMap((c) => c.members), ...d.codes])];
    if (codes.length === 0) return NextResponse.json({ error: "Chọn lớp hoặc học viên để giao" }, { status: 400 });

    const run = await prisma.vocabReviewRun.create({
      data: {
        id: makeId("rr"),
        code: await taoMa(),
        deckId: deck.id,
        teacherId: gate.userId,
        title: `Ôn tập: ${deck.title}`,
        hwId: `hw${Date.now()}`,
        modes,
        learn: d.learn,
        words: d.words,
        classIds: lop.map((c) => c.id),
        codes,
      },
    });
    const hw = btvnCuaRun(run, deck.title, deck.cardCount);
    await Promise.all([
      ...lop.map((c) => themBtvn(`classes/${c.id}/homework`, hw)),
      ...codes.map((code) => themBtvn(`students/${code}/homework`, hw)),
    ]);
    // Báo HV chạy nền phần còn lại — giáo viên không phải chờ gửi xong
    void baoHocVien(codes, hw, deck.id).catch((e) => console.error("[review-runs notify]", e));
    return NextResponse.json({ id: run.id, code: run.code });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("[review-runs POST]", msg);
    return NextResponse.json({ error: `Lỗi máy chủ: ${msg}` }, { status: 500 });
  }
}
