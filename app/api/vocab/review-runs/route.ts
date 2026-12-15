import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { makeId, makeSlug } from "@/lib/vocab/deck";
import { MODE_ORDER } from "@/lib/vocab/hw-pack";
import { GAME_MODES } from "@/lib/vocab/review-run";
import { baoHocVien, btvnCuaRun, docLop, requireTeacher, taoMa, tenTheoMa, themBtvn } from "@/lib/vocab/review-run-server";

export const dynamic = "force-dynamic";

/** Một lần giao gần nhất của mỗi bộ — để trang Bộ từ vựng hiện "Đã giao · lớp · x/y xong". */
export interface DeckRunInfo {
  at: string;
  label: string;
  done: number;
  invited: number;
  status: string;
  times: number;
}

/**
 * GET — các lần giao ôn gần đây của giáo viên.
 *   ?targets=1  kèm lớp + HV có mã (tên thật, lớp của từng em) để chọn khi giao
 *   ?overview=1 kèm lần giao gần nhất của từng bộ + chữ của các từ trong bộ (để tìm theo từ)
 */
export async function GET(req: NextRequest) {
  const gate = await requireTeacher();
  if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });
  const sp = req.nextUrl.searchParams;
  try {
    const runs = await prisma.vocabReviewRun.findMany({
      where: { teacherId: gate.userId },
      orderBy: { createdAt: "desc" },
      take: 200,
      select: { id: true, code: true, title: true, deckId: true, status: true, createdAt: true, codes: true, classIds: true, modes: true, mixOf: true },
    });

    let targets: {
      classes: { id: string; name: string; members: { code: string; name: string }[] }[];
      students: { code: string; name: string; classes: string[] }[];
    } | null = null;
    let lop: Awaited<ReturnType<typeof docLop>> = [];
    if (sp.get("targets") || sp.get("overview")) lop = await docLop();

    if (sp.get("targets")) {
      const hv = await prisma.profile.findMany({
        where: { studentCode: { not: null }, role: "student" },
        select: { studentCode: true, displayName: true },
        take: 2000,
      });
      const codes = hv.map((p) => p.studentCode!).filter((c) => c !== "TEST");
      const ten = await tenTheoMa([...new Set([...codes, ...lop.flatMap((c) => c.members)])]);
      const tenCua = (code: string) => ten.get(code) ?? hv.find((p) => p.studentCode === code)?.displayName?.trim() ?? code;
      targets = {
        classes: lop
          .filter((c) => c.members.length > 0)
          .map((c) => ({ id: c.id, name: c.name, members: c.members.map((code) => ({ code, name: tenCua(code) })) })),
        students: codes
          .map((code) => ({ code, name: tenCua(code), classes: lop.filter((c) => c.members.includes(code)).map((c) => c.name) }))
          .sort((a, b) => a.name.localeCompare(b.name, "vi")),
      };
    }

    let overview: { byDeck: Record<string, DeckRunInfo>; words: Record<string, string> } | null = null;
    if (sp.get("overview")) {
      const ten = new Map(lop.map((c) => [c.id, c.name]));
      const ids = runs.map((r) => r.id);
      const xong = ids.length
        ? await prisma.vocabReviewPlayer.groupBy({ by: ["runId"], where: { runId: { in: ids }, finishedAt: { not: null } }, _count: true })
        : [];
      const xongMap = new Map(xong.map((x) => [x.runId, x._count]));
      const byDeck: Record<string, DeckRunInfo> = {};
      for (const r of runs) {
        // Bài gộp nhiều bộ tính cho từng bộ gốc
        for (const deckId of r.mixOf.length ? r.mixOf : [r.deckId]) {
          const cu = byDeck[deckId];
          if (cu) {
            cu.times++;
            continue;
          }
          const lopTen = r.classIds.map((id) => ten.get(id) ?? id);
          byDeck[deckId] = {
            at: r.createdAt.toISOString(),
            label: lopTen.length ? lopTen.join(", ") : `${r.codes.length} HV`,
            done: xongMap.get(r.id) ?? 0,
            invited: r.codes.length,
            status: r.status,
            times: 1,
          };
        }
      }
      const decks = sp.get("deckIds")?.split(",").filter(Boolean).slice(0, 400) ?? [];
      const cards = decks.length
        ? await prisma.vocabCard.findMany({ where: { deckId: { in: decks } }, select: { deckId: true, word: true, meaningVi: true } })
        : [];
      const words: Record<string, string> = {};
      for (const c of cards) words[c.deckId] = `${words[c.deckId] ?? ""} ${c.word} ${c.meaningVi ?? ""}`.toLowerCase();
      overview = { byDeck, words };
    }

    return NextResponse.json({ runs: runs.slice(0, 30), targets, overview });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("[review-runs GET]", msg);
    return NextResponse.json({ error: `Lỗi máy chủ: ${msg}` }, { status: 500 });
  }
}

const MODES = new Set<string>([...MODE_ORDER, ...GAME_MODES]);
const input = z.object({
  /** Một bộ, hoặc nhiều bộ gộp thành một bài ôn */
  deckIds: z.array(z.string().min(1).max(100)).min(1).max(10),
  classIds: z.array(z.string().min(1).max(100)).max(20).default([]),
  codes: z.array(z.string().min(1).max(40)).max(300).default([]),
  /** HV trong lớp được bỏ ra (vắng) */
  exclude: z.array(z.string().min(1).max(40)).max(300).default([]),
  modes: z.array(z.string()).min(1).max(20),
  learn: z.boolean().default(false),
  /** Chỉ ôn các từ này (ôn lại từ cả lớp sai nhiều) */
  words: z.array(z.string().min(1).max(200)).max(200).default([]),
});

/** Gộp nhiều bộ thành một bộ tạm (ẩn khỏi danh sách) để cả lớp làm một bài ôn. */
async function goiBo(teacherId: string, deckIds: string[]) {
  const decks = await prisma.vocabDeck.findMany({
    where: { id: { in: deckIds } },
    select: {
      id: true,
      title: true,
      cards: {
        orderBy: { order: "asc" },
        select: { word: true, wordKey: true, ipa: true, pos: true, meaningVi: true, definition: true, example: true, imageUrl: true, audioUrl: true },
      },
    },
  });
  const theoThuTu = deckIds.map((id) => decks.find((d) => d.id === id)).filter((d): d is (typeof decks)[number] => !!d);
  const seen = new Set<string>();
  const cards = theoThuTu.flatMap((d) => d.cards).filter((c) => (seen.has(c.wordKey) ? false : (seen.add(c.wordKey), true)));
  const title = theoThuTu.map((d) => d.title).join(" + ").slice(0, 180);
  return prisma.vocabDeck.create({
    data: {
      id: makeId("vd"),
      ownerId: teacherId,
      title,
      slug: makeSlug(),
      visibility: "private",
      source: "review-mix",
      cardCount: cards.length,
      cards: { create: cards.map((c, i) => ({ id: makeId("vc"), ...c, order: i })) },
    },
    select: { id: true, title: true, cardCount: true },
  });
}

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
    const ids = [...new Set(d.deckIds)];
    const deck =
      ids.length > 1
        ? await goiBo(gate.userId, ids)
        : await prisma.vocabDeck.findUnique({ where: { id: ids[0] }, select: { id: true, title: true, cardCount: true } });
    if (!deck || deck.cardCount === 0) return NextResponse.json({ error: "Bộ thẻ không còn hoặc chưa có thẻ" }, { status: 404 });

    const lop = d.classIds.length ? (await docLop()).filter((c) => d.classIds.includes(c.id)) : [];
    const bo = new Set(d.exclude);
    const codes = [...new Set([...lop.flatMap((c) => c.members), ...d.codes])].filter((c) => !bo.has(c));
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
        mixOf: ids.length > 1 ? ids : [],
      },
    });
    const hw = btvnCuaRun(run, deck.title, deck.cardCount);
    await Promise.all([
      ...lop.map((c) => themBtvn(`classes/${c.id}/homework`, hw)),
      ...codes.map((code) => themBtvn(`students/${code}/homework`, hw)),
    ]);
    // Báo HV chạy nền — giáo viên không phải chờ gửi xong
    void baoHocVien(codes, hw, deck.id).catch((e) => console.error("[review-runs notify]", e));
    return NextResponse.json({ id: run.id, code: run.code, invited: codes.length });
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.error("[review-runs POST]", msg);
    return NextResponse.json({ error: `Lỗi máy chủ: ${msg}` }, { status: 500 });
  }
}
