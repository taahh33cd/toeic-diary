/**
 * Số liệu cho dashboard ngữ pháp (/grammar).
 *
 * grammar_attempts ghi TỪNG CÂU. Một lần nộp bài ghi cả lô bằng một createMany
 * nên các dòng cùng (topicSlug, createdAt) là một lượt làm. Lượt làm đề có
 * kind = null; lượt ôn câu sai có kind "retry" | "review" và không được tính
 * vào điểm đề hay xu hướng (chúng chỉ chứa câu đã sai nên kéo điểm xuống giả).
 *
 * Dữ liệu cũ (trước cột kind): lô < 10 câu là ôn câu sai sau khi nộp đề; lô
 * không khớp đề hiện tại là đề trước khi thẻ được xếp lại thứ tự ("đề cũ").
 *
 * Câu bỏ trống (userAnswer "") không tính là sai: không vào ngân hàng câu sai,
 * không vào % đúng. Lượt bỏ trống quá nửa đề không tính là một lần làm đề
 * (câu đã trả lời trong đó vẫn vào ngân hàng câu sai).
 *
 * % đúng và xu hướng của thẻ chỉ lấy LẦN ĐẦU làm mỗi đề: học viên hay nộp lại
 * cùng đề ngay sau đó và được ~100%, tính cả lần đó thì mũi tên luôn đi lên.
 */
import { TOPICS } from "./topics";
import { grammarQuestionIndex } from "./question-index.generated";
import type { TopicConfig } from "./types";

export interface AttemptRow {
  questionId: string;
  topicSlug: string;
  isCorrect: boolean;
  userAnswer: string;
  createdAt: Date;
  kind: string | null;
}

/** Ngưỡng màu giữ đúng như các trang cũ: <50 đỏ, 50–79 vàng, ≥80 xanh. */
export type Level = "none" | "weak" | "mid" | "strong";
export type Trend = "up" | "down" | "flat";

export const LEVEL_LABEL: Record<Level, string> = {
  none: "Chưa làm",
  weak: "Yếu",
  mid: "Cần cải thiện",
  strong: "Vững",
};

export const LEVEL_COLOR: Record<Level, string> = {
  none: "var(--text-muted)",
  weak: "var(--accent-red)",
  mid: "var(--accent-yellow)",
  strong: "var(--accent-green)",
};

/** Chênh từ 5 điểm % trở lên mới tính là lên/xuống. */
const TREND_THRESHOLD = 5;
/** Ít hơn số câu này thì % đúng chưa đủ tin để xếp hạng. */
const MIN_ANSWERED = 5;
/** Lô nhỏ hơn mức này (dữ liệu cũ, không có kind) là ôn câu sai. */
const MIN_TEST_SIZE = 10;

export interface TestCell {
  testNumber: number;
  size: number;
  correctCount: number;
  done: boolean;
}

export interface Session {
  topic: TopicConfig;
  /** null = đề cũ, không khớp đề nào hiện tại */
  testNumber: number | null;
  correct: number;
  /** Số câu có trả lời (không tính bỏ trống) */
  answered: number;
  total: number;
  /** % trên tổng số câu của lượt, giống điểm hiện lúc nộp bài */
  pct: number;
  at: Date;
  /** % lần làm trước của cùng đề, để so tiến bộ */
  prevPct: number | null;
  /** Lần đầu làm đề này */
  firstTry: boolean;
}

export interface TopicInsight {
  topic: TopicConfig;
  tests: TestCell[];
  testsDone: number;
  /** Số lượt làm đề, kể cả làm lại (không tính lượt ôn) */
  sessions: number;
  /** Số đề khác nhau đã nộp — mẫu của % đúng và xu hướng */
  testsTaken: number;
  /** % đúng trên câu có trả lời, lần đầu làm mỗi đề */
  accuracy: number | null;
  /** Tử và mẫu của accuracy (0 nếu thẻ chưa có lượt làm đề) */
  topicCorrect: number;
  topicAnswered: number;
  level: Level;
  trend: Trend | null;
  trendDelta: number | null;
  openWrong: number;
  fixed: number;
  /** Đề đầu tiên chưa làm hết; null nếu đã làm hết */
  nextTest: number | null;
}

export interface GrammarDashboard {
  topics: TopicInsight[];
  /** Mọi lượt làm đề, cũ → mới */
  sessions: Session[];
  /** Mới nhất trước */
  recentSessions: Session[];
  openWrongTotal: number;
  fixedTotal: number;
  /** id câu chưa từng đúng theo thẻ, câu sai gần nhất đứng trước */
  openWrongByTopic: Record<string, string[]>;
}

export function levelOf(pct: number | null): Level {
  if (pct === null) return "none";
  if (pct >= 80) return "strong";
  if (pct >= 50) return "mid";
  return "weak";
}

const pct = (c: number, t: number) => (t > 0 ? Math.round((c / t) * 100) : 0);

interface QuestionSlot {
  slug: string;
  testNumber: number;
  size: number;
}

let slotCache: Map<string, QuestionSlot> | null = null;
let testCache: Map<string, { testNumber: number; ids: string[] }[]> | null = null;

function buildIndex() {
  if (slotCache && testCache) return { slots: slotCache, tests: testCache };
  const slots = new Map<string, QuestionSlot>();
  const tests = new Map<string, { testNumber: number; ids: string[] }[]>();
  for (const topic of TOPICS) {
    const topicQs = grammarQuestionIndex.filter((q) => q.grammar_type === topic.id);
    const list: { testNumber: number; ids: string[] }[] = [];
    let cursor = 0;
    for (let i = 0; i < topic.testSizes.length; i++) {
      const slice = topicQs.slice(cursor, cursor + topic.testSizes[i]);
      if (slice.length === 0) break;
      const ids = slice.map((q) => q.id);
      list.push({ testNumber: i + 1, ids });
      for (const id of ids) slots.set(id, { slug: topic.slug, testNumber: i + 1, size: ids.length });
      cursor += topic.testSizes[i];
    }
    tests.set(topic.slug, list);
  }
  slotCache = slots;
  testCache = tests;
  return { slots, tests };
}

export function buildGrammarDashboard(attempts: AttemptRow[]): GrammarDashboard {
  const { slots, tests } = buildIndex();
  const topicBySlug = new Map(TOPICS.map((t) => [t.slug, t]));

  // ── Câu: đã gặp / từng đúng / đã sửa ────────────────────────────────
  const sorted = [...attempts].sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  const seen = new Set<string>();
  const everCorrect = new Set<string>();
  const wrongBefore = new Set<string>();
  const fixedIds = new Set<string>();
  const lastWrongAt = new Map<string, number>();
  for (const a of sorted) {
    if (a.userAnswer === "") continue; // bỏ trống
    seen.add(a.questionId);
    if (a.isCorrect) {
      everCorrect.add(a.questionId);
      if (wrongBefore.has(a.questionId)) fixedIds.add(a.questionId);
    } else {
      wrongBefore.add(a.questionId);
      lastWrongAt.set(a.questionId, a.createdAt.getTime());
    }
  }

  const openWrongByTopic: Record<string, string[]> = {};
  // Xếp theo thẻ HIỆN TẠI của câu (câu có thể đã chuyển thẻ); câu đã ẩn khỏi
  // bank thì bỏ, không thì đếm "câu sai" lệch với trang Câu sai.
  const topicOf = (id: string) => slots.get(id)?.slug;
  for (const id of seen) {
    if (everCorrect.has(id)) continue;
    const slug = topicOf(id);
    if (!slug) continue;
    (openWrongByTopic[slug] ??= []).push(id);
  }
  for (const ids of Object.values(openWrongByTopic)) {
    ids.sort((a, b) => (lastWrongAt.get(b) ?? 0) - (lastWrongAt.get(a) ?? 0));
  }
  const fixedByTopic: Record<string, number> = {};
  for (const id of fixedIds) {
    const slug = topicOf(id);
    if (!slug) continue;
    fixedByTopic[slug] = (fixedByTopic[slug] ?? 0) + 1;
  }

  // ── Lượt làm đề ─────────────────────────────────────────────────────
  const groups = new Map<string, AttemptRow[]>();
  for (const a of sorted) {
    const key = `${a.topicSlug}|${a.createdAt.getTime()}`;
    const g = groups.get(key);
    if (g) g.push(a);
    else groups.set(key, [a]);
  }

  const sessions: Session[] = [];
  const groupIds = new Map<Session, string>();
  for (const rows of groups.values()) {
    const first = rows[0];
    if (first.kind) continue; // lượt ôn
    const topic = topicBySlug.get(first.topicSlug);
    if (!topic) continue;
    const s0 = slots.get(first.questionId);
    const exact =
      s0 &&
      rows.length === s0.size &&
      rows.every((r) => {
        const s = slots.get(r.questionId);
        return s && s.slug === s0.slug && s.testNumber === s0.testNumber;
      });
    if (!exact && rows.length < MIN_TEST_SIZE) continue; // ôn câu sai kiểu cũ
    const correct = rows.filter((r) => r.isCorrect).length;
    const answered = rows.filter((r) => r.userAnswer !== "").length;
    // Nộp trắng, hoặc bỏ trống quá nửa đề: không coi là một lần làm đề (nếu
    // không, lượt 1/25 câu thành "lần đầu" và lần làm thật thành "làm lại")
    if (answered * 2 < rows.length) continue;
    const session: Session = {
      topic,
      testNumber: exact ? s0!.testNumber : null,
      correct,
      answered,
      total: rows.length,
      pct: pct(correct, rows.length),
      at: first.createdAt,
      prevPct: null,
      firstTry: true,
    };
    sessions.push(session);
    groupIds.set(session, rows.map((r) => r.questionId).sort().join(","));
  }

  // So với lần trước của cùng đề. Đề cũ nhận diện bằng bộ câu.
  const lastOfTest = new Map<string, number>();
  for (const s of sessions) {
    const key =
      s.testNumber !== null
        ? `${s.topic.slug}#${s.testNumber}`
        : `${s.topic.slug}|${groupIds.get(s)!}`;
    const prev = lastOfTest.get(key);
    s.prevPct = prev ?? null;
    s.firstTry = prev === undefined;
    lastOfTest.set(key, s.pct);
  }

  const sessionsByTopic = new Map<string, Session[]>();
  for (const s of sessions) {
    const list = sessionsByTopic.get(s.topic.slug);
    if (list) list.push(s);
    else sessionsByTopic.set(s.topic.slug, [s]);
  }

  // Câu đã làm theo thẻ — dùng khi thẻ chưa có lượt làm đề nào đủ chuẩn
  const allByTopic = new Map<string, { c: number; t: number }>();
  for (const a of attempts) {
    if (a.userAnswer === "") continue;
    const v = allByTopic.get(a.topicSlug) ?? { c: 0, t: 0 };
    v.t++;
    if (a.isCorrect) v.c++;
    allByTopic.set(a.topicSlug, v);
  }

  // ── Theo thẻ ────────────────────────────────────────────────────────
  const topics: TopicInsight[] = TOPICS.map((topic) => {
    const testList = tests.get(topic.slug) ?? [];
    const cells: TestCell[] = testList.map(({ testNumber, ids }) => ({
      testNumber,
      size: ids.length,
      correctCount: ids.filter((id) => everCorrect.has(id)).length,
      done: ids.every((id) => seen.has(id)),
    }));
    const testsDone = cells.filter((c) => c.done).length;
    const nextTest = cells.find((c) => !c.done)?.testNumber ?? null;

    const all = sessionsByTopic.get(topic.slug) ?? [];
    const ss = all.filter((s) => s.firstTry);
    let accuracy: number | null = null;
    let trend: Trend | null = null;
    let trendDelta: number | null = null;
    const topicCorrect = ss.reduce((n, s) => n + s.correct, 0);
    const topicAnswered = ss.reduce((n, s) => n + s.answered, 0);

    if (ss.length > 0 && topicAnswered >= MIN_ANSWERED) {
      accuracy = pct(topicCorrect, topicAnswered);
      if (ss.length >= 2) {
        // 2 đề mới nhất so với các đề trước; ít đề thì 1 so với phần còn lại
        const k = ss.length >= 4 ? 2 : 1;
        const recent = ss.slice(-k);
        const before = ss.slice(0, -k);
        const rp = pct(recent.reduce((n, s) => n + s.correct, 0), recent.reduce((n, s) => n + s.answered, 0));
        const bp = pct(before.reduce((n, s) => n + s.correct, 0), before.reduce((n, s) => n + s.answered, 0));
        trendDelta = rp - bp;
        trend = trendDelta >= TREND_THRESHOLD ? "up" : trendDelta <= -TREND_THRESHOLD ? "down" : "flat";
      }
    } else if (ss.length === 0) {
      const v = allByTopic.get(topic.slug);
      if (v && v.t >= MIN_ANSWERED) accuracy = pct(v.c, v.t);
    }

    return {
      topic,
      tests: cells,
      testsDone,
      sessions: all.length,
      testsTaken: ss.length,
      accuracy,
      topicCorrect,
      topicAnswered,
      level: levelOf(accuracy),
      trend,
      trendDelta,
      openWrong: openWrongByTopic[topic.slug]?.length ?? 0,
      fixed: fixedByTopic[topic.slug] ?? 0,
      nextTest,
    };
  });

  return {
    topics,
    sessions,
    recentSessions: sessions.slice(-5).reverse(),
    openWrongTotal: Object.values(openWrongByTopic).reduce((n, ids) => n + ids.length, 0),
    fixedTotal: fixedIds.size,
    openWrongByTopic,
  };
}

/** Thẻ nên ôn trước: dưới 80%, % đúng thấp nhất, nhiều câu sai tồn hơn đứng trước. */
export function pickFocusTopics(topics: TopicInsight[], n = 3): TopicInsight[] {
  return topics
    .filter((t) => t.level === "weak" || t.level === "mid")
    .sort((a, b) => a.accuracy! - b.accuracy! || b.openWrong - a.openWrong)
    .slice(0, n);
}
