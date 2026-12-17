/**
 * Số liệu cho dashboard khu Luyện đề (/skills và /skills/progress).
 * Hàm thuần, không đụng Prisma — nạp dữ liệu ở dashboard-server.ts.
 *
 * - % đúng chỉ tính lượt đã nộp; lượt đang làm chỉ dùng cho thẻ "Làm tiếp".
 * - % theo Part gộp luyện lẻ (P1–4) và partScores của lượt thi trọn đề (P1–7).
 * - Reading chưa có luyện lẻ lưu kết quả ⇒ thẻ Reading lấy từ partScores P5–7.
 * - Ngày tính theo giờ Việt Nam.
 */

export type RunStatus = "in_progress" | "done";
export type RunMode = "real" | "practice";

export interface PartRun {
  skill: "listening" | "reading";
  part: number;
  testSlug: string;
  title: string;
  href: string;
  status: RunStatus;
  /** "real" = Thi thử, "practice" = Luyện tập */
  mode: RunMode;
  correct: number | null;
  gradable: number | null;
  answered: number;
  at: Date;
}

export interface FullRun {
  examSlug: string;
  testNumber: number | null;
  title: string;
  href: string;
  status: RunStatus;
  mode: RunMode;
  correct: number | null;
  gradable: number | null;
  total: number | null;
  listening: number | null;
  reading: number | null;
  partScores: { part: number; correct: number; gradable: number }[] | null;
  /** Các part chọn khi bắt đầu lượt; rỗng = cả đề */
  parts: number[];
  answered: number;
  at: Date;
}

export interface SwSub {
  skill: "speaking" | "writing";
  unit: string;
  testKey: string;
  title: string;
  status: "draft" | "submitted" | "graded";
  band: number | null;
  at: Date;
}

export interface SkillsCatalog {
  listening: Record<1 | 2 | 3 | 4, { slug: string; href: string; questions: number }[]>;
  fullSets: { slug: string; title: string; tests: number }[];
  /** unit → số bộ đề */
  sw: { speaking: Record<string, number>; writing: Record<string, number> };
}

export interface SkillsInput {
  parts: PartRun[];
  fulls: FullRun[];
  subs: SwSub[];
  /** Writing Q1-5: điểm cao nhất mỗi câu (khoá = mã câu) */
  q15Best: Record<string, number>;
  catalog: SkillsCatalog;
  now: Date;
}

export interface PartStat { part: number; pct30: number | null; pctPrev30: number | null; delta: number | null; n: number }
export interface SkillStat { done: number; total: number; pct: number | null; pending: number; band: number | null }
export interface FullTile { n: number; href: string; done: boolean; best: number | null; inProgress: boolean }
export interface FullStrip { slug: string; title: string; total: number; done: number; next: number | null; tests: FullTile[] }
export type Tone = "ok" | "pending";
export interface SwUnit { unit: string; label: string; value: string | null; tone: Tone }

export interface SkillsDashboard {
  kpi: { latestFull: number | null; submitted: number; listeningPct: number | null; swGraded: number };
  resume: { title: string; href: string; answered: number; total: number; at: string } | null;
  /** remaining = số đề của Part đó (P5–7: số đề Full Test) chưa làm */
  suggest: { part: number; pct: number; href: string; remaining: number } | null;
  parts: PartStat[];
  skills: { listening: SkillStat; reading: SkillStat; speaking: SkillStat; writing: SkillStat };
  full: FullStrip[];
  trend: { at: string; total: number; listening: number | null; reading: number | null }[];
  progressKpi: { best: number | null; gain: number | null; activeDays30: number; questions: number };
  heatmap: { day: string; count: number }[];
  /** Mọi unit trong catalog, value null = chưa có bài — chip ở hàng kỹ năng */
  swUnits: { speaking: SwUnit[]; writing: SwUnit[] };
  /** Chỉ unit đã có bài — bảng ở Progress */
  sw: { label: string; value: string; tone: Tone }[];
  recent: { label: string; mode: string; value: string; href: string; tone: Tone }[];
}

/** Số câu mỗi part của đề TOEIC — tổng câu của lượt thi trọn đề đang dở. */
export const PART_Q: Record<number, number> = { 1: 6, 2: 25, 3: 39, 4: 30, 5: 30, 6: 16, 7: 54 };
/** Dưới mức này coi là Part yếu (tô vàng). */
export const WEAK_PCT = 65;
/** Ít câu hơn mức này thì chưa đủ căn cứ gợi ý. */
const MIN_N = 10;
/** Điểm quy đổi thấp nhất (0 câu đúng cả hai phần) — lượt nộp trắng, không coi là điểm. */
const BLANK_TOTAL = 10;
const realTotal = (t: number | null) => (t != null && t > BLANK_TOTAL ? t : null);
const DAY = 86_400_000;
const HEAT_DAYS = 84;
/** Writing Q1-5: một bộ đề = 5 câu */
const Q15_SET_SIZE = 5;

export const vnDay = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });
const pct = (c: number, g: number) => (g > 0 ? Math.round((100 * c) / g) : null);
const fullHref = (slug: string, n: number) => `/skills/full-tests/${slug}/${n}`;
const RECENT = 10;
const modeLabel = (s: RunStatus, m: RunMode) => (s === "in_progress" ? "Đang làm" : m === "real" ? "Thi thử" : "Luyện tập");
const unitLabel = (skill: SwSub["skill"], unit: string) => `${skill === "speaking" ? "Speaking" : "Writing"} ${unit.toUpperCase()}`;

type Score = { part: number; correct: number; gradable: number; at: Date };

/** Mọi điểm theo part từ lượt đã nộp: luyện lẻ + partScores của lượt trọn đề. */
function partScores(parts: PartRun[], fulls: FullRun[]): Score[] {
  const out: Score[] = [];
  for (const r of parts) {
    if (r.status === "done" && r.gradable) out.push({ part: r.part, correct: r.correct ?? 0, gradable: r.gradable, at: r.at });
  }
  for (const f of fulls) {
    if (f.status !== "done") continue;
    for (const s of f.partScores ?? []) if (s.gradable > 0) out.push({ ...s, at: f.at });
  }
  return out;
}

function sum(scores: Score[]) {
  return scores.reduce((a, s) => ({ c: a.c + s.correct, g: a.g + s.gradable }), { c: 0, g: 0 });
}

function swStat(subs: SwSub[], total: number, extraDone = 0): SkillStat {
  const graded = subs.filter((s) => s.status === "graded" && s.band != null).map((s) => s.band!);
  return {
    done: new Set(subs.map((s) => `${s.unit}|${s.testKey}`)).size + extraDone,
    total,
    pct: null,
    pending: subs.filter((s) => s.status === "submitted").length,
    band: graded.length ? Math.round(graded.reduce((a, b) => a + b, 0) / graded.length) : null,
  };
}

function subValue(s: SwSub): { value: string; tone: Tone } {
  if (s.status === "graded") return { value: s.band != null ? String(s.band) : "đã chấm", tone: "ok" };
  if (s.status === "submitted") return { value: "chờ chấm", tone: "pending" };
  return { value: "đã lưu", tone: "ok" };
}

export function buildSkillsDashboard(i: SkillsInput): SkillsDashboard {
  const { parts, fulls, subs, q15Best, catalog, now } = i;
  const nowMs = now.getTime();
  const sumValues = (r: Record<string, number>) => Object.values(r).reduce((a, b) => a + b, 0);

  // ── Theo Part ──
  const scores = partScores(parts, fulls);
  const partStats: PartStat[] = [1, 2, 3, 4, 5, 6, 7].map((p) => {
    const mine = scores.filter((s) => s.part === p);
    const cur = sum(mine.filter((s) => nowMs - s.at.getTime() <= 30 * DAY));
    const prev = sum(mine.filter((s) => { const age = nowMs - s.at.getTime(); return age > 30 * DAY && age <= 60 * DAY; }));
    const pct30 = pct(cur.c, cur.g);
    const pctPrev30 = pct(prev.c, prev.g);
    return { part: p, pct30, pctPrev30, delta: pct30 != null && pctPrev30 != null ? pct30 - pctPrev30 : null, n: cur.g };
  });

  // ── Full Test: các dải 10 ô ──
  const full: FullStrip[] = catalog.fullSets.map((set) => {
    const runs = fulls.filter((f) => f.examSlug === set.slug && f.testNumber != null);
    const tests: FullTile[] = Array.from({ length: set.tests }, (_, k) => {
      const n = k + 1;
      const mine = runs.filter((f) => f.testNumber === n);
      const done = mine.filter((f) => f.status === "done");
      const totals = done.map((f) => realTotal(f.total)).filter((t): t is number => t != null);
      return {
        n,
        href: fullHref(set.slug, n),
        done: done.length > 0,
        best: totals.length ? Math.max(...totals) : null,
        inProgress: mine.some((f) => f.status === "in_progress"),
      };
    });
    const next = tests.find((t) => t.inProgress)?.n ?? tests.find((t) => !t.done)?.n ?? null;
    return { slug: set.slug, title: set.title, total: set.tests, done: tests.filter((t) => t.done).length, next, tests };
  });

  // ── Làm tiếp ──
  type Open = { at: Date; v: NonNullable<SkillsDashboard["resume"]> };
  const open: Open[] = [
    ...parts.filter((r) => r.status === "in_progress").map((r) => {
      const q = catalog.listening[r.part as 1 | 2 | 3 | 4]?.find((t) => t.slug === r.testSlug)?.questions;
      return { at: r.at, v: { title: `P${r.part} · ${r.title}`, href: r.href, answered: r.answered, total: q ?? Math.max(r.answered, 1), at: r.at.toISOString() } };
    }),
    ...fulls.filter((f) => f.status === "in_progress").map((f) => {
      const list = f.parts.length ? f.parts : [1, 2, 3, 4, 5, 6, 7];
      return { at: f.at, v: { title: `Full Test · ${f.title}`, href: f.href, answered: f.answered, total: list.reduce((a, p) => a + (PART_Q[p] ?? 0), 0), at: f.at.toISOString() } };
    }),
  ].sort((a, b) => b.at.getTime() - a.at.getTime());
  const resume = open[0]?.v ?? null;

  // ── Gợi ý: Part yếu nhất có đủ câu ──
  const weakest = partStats
    .filter((p) => p.pct30 != null && p.n >= MIN_N)
    .sort((a, b) => a.pct30! - b.pct30! || a.part - b.part)[0];
  let suggest: SkillsDashboard["suggest"] = null;
  if (weakest) {
    const doneSlugs = new Set(parts.filter((r) => r.status === "done").map((r) => r.testSlug));
    let href: string | null = null;
    let remaining = 0;
    if (weakest.part <= 4) {
      const list = catalog.listening[weakest.part as 1 | 2 | 3 | 4] ?? [];
      const todo = list.filter((t) => !doneSlugs.has(t.slug));
      remaining = todo.length;
      href = (todo[0] ?? list[0])?.href ?? null;
    } else {
      const s = full[0];
      if (s) {
        href = fullHref(s.slug, s.next ?? 1);
        remaining = s.total - s.done;
      }
    }
    if (href) suggest = { part: weakest.part, pct: weakest.pct30!, href, remaining };
  }

  // Writing Q1-5 giờ lưu như bài nộp (theo bộ 5 câu); điểm từng câu tự chấm
  // (subskill_attempts) chỉ là dữ liệu cũ — dùng khi chưa có bài nộp Q1-5 nào.
  const hasQ15Subs = subs.some((s) => s.skill === "writing" && s.unit === "q1-5");
  const q15Count = hasQ15Subs ? 0 : Object.keys(q15Best).length;
  const legacyQ15Sets = Math.ceil(q15Count / Q15_SET_SIZE);

  // ── Kỹ năng ──
  const listeningTotal = ([1, 2, 3, 4] as const).reduce((a, p) => a + catalog.listening[p].length, 0);
  const listeningSlugs = new Set(([1, 2, 3, 4] as const).flatMap((p) => catalog.listening[p].map((t) => t.slug)));
  const lSum = sum(scores.filter((s) => s.part <= 4));
  const rSum = sum(scores.filter((s) => s.part >= 5));
  const listeningPct = pct(lSum.c, lSum.g);
  const readingFulls = new Set(
    fulls
      .filter((f) => f.status === "done" && (f.partScores ?? []).some((s) => s.part >= 5 && s.gradable > 0))
      .map((f) => `${f.examSlug}|${f.testNumber}`),
  );
  const skills: SkillsDashboard["skills"] = {
    listening: {
      done: new Set(parts.filter((r) => r.status === "done" && r.skill === "listening" && listeningSlugs.has(r.testSlug)).map((r) => r.testSlug)).size,
      total: listeningTotal,
      pct: listeningPct,
      pending: 0,
      band: null,
    },
    reading: {
      done: readingFulls.size,
      total: catalog.fullSets.reduce((a, s) => a + s.tests, 0),
      pct: pct(rSum.c, rSum.g),
      pending: 0,
      band: null,
    },
    speaking: swStat(subs.filter((s) => s.skill === "speaking"), sumValues(catalog.sw.speaking)),
    writing: swStat(subs.filter((s) => s.skill === "writing"), sumValues(catalog.sw.writing), legacyQ15Sets),
  };

  // ── Hero ──
  const doneFulls = fulls.filter((f) => f.status === "done").sort((a, b) => a.at.getTime() - b.at.getTime());
  const withTotal = doneFulls.filter((f) => realTotal(f.total) != null);
  const kpi = {
    latestFull: withTotal.length ? withTotal[withTotal.length - 1].total : null,
    submitted: parts.filter((r) => r.status === "done").length + doneFulls.length + subs.filter((s) => s.status !== "draft").length,
    listeningPct,
    swGraded: new Set(subs.filter((s) => s.status === "graded").map((s) => `${s.skill}|${s.unit}|${s.testKey}`)).size,
  };

  // ── Progress ──
  const trend = withTotal.map((f) => ({ at: f.at.toISOString(), total: f.total!, listening: f.listening, reading: f.reading }));
  const best = trend.length ? Math.max(...trend.map((t) => t.total)) : null;
  const gain = trend.length >= 2 && best != null ? best - trend[0].total : null;

  const activity = [...parts.map((r) => r.at), ...fulls.map((f) => f.at), ...subs.map((s) => s.at)];
  const perDay = new Map<string, number>();
  for (const at of activity) perDay.set(vnDay(at), (perDay.get(vnDay(at)) ?? 0) + 1);
  const heatmap = Array.from({ length: HEAT_DAYS }, (_, k) => {
    const day = vnDay(new Date(nowMs - (HEAT_DAYS - 1 - k) * DAY));
    return { day, count: perDay.get(day) ?? 0 };
  });
  const last30 = new Set(heatmap.slice(-30).map((h) => h.day));
  const activeDays30 = [...perDay.keys()].filter((d) => last30.has(d)).length;

  // ── Speaking · Writing theo unit ──
  const units = (skill: SwSub["skill"]): SwUnit[] =>
    Object.keys(catalog.sw[skill]).map((unit) => {
      const label = unitLabel(skill, unit);
      if (skill === "writing" && unit === "q1-5" && q15Count > 0) return { unit, label, value: `${q15Count} câu`, tone: "ok" };
      const mine = subs.filter((s) => s.skill === skill && s.unit === unit).sort((a, b) => b.at.getTime() - a.at.getTime());
      if (!mine.length) return { unit, label, value: null, tone: "ok" };
      return { unit, label, ...subValue(mine.find((s) => s.status === "graded") ?? mine[0]) };
    });

  // ── Gần đây ──
  type Row = SkillsDashboard["recent"][number] & { at: Date };
  const rows: Row[] = [
    ...parts.map((r) => ({
      at: r.at,
      label: `P${r.part} · ${r.title}`,
      mode: modeLabel(r.status, r.mode),
      href: r.href,
      ...(r.status === "done"
        ? { value: `${r.correct ?? 0}/${r.gradable ?? 0}`, tone: "ok" as Tone }
        : { value: `${r.answered}/${catalog.listening[r.part as 1 | 2 | 3 | 4]?.find((t) => t.slug === r.testSlug)?.questions ?? "?"}`, tone: "pending" as Tone }),
    })),
    ...fulls.map((f) => ({
      at: f.at,
      label: `Full Test · ${f.title}`,
      mode: modeLabel(f.status, f.mode),
      href: f.href,
      ...(f.status === "done"
        ? { value: f.total != null ? String(f.total) : `${f.correct ?? 0}/${f.gradable ?? 0}`, tone: "ok" as Tone }
        : { value: `${f.answered} câu`, tone: "pending" as Tone }),
    })),
    ...subs.map((s) => ({
      at: s.at,
      label: s.title,
      mode: s.skill === "speaking" ? "Speaking" : "Writing",
      href: "/journal/submissions",
      ...subValue(s),
    })),
  ];
  const recent = rows
    .sort((a, b) => b.at.getTime() - a.at.getTime())
    .slice(0, RECENT)
    .map(({ label, mode, value, href, tone }) => ({ label, mode, value, href, tone }));

  const questions = parts.filter((r) => r.status === "done").reduce((a, r) => a + (r.gradable ?? 0), 0) + doneFulls.reduce((a, f) => a + (f.gradable ?? 0), 0);
  const swUnits = { speaking: units("speaking"), writing: units("writing") };
  const sw = [...swUnits.speaking, ...swUnits.writing]
    .filter((u): u is SwUnit & { value: string } => u.value != null)
    .map((u) => ({ label: u.label, value: u.value, tone: u.tone }));
  return { kpi, resume, suggest, parts: partStats, skills, full, trend, progressKpi: { best, gain, activeDays30, questions }, heatmap, swUnits, sw, recent };
}
