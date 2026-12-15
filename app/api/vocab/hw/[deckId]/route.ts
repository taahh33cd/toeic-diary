import { NextResponse, type NextRequest } from "next/server";
import { after } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import type { Prisma } from "@prisma/client";
import { requirePackStudent } from "@/lib/vocab/hw-pack-auth";
import { addToNotebook, findPack, packCards, packWordForms, tickPack } from "@/lib/vocab/hw-pack-server";
import { mergeState, normState, packDone, type PackState } from "@/lib/vocab/hw-pack";
import type { HwItem } from "@/lib/firebase/types";
import { recordXp } from "@/lib/xp";
import { joinLabel } from "@/lib/vocab/save-source";

/** XP khi xong một gói — cộng một lần, ở server, nên không cộng lặp được. */
const PACK_XP = 30;

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ deckId: string }> };

/** Mục VDTV giáo viên đặt ngay sau gói (link ngoài) — để màn hoàn thành mở luôn. */
function vdtvAfter(items: HwItem[] | undefined, index: number): string | null {
  const next = items?.[index + 1];
  if (!next?.link || !/^https?:\/\//i.test(next.link)) return null;
  return /^\s*(<[^>]+>\s*)*VDTV/i.test(next.text ?? "") ? next.link : null;
}

/** Mở bài: thẻ, các hoạt động (đã xếp thứ tự), tiến độ đang có. */
export async function GET(req: NextRequest, { params }: Ctx) {
  const gate = await requirePackStudent();
  if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });
  const { deckId } = await params;
  const hwId = req.nextUrl.searchParams.get("hw");

  try {
    const p = await findPack(gate.code, deckId, hwId);
    if (!p) return NextResponse.json({ error: "Không tìm thấy bài tập này trong BTVN của bạn" }, { status: 404 });
    const deck = await packCards(deckId, p.item.words);
    if (!deck || deck.cards.length === 0) {
      return NextResponse.json({ error: "Bộ thẻ không còn hoặc chưa có thẻ — báo giáo viên nhé" }, { status: 404 });
    }
    const forms = p.modes.includes("wordform-to-word") ? await packWordForms(deck.cards) : [];
    const row = await prisma.vocabHwProgress.findUnique({
      where: { userId_hwId_deckId: { userId: gate.userId, hwId: p.hw.id, deckId } },
      select: { state: true, doneAt: true },
    });
    return NextResponse.json({
      hwId: p.hw.id,
      deckId,
      title: deck.title,
      due: p.hw.endDate || p.hw.date,
      modes: p.modes,
      cards: deck.cards,
      forms,
      state: normState(row?.state),
      done: !!row?.doneAt,
      skipLearn: !!p.item.skipLearn,
      review: p.item.review ?? null,
      vdtv: vdtvAfter(p.hw[p.sec] as HwItem[] | undefined, p.index),
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("[vocab/hw GET]", msg);
    return NextResponse.json({ error: `Lỗi máy chủ: ${msg}` }, { status: 500 });
  }
}

const modeSchema = z.object({
  first: z.record(z.string(), z.boolean()),
  cleared: z.array(z.string().max(200)).max(1000),
  done: z.boolean(),
});
const input = z.object({
  hw: z.string().min(1).max(100),
  state: z.object({
    flipped: z.array(z.string().max(200)).max(1000),
    learnDone: z.boolean(),
    started: z.boolean(),
    modes: z.record(z.string().max(40), modeSchema),
    missed: z.record(z.string(), z.number()),
  }),
});

/** Lưu tiến độ. Xong cả gói → tự tick mục BTVN và thêm bộ vào sổ. */
export async function PUT(req: NextRequest, { params }: Ctx) {
  const gate = await requirePackStudent();
  if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });
  const { deckId } = await params;
  const parsed = input.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });

  try {
    const p = await findPack(gate.code, deckId, parsed.data.hw);
    if (!p) return NextResponse.json({ error: "Không tìm thấy bài tập" }, { status: 404 });
    const deck = await packCards(deckId, p.item.words);
    if (!deck) return NextResponse.json({ error: "Bộ thẻ không còn" }, { status: 404 });

    const key = { userId: gate.userId, hwId: p.hw.id, deckId };
    const row = await prisma.vocabHwProgress.findUnique({
      where: { userId_hwId_deckId: key },
      select: { state: true, doneAt: true },
    });
    const keys = new Set(deck.cards.map((c) => c.wordKey));
    const next = normState(parsed.data.state);
    // Chỉ nhận từ có trong bộ và hoạt động giáo viên đã giao.
    next.flipped = next.flipped.filter((k) => keys.has(k));
    for (const m of Object.keys(next.modes)) if (!p.modes.includes(m)) delete next.modes[m];
    const state: PackState = mergeState(normState(row?.state), next);
    // "Xong phần Học" do server tự tính: lật đủ mọi thẻ.
    state.learnDone = state.learnDone || !!p.item.skipLearn || [...keys].every((k) => state.flipped.includes(k));
    if (!state.learnDone) state.started = false;
    // Gói ôn tập bỏ lật thẻ: vào thẳng Luyện nhớ
    if (p.item.skipLearn) state.started = true;

    const done = packDone(state, p.modes);
    await prisma.vocabHwProgress.upsert({
      where: { userId_hwId_deckId: key },
      create: { ...key, studentCode: gate.code, state: state as unknown as Prisma.InputJsonValue },
      update: { state: state as unknown as Prisma.InputJsonValue },
    });
    // "Xong lần đầu" phải giành bằng một câu UPDATE có điều kiện: hai request
    // sát nhau cùng thấy doneAt rỗng thì chỉ một bên được tick + cộng XP.
    const firstDone =
      done &&
      !row?.doneAt &&
      (await prisma.vocabHwProgress.updateMany({ where: { ...key, doneAt: null }, data: { doneAt: new Date() } }))
        .count === 1;

    let xp: { gained: number; totalXp: number; levelUp: boolean } | null = null;
    if (firstDone) {
      await tickPack(gate.code, p);
      const r = await recordXp(gate.userId, "homework_submit", PACK_XP, { kind: "vocab_pack", hwId: p.hw.id, deckId }).catch(
        (e) => (console.error("[vocab/hw xp]", e), null),
      );
      if (r) xp = { gained: PACK_XP, totalXp: r.totalXp, levelUp: r.levelUp };
      const han = (p.hw.endDate ?? p.hw.date).split("-").reverse().slice(0, 2).join("/");
      const nguon = {
        label: joinLabel("BTVN", p.item.text || p.hw.title || deck.title, `hạn ${han}`),
        url: `/journal/vocab/bai-tap/${deckId}`,
      };
      after(() => addToNotebook(gate.userId, deckId, nguon).catch((e) => console.error("[vocab/hw notebook]", e)));
    }
    return NextResponse.json({ state, done, xp });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("[vocab/hw PUT]", msg);
    return NextResponse.json({ error: `Lỗi máy chủ: ${msg}` }, { status: 500 });
  }
}
