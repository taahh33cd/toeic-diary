/**
 * Dữ liệu cho nhật ký tự học — mọi con số đều tính từ bài đã làm (Postgres),
 * không có gì nhập tay. Chạy ở server.
 *
 * - Năng lực từng Part: % đúng 30 ngày gần nhất (luyện Part + đề full; Part 5
 *   cộng thêm câu ngữ pháp với trọng số một nửa).
 * - Điểm ước tính: đổi % đúng ra số câu đúng của một đề chuẩn rồi tra bảng ETS.
 * - Phút học: ước tính từ thời gian làm từng bài (bài không ghi giờ thì lấy mức
 *   trung bình của dạng bài). Không dùng bộ đếm 120 phút dùng thử vì bộ đó chỉ
 *   chạy ở vài trang và đếm cả lúc để tab không.
 */

import { prisma } from "@/lib/db/prisma";
import { calcEtsScore } from "@/lib/ets-scale";
import { baseUnit, scaleFor, type SubmissionFeedback } from "@/lib/submissions";
import { MISTAKE_CATEGORIES, classifyMistake, normWord, type MistakeCategoryId } from "@/lib/dictation/mistakes";
import { getSubskill } from "@/lib/subskills/registry";
import { TOPICS } from "@/lib/grammar/topics";
import { vnDateKey } from "@/lib/roadmap/vn-date";

const DAY = 86_400_000;

// ── Năng lực từng Part ──────────────────────────────────────────────────────

export const PART_QUESTIONS: Record<number, number> = { 1: 6, 2: 25, 3: 39, 4: 30, 5: 30, 6: 16, 7: 54 };
const PART_RANGE: Record<number, [number, number]> = {
  1: [1, 6], 2: [7, 31], 3: [32, 70], 4: [71, 100], 5: [101, 130], 6: [131, 146], 7: [147, 200],
};
/** Part trả lời dưới nửa số câu = nộp dở, không tính. */
const MIN_ANSWERED = 0.5;
const GRAMMAR_WEIGHT = 0.5;

export type PartRun = { part: number; correct: number; gradable: number; at: Date };
type SwRun = { skill: "speaking" | "writing"; ratio: number; at: Date };

function answeredNumbers(answers: unknown): number[] {
  if (!answers || typeof answers !== "object") return [];
  return Object.entries(answers as Record<string, unknown>)
    .filter(([, v]) => typeof v === "string" && v.trim() !== "")
    .map(([k]) => Number(k))
    .filter(Number.isFinite);
}

export async function loadRuns(userId: string, since: Date) {
  const [fulls, parts, grammar, subs] = await Promise.all([
    prisma.fullTestAttempt.findMany({
      where: { userId, status: "done", completedAt: { gte: since } },
      select: { partScores: true, answers: true, completedAt: true, startedAt: true },
    }),
    prisma.partPracticeAttempt.findMany({
      where: { userId, status: "done", completedAt: { gte: since } },
      select: { part: true, correct: true, gradable: true, answers: true, completedAt: true, startedAt: true },
    }),
    prisma.grammarAttempt.findMany({
      where: { userId, createdAt: { gte: since } },
      select: { isCorrect: true, topicSlug: true, createdAt: true },
    }),
    prisma.skillSubmission.findMany({
      where: { userId, status: "graded", updatedAt: { gte: since } },
      select: { skill: true, unit: true, feedback: true, gradedAt: true, updatedAt: true, submittedAt: true },
    }),
  ]);

  const runs: PartRun[] = [];
  for (const f of fulls) {
    if (!f.completedAt || !Array.isArray(f.partScores)) continue;
    const answered = answeredNumbers(f.answers);
    for (const ps of f.partScores as unknown[]) {
      const { part, correct, gradable } = (ps ?? {}) as Record<string, unknown>;
      const p = Number(part);
      if (!PART_RANGE[p] || typeof correct !== "number" || typeof gradable !== "number" || gradable <= 0) continue;
      const [lo, hi] = PART_RANGE[p];
      if (answered.filter((n) => n >= lo && n <= hi).length < gradable * MIN_ANSWERED) continue;
      runs.push({ part: p, correct, gradable, at: f.completedAt });
    }
  }
  for (const a of parts) {
    if (!PART_RANGE[a.part] || a.correct == null || !a.gradable || !a.completedAt) continue;
    if (answeredNumbers(a.answers).length < a.gradable * MIN_ANSWERED) continue;
    runs.push({ part: a.part, correct: a.correct, gradable: a.gradable, at: a.completedAt });
  }
  for (const g of grammar) {
    runs.push({ part: 5, correct: g.isCorrect ? GRAMMAR_WEIGHT : 0, gradable: GRAMMAR_WEIGHT, at: g.createdAt });
  }

  const sw: SwRun[] = [];
  for (const s of subs) {
    if (s.skill !== "speaking" && s.skill !== "writing") continue;
    const fb = s.feedback as SubmissionFeedback | null;
    const scores = (fb?.items ?? []).map((i) => i.score).filter((x): x is number => typeof x === "number");
    if (!scores.length) continue;
    const scale = scaleFor(s.skill, baseUnit(s.skill, s.unit));
    sw.push({ skill: s.skill, ratio: scores.reduce((a, b) => a + b, 0) / scores.length / scale, at: s.gradedAt ?? s.updatedAt });
  }
  return { runs, sw, fulls, parts, grammar, subs };
}

export type AbilityRow = {
  key: string;
  label: string;
  /** % đúng (0–100) trong 30 ngày, null = chưa có dữ liệu */
  value: number | null;
  /** Chênh so với cùng cửa sổ lùi 7 ngày (điểm %) */
  delta: number | null;
  questions: number;
};

export type Estimate = { total: number; listening: number; reading: number; delta: number | null; questions: number };

export function accuracy(runs: PartRun[], part: number, from: number, to: number) {
  let c = 0, g = 0;
  for (const r of runs) {
    const t = r.at.getTime();
    if (r.part === part && t >= from && t < to) { c += r.correct; g += r.gradable; }
  }
  return { pct: g >= 3 ? (c / g) * 100 : null, gradable: g };
}

function swAccuracy(sw: SwRun[], skill: "speaking" | "writing", from: number, to: number) {
  const xs = sw.filter((s) => s.skill === skill && s.at.getTime() >= from && s.at.getTime() < to);
  return { pct: xs.length ? (xs.reduce((a, s) => a + s.ratio, 0) / xs.length) * 100 : null, n: xs.length };
}

/** Điểm ước tính từ % đúng từng Part; cần mỗi phần (Nghe/Đọc) ≥ 20 câu. */
export function estimateFrom(acc: Record<number, { pct: number | null; gradable: number }>): { total: number; listening: number; reading: number; questions: number } | null {
  const section = (ps: number[]) => {
    const known = ps.filter((p) => acc[p].pct !== null);
    const g = ps.reduce((a, p) => a + acc[p].gradable, 0);
    if (!known.length || g < 20) return null;
    const avg = known.reduce((a, p) => a + (acc[p].pct as number), 0) / known.length;
    return Object.fromEntries(ps.map((p) => [p, Math.round(((acc[p].pct ?? avg) / 100) * PART_QUESTIONS[p])]));
  };
  const l = section([1, 2, 3, 4]);
  const r = section([5, 6, 7]);
  if (!l || !r) return null;
  const s = calcEtsScore(l[1], l[2], l[3], l[4], r[5], r[6], r[7]);
  const questions = [1, 2, 3, 4, 5, 6, 7].reduce((a, p) => a + acc[p].gradable, 0);
  return { total: s.total, listening: s.ls, reading: s.rd, questions: Math.round(questions) };
}

export type Ability = { rows: AbilityRow[]; estimate: Estimate | null; hasData: boolean };

export async function loadAbility(userId: string, now = new Date()): Promise<Ability> {
  const t = now.getTime();
  const { runs, sw } = await loadRuns(userId, new Date(t - 37 * DAY));
  const cur = (p: number) => accuracy(runs, p, t - 30 * DAY, t + 1);
  const prev = (p: number) => accuracy(runs, p, t - 37 * DAY, t - 7 * DAY);

  const rows: AbilityRow[] = [1, 2, 3, 4, 5, 6, 7].map((p) => {
    const c = cur(p), b = prev(p);
    return {
      key: `p${p}`, label: `Part ${p}`,
      value: c.pct === null ? null : Math.round(c.pct),
      delta: c.pct !== null && b.pct !== null ? Math.round(c.pct - b.pct) : null,
      questions: Math.round(c.gradable),
    };
  });
  for (const skill of ["speaking", "writing"] as const) {
    const c = swAccuracy(sw, skill, t - 30 * DAY, t + 1), b = swAccuracy(sw, skill, t - 37 * DAY, t - 7 * DAY);
    rows.push({
      key: skill, label: skill === "speaking" ? "Speaking" : "Writing",
      value: c.pct === null ? null : Math.round(c.pct),
      delta: c.pct !== null && b.pct !== null ? Math.round(c.pct - b.pct) : null,
      questions: c.n,
    });
  }

  const accNow = Object.fromEntries([1, 2, 3, 4, 5, 6, 7].map((p) => [p, cur(p)]));
  const accPrev = Object.fromEntries([1, 2, 3, 4, 5, 6, 7].map((p) => [p, prev(p)]));
  const e = estimateFrom(accNow);
  const ePrev = estimateFrom(accPrev);
  const estimate = e ? { ...e, delta: ePrev ? e.total - ePrev.total : null } : null;
  return { rows, estimate, hasData: rows.some((r) => r.value !== null) };
}

// ── Phút học (ước tính từ bài làm) ──────────────────────────────────────────

export type Family = "listening" | "grammar" | "reading" | "vocab" | "subskill" | "speaking" | "writing";
export const FAMILY_LABEL: Record<Family, string> = {
  listening: "Nghe", grammar: "Ngữ pháp", reading: "Đọc", vocab: "Từ vựng",
  subskill: "Kỹ năng con", speaking: "Speaking", writing: "Writing",
};

export type ActivityEvent = { at: Date; family: Family; seconds: number; correct: number; total: number };

const clampSec = (s: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, Math.round(s)));
const spanSec = (a: Date | null, b: Date | null) => (a && b ? (b.getTime() - a.getTime()) / 1000 : 0);
/** Một ngày tính tối đa 5 tiếng — chặn lượt bỏ dở mở cả ngày. */
const MAX_DAY_SECONDS = 5 * 3600;

export async function loadActivity(userId: string, since: Date): Promise<ActivityEvent[]> {
  const [dict, grammar, reading, parts, fulls, subskills, ipa, xp, subs] = await Promise.all([
    prisma.dictationAttempt.findMany({ where: { userId, createdAt: { gte: since } }, select: { createdAt: true, timeSpentSeconds: true, score: true, total: true } }),
    prisma.grammarAttempt.findMany({ where: { userId, createdAt: { gte: since } }, select: { createdAt: true, isCorrect: true } }),
    prisma.readingAttempt.findMany({ where: { userId, completedAt: { gte: since } }, select: { completedAt: true, durationSeconds: true, score: true, answers: true } }),
    prisma.partPracticeAttempt.findMany({ where: { userId, status: "done", completedAt: { gte: since } }, select: { part: true, startedAt: true, completedAt: true, correct: true, gradable: true } }),
    prisma.fullTestAttempt.findMany({ where: { userId, status: "done", completedAt: { gte: since } }, select: { startedAt: true, completedAt: true, correct: true, gradable: true } }),
    prisma.subskillAttempt.findMany({ where: { userId, itemIdx: null, completedAt: { gte: since } }, select: { completedAt: true, score: true } }),
    prisma.ipaAttempt.findMany({ where: { userId, itemIdx: null, completedAt: { gte: since } }, select: { completedAt: true, score: true } }),
    prisma.xpEvent.findMany({ where: { userId, createdAt: { gte: since }, source: { in: ["vocab_review", "vocab_game"] } }, select: { createdAt: true, source: true } }),
    prisma.skillSubmission.findMany({ where: { userId, submittedAt: { gte: since } }, select: { skill: true, submittedAt: true } }),
  ]);

  const ev: ActivityEvent[] = [];
  for (const d of dict) ev.push({ at: d.createdAt, family: "listening", seconds: clampSec(d.timeSpentSeconds ?? 120, 20, 1200), correct: (d.total * d.score) / 100, total: d.total });
  for (const g of grammar) ev.push({ at: g.createdAt, family: "grammar", seconds: 40, correct: g.isCorrect ? 1 : 0, total: 1 });
  for (const r of reading) {
    const n = r.answers && typeof r.answers === "object" ? Object.keys(r.answers).length || 3 : 3;
    ev.push({ at: r.completedAt, family: "reading", seconds: clampSec(r.durationSeconds ?? 480, 60, 2400), correct: (n * r.score) / 100, total: n });
  }
  for (const p of parts) {
    if (!p.completedAt) continue;
    ev.push({ at: p.completedAt, family: p.part <= 4 ? "listening" : p.part === 5 || p.part === 6 ? "grammar" : "reading", seconds: clampSec(spanSec(p.startedAt, p.completedAt), 60, 3600), correct: p.correct ?? 0, total: p.gradable ?? 0 });
  }
  for (const f of fulls) {
    if (!f.completedAt) continue;
    const sec = clampSec(spanSec(f.startedAt, f.completedAt), 600, 9000);
    const half = { correct: (f.correct ?? 0) / 2, total: (f.gradable ?? 0) / 2 };
    ev.push({ at: f.completedAt, family: "listening", seconds: Math.round(sec / 2), ...half });
    ev.push({ at: f.completedAt, family: "reading", seconds: Math.round(sec / 2), ...half });
  }
  for (const s of [...subskills, ...ipa]) ev.push({ at: s.completedAt, family: "subskill", seconds: 300, correct: s.score / 10, total: 10 });
  for (const x of xp) ev.push({ at: x.createdAt, family: "vocab", seconds: x.source === "vocab_game" ? 120 : 15, correct: 0, total: 0 });
  for (const s of subs) {
    if (!s.submittedAt || (s.skill !== "speaking" && s.skill !== "writing")) continue;
    ev.push({ at: s.submittedAt, family: s.skill, seconds: 600, correct: 0, total: 0 });
  }
  return ev;
}

/** Số giây học theo ngày (giờ VN), mỗi ngày tối đa 5 tiếng. */
export function secondsByDay(ev: ActivityEvent[]): Map<string, number> {
  const m = new Map<string, number>();
  for (const e of ev) {
    const k = vnDateKey(e.at);
    m.set(k, Math.min(MAX_DAY_SECONDS, (m.get(k) ?? 0) + e.seconds));
  }
  return m;
}

// ── Nhật ký lỗi tự ghi ──────────────────────────────────────────────────────

export type ErrorRow = {
  key: string;
  label: string;
  count: number;
  prev: number;
  /** Số lỗi theo 4 tuần, cũ → mới */
  weeks: number[];
  fixLabel: string;
  fixHref: string;
  /** Số câu/chỗ đã làm có thể mắc lỗi này, kỳ này / kỳ trước */
  items: number;
  prevItems: number;
};

/**
 * % thay đổi TỈ LỆ lỗi (lỗi ÷ câu đã làm) so với kỳ trước; âm = ít lỗi hơn.
 * So số lỗi thô thì tuần nào học ít cũng thành "giảm 100%" — nên chỉ tính khi
 * cả hai kỳ đều làm đủ câu.
 */
export function rateChange(r: ErrorRow): number | null {
  if (r.items < 10 || r.prevItems < 10 || r.prev < 3) return null;
  const now = r.count / r.items, before = r.prev / r.prevItems;
  return Math.round((now / before - 1) * 100);
}

export type RecentMistake = { at: Date; source: string; expected: string; given: string; tag: string; href: string };

export type ErrorLog = {
  listening: ErrorRow[];
  grammar: ErrorRow[];
  reading: ErrorRow[];
  vocab: { word: string; lapses: number; wrong: number }[];
  totals: { now: number; prev: number; items: number; prevItems: number };
  recent: RecentMistake[];
};

function weekIndex(at: Date, now: number): number {
  return 3 - Math.floor((now - at.getTime()) / (7 * DAY)); // 0..3, 3 = tuần này
}

function fixOf(id: MistakeCategoryId): { label: string; href: string } {
  const cat = MISTAKE_CATEGORIES.find((c) => c.id === id)!;
  if ("subskill" in cat.fix) {
    const s = getSubskill(cat.fix.subskill);
    return { label: s?.title ?? "Luyện thêm", href: s?.href ?? "/subskills" };
  }
  return { label: cat.fix.title, href: cat.fix.href };
}

export async function loadErrorLog(userId: string, days: number, now = new Date()): Promise<ErrorLog> {
  const t = now.getTime();
  const from = new Date(t - Math.max(days * 2, 28) * DAY);
  const [dict, grammar, parts, reading, vocab] = await Promise.all([
    prisma.dictationAttempt.findMany({
      where: { userId, attemptNo: 1, createdAt: { gte: from } },
      select: { createdAt: true, mistakes: true, total: true, part: true, lessonId: true, lesson: { select: { title: true } } },
      orderBy: { createdAt: "desc" },
    }),
    prisma.grammarAttempt.findMany({ where: { userId, createdAt: { gte: from } }, select: { createdAt: true, isCorrect: true, topicSlug: true, userAnswer: true } }),
    prisma.partPracticeAttempt.findMany({ where: { userId, status: "done", completedAt: { gte: from }, part: { gte: 5 } }, select: { part: true, correct: true, gradable: true, completedAt: true } }),
    prisma.readingAttempt.findMany({ where: { userId, completedAt: { gte: from } }, select: { completedAt: true, score: true, answers: true, passage: { select: { type: true } } } }),
    prisma.vocabProgress.findMany({ where: { userId, OR: [{ lapses: { gt: 0 } }, { wrongCount: { gt: 0 } }] }, orderBy: [{ lapses: "desc" }, { wrongCount: "desc" }], take: 8, select: { word: true, lapses: true, wrongCount: true } }),
  ]);

  const curFrom = t - days * DAY, prevFrom = t - 2 * days * DAY;
  type Acc = { label: string; count: number; prev: number; weeks: number[]; fixLabel: string; fixHref: string; items: number; prevItems: number };
  type Init = () => Omit<Acc, "count" | "prev" | "weeks" | "items" | "prevItems">;
  const get = (map: Map<string, Acc>, key: string, init: Init) => {
    const a = map.get(key) ?? { ...init(), count: 0, prev: 0, weeks: [0, 0, 0, 0], items: 0, prevItems: 0 };
    map.set(key, a);
    return a;
  };
  const bump = (map: Map<string, Acc>, key: string, init: Init, at: Date, n = 1) => {
    const a = get(map, key, init);
    const ts = at.getTime();
    if (ts >= curFrom) a.count += n; else if (ts >= prevFrom) a.prev += n;
    const w = weekIndex(at, t);
    if (w >= 0 && w <= 3) a.weeks[w] += n;
  };
  /** Ghi nhận số câu đã làm (mẫu số của tỉ lệ lỗi). */
  const seen = (map: Map<string, Acc>, key: string, init: Init, at: Date, n: number) => {
    const a = get(map, key, init);
    const ts = at.getTime();
    if (ts >= curFrom) a.items += n; else if (ts >= prevFrom) a.prevItems += n;
  };
  const toRows = (m: Map<string, Acc>): ErrorRow[] =>
    [...m.entries()].map(([key, a]) => ({ key, ...a, count: Math.round(a.count), prev: Math.round(a.prev), weeks: a.weeks.map(Math.round), items: Math.round(a.items), prevItems: Math.round(a.prevItems) }))
      .filter((r) => r.count > 0 || r.prev > 0)
      .sort((a, b) => b.count - a.count);

  // Nghe — lỗi lần thử đầu của chép chính tả
  const lis = new Map<string, Acc>();
  const recent: RecentMistake[] = [];
  let items = 0, prevItemsAll = 0, lisCur = 0, lisPrev = 0;
  for (const d of dict) {
    const ts = d.createdAt.getTime();
    if (ts >= curFrom) { items += d.total; lisCur += d.total; } else if (ts >= prevFrom) { lisPrev += d.total; prevItemsAll += d.total; }
    if (!Array.isArray(d.mistakes)) continue;
    for (const m of d.mistakes as { e?: unknown; g?: unknown }[]) {
      if (typeof m?.e !== "string" || !m.e.trim()) continue;
      const g = typeof m.g === "string" ? m.g : "";
      const id = classifyMistake(m.e, g);
      const cat = MISTAKE_CATEGORIES.find((c) => c.id === id)!;
      bump(lis, id, () => { const f = fixOf(id); return { label: cat.label, fixLabel: f.label, fixHref: f.href }; }, d.createdAt);
      if (recent.length < 4 && d.createdAt.getTime() >= curFrom && normWord(m.e) !== normWord(g)) {
        recent.push({ at: d.createdAt, source: `Chép chính tả · Part ${d.part} · ${d.lesson.title}`, expected: m.e, given: g, tag: cat.label, href: `/dictation` });
      }
    }
  }

  // Mỗi chỗ nghe đều có thể mắc bất kỳ loại lỗi nào → mẫu số chung.
  for (const a of lis.values()) { a.items = lisCur; a.prevItems = lisPrev; }

  // Ngữ pháp — câu sai theo chủ đề
  const gram = new Map<string, Acc>();
  for (const g of grammar) {
    if (g.createdAt.getTime() >= curFrom) items += 1; else if (g.createdAt.getTime() >= prevFrom) prevItemsAll += 1;
    const topic = TOPICS.find((x) => x.slug === g.topicSlug);
    const init: Init = () => ({ label: topic?.name ?? g.topicSlug, fixLabel: "Luyện lại chủ đề", fixHref: `/grammar/${g.topicSlug}` });
    seen(gram, g.topicSlug, init, g.createdAt, 1);
    if (!g.isCorrect) bump(gram, g.topicSlug, init, g.createdAt);
  }

  // Đọc — Part 5–7 luyện đề + đọc hiểu theo dạng đoạn
  const rd = new Map<string, Acc>();
  for (const p of parts) {
    if (!p.completedAt || p.correct == null || !p.gradable) continue;
    if (p.completedAt.getTime() >= curFrom) items += p.gradable; else if (p.completedAt.getTime() >= prevFrom) prevItemsAll += p.gradable;
    const init: Init = () => ({ label: `Part ${p.part} · luyện đề`, fixLabel: "Luyện tiếp", fixHref: `/skills/reading/part${p.part}` });
    seen(rd, `p${p.part}`, init, p.completedAt, p.gradable);
    bump(rd, `p${p.part}`, init, p.completedAt, p.gradable - p.correct);
  }
  const TYPE_LABEL: Record<string, string> = { single: "Đoạn đơn", double: "Đoạn đôi", triple: "Đoạn ba" };
  for (const r of reading) {
    const n = r.answers && typeof r.answers === "object" ? Object.keys(r.answers).length : 0;
    if (!n) continue;
    if (r.completedAt.getTime() >= curFrom) items += n; else if (r.completedAt.getTime() >= prevFrom) prevItemsAll += n;
    const type = r.passage.type;
    const init: Init = () => ({ label: `Part 7 · ${TYPE_LABEL[type] ?? type}`, fixLabel: "Luyện đọc", fixHref: `/reading-practice/${type}` });
    seen(rd, `rp-${type}`, init, r.completedAt, n);
    bump(rd, `rp-${type}`, init, r.completedAt, Math.round(n * (1 - r.score / 100)));
  }

  const listening = toRows(lis), grammarRows = toRows(gram), readingRows = toRows(rd);
  const all = [...listening, ...grammarRows, ...readingRows];
  return {
    listening, grammar: grammarRows, reading: readingRows,
    vocab: vocab.map((v) => ({ word: v.word, lapses: v.lapses, wrong: v.wrongCount })),
    totals: { now: all.reduce((a, r) => a + r.count, 0), prev: all.reduce((a, r) => a + r.prev, 0), items: Math.round(items), prevItems: Math.round(prevItemsAll) },
    recent,
  };
}

// ── Thói quen học ───────────────────────────────────────────────────────────

export type HabitBlock = { label: string; accuracy: number | null; items: number };
export type FamilyShare = { family: Family; label: string; actual: number; recommended: number };

export type Habits = {
  /** 26 tuần × 7 ngày, bắt đầu từ thứ Hai, theo cột tuần */
  heat: { key: string; minutes: number; future: boolean }[];
  weekMinutes: number;
  prevWeekMinutes: number;
  daysPerWeek: number;
  retries: { now: number | null; prev: number | null };
  blocks: HabitBlock[];
  best: HabitBlock | null;
  shares: FamilyShare[];
};

const BLOCKS: { label: string; from: number; to: number }[] = [
  { label: "5–9h", from: 5, to: 9 }, { label: "9–12h", from: 9, to: 12 }, { label: "12–15h", from: 12, to: 15 },
  { label: "15–18h", from: 15, to: 18 }, { label: "18–21h", from: 18, to: 21 }, { label: "21–24h", from: 21, to: 24 },
];

/** Số lần nộp tới khi đạt ≥70 của mỗi bài × level (chép chính tả). */
function avgRetries(rows: { lessonId: string; level: number; score: number; createdAt: Date }[]): number | null {
  const groups = new Map<string, { score: number; at: number }[]>();
  for (const r of rows) {
    const k = `${r.lessonId}:${r.level}`;
    groups.set(k, [...(groups.get(k) ?? []), { score: r.score, at: r.createdAt.getTime() }]);
  }
  const counts: number[] = [];
  for (const list of groups.values()) {
    list.sort((a, b) => a.at - b.at);
    const i = list.findIndex((x) => x.score >= 70);
    if (i >= 0) counts.push(i + 1);
  }
  return counts.length >= 3 ? Math.round((counts.reduce((a, b) => a + b, 0) / counts.length) * 10) / 10 : null;
}

export async function loadHabits(userId: string, ability: Ability, now = new Date()): Promise<Habits> {
  const t = now.getTime();
  const today = vnDateKey(now);
  const todayUtc = Date.parse(`${today}T00:00:00Z`);
  const dow = (new Date(todayUtc).getUTCDay() + 6) % 7; // 0 = thứ Hai
  const firstMonday = todayUtc - (dow + 25 * 7) * DAY;
  const [ev, dict] = await Promise.all([
    loadActivity(userId, new Date(firstMonday - 7 * 3600_000)),
    prisma.dictationAttempt.findMany({
      where: { userId, createdAt: { gte: new Date(t - 120 * DAY) } },
      select: { lessonId: true, level: true, score: true, createdAt: true },
    }),
  ]);
  const byDay = secondsByDay(ev);
  const keyOf = (ms: number) => new Date(ms).toISOString().slice(0, 10);

  const heat = Array.from({ length: 26 * 7 }, (_, i) => {
    const key = keyOf(firstMonday + i * DAY);
    return { key, minutes: Math.round((byDay.get(key) ?? 0) / 60), future: key > today };
  });
  const thisMonday = todayUtc - dow * DAY;
  const sumRange = (from: number, n: number) => Array.from({ length: n }, (_, i) => Math.round((byDay.get(keyOf(from + i * DAY)) ?? 0) / 60)).reduce((a, b) => a + b, 0);
  const weekMinutes = sumRange(thisMonday, dow + 1);
  const prevWeekMinutes = sumRange(thisMonday - 7 * DAY, 7);
  const activeDays8w = Array.from({ length: 56 }, (_, i) => byDay.get(keyOf(thisMonday - 56 * DAY + i * DAY)) ?? 0).filter((s) => s > 0).length;

  const cut = t - 60 * DAY;
  const retries = {
    now: avgRetries(dict.filter((d) => d.createdAt.getTime() >= cut)),
    prev: avgRetries(dict.filter((d) => d.createdAt.getTime() < cut)),
  };

  // Độ chính xác theo khung giờ (giờ VN), 30 ngày
  const recent = ev.filter((e) => e.at.getTime() >= t - 30 * DAY);
  const blocks: HabitBlock[] = BLOCKS.map((b) => {
    let c = 0, n = 0;
    for (const e of recent) {
      if (e.total <= 0) continue;
      const h = (e.at.getUTCHours() + 7) % 24;
      if (h >= b.from && h < b.to) { c += e.correct; n += e.total; }
    }
    return { label: b.label, accuracy: n >= 10 ? Math.round((c / n) * 100) : null, items: Math.round(n) };
  });
  const best = blocks.filter((b) => b.accuracy !== null && b.items >= 20).sort((a, b) => (b.accuracy as number) - (a.accuracy as number))[0] ?? null;

  // Thời gian theo kỹ năng so với mức nên chia theo điểm yếu
  const secBy = new Map<Family, number>();
  for (const e of recent) secBy.set(e.family, (secBy.get(e.family) ?? 0) + e.seconds);
  const totalSec = [...secBy.values()].reduce((a, b) => a + b, 0);
  const acc = (keys: string[]) => {
    const vs = ability.rows.filter((r) => keys.includes(r.key) && r.value !== null).map((r) => r.value as number);
    return vs.length ? vs.reduce((a, b) => a + b, 0) / vs.length : 50;
  };
  const gaps: [Family, number][] = [
    ["listening", Math.max(10, 100 - acc(["p1", "p2", "p3", "p4"]))],
    ["grammar", Math.max(10, 100 - acc(["p5", "p6"]))],
    ["reading", Math.max(10, 100 - acc(["p7"]))],
  ];
  const gapSum = gaps.reduce((a, [, g]) => a + g, 0);
  const rec = new Map<Family, number>(gaps.map(([f, g]) => [f, Math.round((g / gapSum) * 70)]));
  rec.set("vocab", 15);
  rec.set("subskill", 5);
  rec.set("speaking", 5);
  rec.set("writing", 5);
  const families: Family[] = ["listening", "grammar", "reading", "vocab", "subskill", "speaking", "writing"];
  const shares = families
    .map((f) => ({ family: f, label: FAMILY_LABEL[f], actual: totalSec ? Math.round(((secBy.get(f) ?? 0) / totalSec) * 100) : 0, recommended: rec.get(f) ?? 0 }))
    .filter((s) => s.actual > 0 || s.recommended > 0);

  return { heat, weekMinutes, prevWeekMinutes, daysPerWeek: Math.round((activeDays8w / 8) * 10) / 10, retries, blocks, best, shares };
}
