import "server-only";

/**
 * Phía server của "Giao ôn tập" + cuộc đua trên lớp (lib/vocab/review-run.ts).
 * BTVN nằm ở Firebase RTDB (students/{code}/homework, classes/{id}/homework)
 * như BTVN thường; điểm cuộc đua nằm ở Postgres (vocab_review_*).
 */

import { randomInt } from "node:crypto";
import { prisma } from "@/lib/db/prisma";
import { getAdminDb } from "@/lib/firebase/admin";
import type { Homework, HwItem } from "@/lib/firebase/types";
import { vnTodayKey } from "@/lib/homework/library";
import { sendPushToUser } from "@/lib/push";
import { getCurrentUser } from "@/lib/supabase/server";
import { packMinutes, packPath } from "./hw-pack";
import type { MyRank, RunPlayer, RunStatus, RunView } from "./review-run";

type Run = NonNullable<Awaited<ReturnType<typeof prisma.vocabReviewRun.findUnique>>>;

/** Giáo viên / admin (theo role trong app_metadata, như các route admin khác). */
export async function requireTeacher(): Promise<{ ok: true; userId: string } | { ok: false; error: string; status: number }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Chưa đăng nhập", status: 401 };
  const role = (user.app_metadata?.role as string) ?? "student";
  if (role !== "admin" && role !== "teacher") return { ok: false, error: "Chỉ giáo viên mới giao ôn tập được", status: 403 };
  return { ok: true, userId: user.id };
}

/** Mã 5 số chưa trùng với cuộc đua nào đang mở. */
export async function taoMa(): Promise<string> {
  for (let i = 0; i < 20; i++) {
    const code = String(randomInt(10000, 100000));
    const trung = await prisma.vocabReviewRun.findFirst({ where: { code, status: { not: "ended" } }, select: { id: true } });
    if (!trung) return code;
  }
  throw new Error("Không tạo được mã phòng, thử lại");
}

function asList<T>(v: unknown): T[] {
  return (Array.isArray(v) ? v : v && typeof v === "object" ? Object.values(v) : []) as T[];
}

/** Thêm một BTVN vào cuối danh sách (giữ dạng mảng như client vẫn ghi). */
export async function themBtvn(path: string, hw: Homework): Promise<void> {
  await getAdminDb()
    .ref(path)
    .transaction((cur: unknown) => [...asList<Homework>(cur).filter((h) => h?.id !== hw.id), hw]);
}

/** BTVN của một lần giao ôn — dựng lại được từ run (để thêm cho HV vào bằng mã). */
export function btvnCuaRun(run: Pick<Run, "id" | "hwId" | "deckId" | "modes" | "learn" | "words" | "createdAt">, deckTitle: string, soThe: number): Homework {
  const item: HwItem = {
    text: `Ôn tập: ${deckTitle}${run.words.length ? ` (${run.words.length} từ khó)` : ""}`,
    link: packPath(run.deckId),
    deckId: run.deckId,
    modes: run.modes,
    minutes: packMinutes(run.words.length || soThe, run.modes.length),
    review: run.id,
    skipLearn: !run.learn,
  };
  if (run.words.length) item.words = run.words;
  return { id: run.hwId, date: vnTodayKey(run.createdAt), title: `Ôn tập: ${deckTitle}`, vocab: [item] };
}

/** Báo HV: chuông trong web + thông báo đẩy mở thẳng bài ôn. */
export async function baoHocVien(codes: string[], hw: Homework, deckId: string): Promise<void> {
  const db = getAdminDb();
  const profiles = await prisma.profile.findMany({ where: { studentCode: { in: codes } }, select: { id: true, studentCode: true } });
  await Promise.allSettled([
    ...codes.map((code) =>
      db.ref(`notifications/${code}/${Date.now()}${randomInt(100, 999)}`).set({
        type: "homework",
        title: "📚 Thầy vừa giao ôn tập!",
        body: hw.title ?? "Ôn tập từ vựng",
        createdAt: new Date().toISOString(),
        read: false,
      }),
    ),
    ...profiles.map((p) =>
      sendPushToUser(p.id, { title: "📚 Thầy vừa giao ôn tập!", body: `${hw.title} — vào làm ngay nhé`, url: packPath(deckId, hw.id) }),
    ),
  ]);
}

/** Lớp (id, tên, mã HV) đọc từ RTDB. */
export async function docLop(): Promise<{ id: string; name: string; members: string[] }[]> {
  const snap = await getAdminDb().ref("classes").get();
  const v = (snap.val() ?? {}) as Record<string, { name?: string; members?: unknown }>;
  return Object.entries(v).map(([id, c]) => ({
    id,
    name: c?.name ?? id,
    members: asList<string>(c?.members).filter((x) => typeof x === "string"),
  }));
}

/** Tên thật của HV (RTDB students/{code}/name), đọc song song theo từng mã. */
export async function tenTheoMa(codes: string[]): Promise<Map<string, string>> {
  const db = getAdminDb();
  const out = new Map<string, string>();
  await Promise.all(
    codes.map(async (code) => {
      const v = (await db.ref(`students/${code}/name`).get()).val();
      if (typeof v === "string" && v.trim()) out.set(code, v.trim());
    }),
  );
  return out;
}

/** Đua có giới hạn thời gian mà đã quá giờ → tự kết thúc. */
export async function tuKetThuc(run: Run): Promise<Run> {
  if (run.status !== "racing" || !run.timeLimitSec || !run.startedAt) return run;
  const het = run.startedAt.getTime() + run.timeLimitSec * 1000;
  if (Date.now() < het) return run;
  return prisma.vocabReviewRun.update({ where: { id: run.id }, data: { status: "ended", endedAt: new Date(het) } });
}

function wrongMap(v: unknown): Record<string, number> {
  return v && typeof v === "object" ? (v as Record<string, number>) : {};
}

/** Bảng theo dõi cho màn chiếu của giáo viên. */
export async function dungView(run: Run): Promise<RunView> {
  const [players, cards] = await Promise.all([
    prisma.vocabReviewPlayer.findMany({ where: { runId: run.id }, orderBy: [{ score: "desc" }, { updatedAt: "asc" }] }),
    prisma.vocabCard.findMany({ where: { deckId: run.deckId }, select: { wordKey: true, word: true, meaningVi: true } }),
  ]);
  const theTu = new Map(cards.map((c) => [c.wordKey, c]));
  const tong = new Map<string, number>();
  const ds: RunPlayer[] = players.map((p) => {
    const w = wrongMap(p.wrong);
    for (const [k, n] of Object.entries(w)) if (n > 0) tong.set(k, (tong.get(k) ?? 0) + 1);
    const goc = run.startedAt && p.joinedAt < run.startedAt ? run.startedAt : p.joinedAt;
    return {
      code: p.studentCode,
      name: p.name,
      score: p.score,
      answered: p.answered,
      correct: p.correct,
      streak: p.streak,
      bestStreak: p.bestStreak,
      progress: p.progress,
      wrongCount: Object.values(w).reduce((a, b) => a + b, 0),
      wrongWords: Object.entries(w)
        .sort((a, b) => b[1] - a[1])
        .map(([k]) => theTu.get(k)?.word ?? k),
      live: p.live,
      finished: !!p.finishedAt,
      seconds: p.finishedAt ? Math.max(0, Math.round((p.finishedAt.getTime() - goc.getTime()) / 1000)) : null,
    };
  });
  const hard = [...tong.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([wordKey, n]) => ({ wordKey, n, word: theTu.get(wordKey)?.word ?? wordKey, meaningVi: theTu.get(wordKey)?.meaningVi ?? null }));
  return {
    id: run.id,
    code: run.code,
    title: run.title,
    deckId: run.deckId,
    status: run.status as RunStatus,
    timeLimitSec: run.timeLimitSec,
    startedAt: run.startedAt?.toISOString() ?? null,
    endedAt: run.endedAt?.toISOString() ?? null,
    invited: run.codes.length,
    players: ds,
    hard,
    modes: run.modes,
    classIds: run.classIds,
    codes: run.codes,
    now: new Date().toISOString(),
  };
}

/** Hạng của một HV trong cuộc đua. */
export async function hangCua(run: Run, userId: string, gained: number): Promise<MyRank | null> {
  const me = await prisma.vocabReviewPlayer.findUnique({ where: { runId_userId: { runId: run.id, userId } } });
  if (!me) return null;
  const [hon, tong, tren] = await Promise.all([
    prisma.vocabReviewPlayer.count({ where: { runId: run.id, score: { gt: me.score } } }),
    prisma.vocabReviewPlayer.count({ where: { runId: run.id } }),
    prisma.vocabReviewPlayer.findFirst({
      where: { runId: run.id, score: { gt: me.score } },
      orderBy: { score: "asc" },
      select: { score: true, name: true },
    }),
  ]);
  return {
    status: run.status as RunStatus,
    rank: hon + 1,
    total: tong,
    score: me.score,
    streak: me.streak,
    gained,
    delta: 0,
    gap: tren ? tren.score - me.score : null,
    aboveName: tren?.name ?? null,
  };
}

/** Tên hiển thị của HV: tên trong hồ sơ, không có thì tên trong RTDB, cuối cùng là mã. */
export async function tenHocVien(userId: string, code: string): Promise<string> {
  const p = await prisma.profile.findUnique({ where: { id: userId }, select: { displayName: true } });
  if (p?.displayName?.trim()) return p.displayName.trim();
  const snap = await getAdminDb().ref(`students/${code}/name`).get();
  const n = snap.val();
  return typeof n === "string" && n.trim() ? n.trim() : code;
}
