/**
 * Số liệu cho dashboard /reading-practice. Hàm thuần, không đụng Prisma.
 *
 * - `answers` lưu {"0":"B","1":"C"}: chỉ số = vị trí câu theo orderIndex tăng
 *   dần. Câu không có key là bỏ trống, không tính vào % theo dạng.
 * - % theo dạng câu và theo loại văn bản chỉ lấy LẦN ĐẦU làm mỗi bài: học
 *   viên hay làm lại ngay và được ~100%, tính cả thì số bị đẩy lên giả.
 * - Điểm ô bài và "điểm TB" dùng lần tốt nhất, như trang Tiến độ.
 * - Tốc độ chỉ tính lượt có durationSeconds (cột thêm từ 2026-09-28) và từ
 *   MIN_SEC_PER_Q giây/câu trở lên.
 * - Ngày tính theo giờ Việt Nam.
 */
import { classifyQuestion, KIND_HINT, KIND_LABEL, type QuestionKind } from "./question-kind";

export type PassageType = "single" | "double" | "triple";
export const PASSAGE_TYPES: PassageType[] = ["single", "double", "triple"];

export interface DashPassage {
  id: string;
  type: string;
  category: string | null;
  orderIndex: number;
  /** Đã sắp theo orderIndex tăng dần */
  questions: { text: string; correct: string }[];
}

export interface DashAttempt {
  passageId: string;
  score: number;
  answers: unknown;
  durationSeconds: number | null;
  completedAt: Date;
}

export interface KindStat {
  kind: QuestionKind;
  label: string;
  hint: string;
  answered: number;
  correct: number;
  pct: number | null;
  /** Dưới MIN_KIND câu: chưa đủ tin */
  few: boolean;
}

export interface PassageRef {
  passageId: string;
  type: string;
  category: string | null;
  orderIndex: number;
}

export interface ReadingDashboard {
  streak: number;
  doneCount: number;
  totalCount: number;
  avgBest: number | null;
  secPerQ: number | null;
  best: Record<string, { score: number; secPerQ: number | null }>;
  speed: null | {
    overall: number;
    byType: Record<PassageType, number | null>;
    /** Tối đa 10 lượt có giờ gần nhất, cũ → mới */
    recent: number[];
    /** TB 10 gần nhất − TB 10 trước đó; âm = nhanh hơn. null khi lượt trước < 3 */
    delta: number | null;
  };
  /** Có dữ liệu xếp % tăng dần (yếu nhất trước); chưa có dữ liệu ở cuối */
  kinds: KindStat[];
  /** key = category với bài đơn, = type với đôi/ba */
  categories: Record<string, { done: number; total: number; pct: number | null }>;
  activity: { key: string; count: number }[];
  activeDays: number;
  next: (PassageRef & { questionCount: number; reason: string; weakKind: QuestionKind | null; kindCount: number }) | null;
  retry: (PassageRef & { score: number }) | null;
}

export const TARGET_SEC_PER_Q = 60;
const MIN_KIND = 5;
/** Dưới mức này là bấm nộp chứ không đọc (gặp thật: 1–9s/câu) — không tính vào tốc độ */
const MIN_SEC_PER_Q = 10;
const WEAK_PCT = 80;
const TYPE_RANK: Record<string, number> = { single: 0, double: 1, triple: 2 };

export const vnDay = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });
const pctOf = (a: number, b: number) => (b > 0 ? Math.round((a / b) * 100) : null);
const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
export const categoryKey = (p: { type: string; category: string | null }) => (p.type === "single" ? p.category ?? "Khác" : p.type);

function answerAt(answers: unknown, i: number): string | null {
  if (!answers || typeof answers !== "object") return null;
  const v = (answers as Record<string, unknown>)[String(i)];
  return typeof v === "string" && v ? v : null;
}

function calcStreak(days: Set<string>, now: Date): number {
  const today = vnDay(now);
  const yesterday = vnDay(new Date(now.getTime() - 86_400_000));
  let cursor = days.has(today) ? now : days.has(yesterday) ? new Date(now.getTime() - 86_400_000) : null;
  let streak = 0;
  while (cursor && days.has(vnDay(cursor))) {
    streak++;
    cursor = new Date(cursor.getTime() - 86_400_000);
  }
  return streak;
}

const byOrder = (a: DashPassage, b: DashPassage) =>
  (TYPE_RANK[a.type] ?? 9) - (TYPE_RANK[b.type] ?? 9) || a.orderIndex - b.orderIndex;

const ref = (p: DashPassage): PassageRef => ({ passageId: p.id, type: p.type, category: p.category, orderIndex: p.orderIndex });

export function buildReadingDashboard({
  passages,
  attempts,
  now = new Date(),
}: {
  passages: DashPassage[];
  attempts: DashAttempt[];
  now?: Date;
}): ReadingDashboard {
  const byId = new Map(passages.map((p) => [p.id, p]));
  const valid = attempts
    .filter((a) => byId.has(a.passageId))
    .sort((a, b) => a.completedAt.getTime() - b.completedAt.getTime());

  // Lần tốt nhất + tốc độ tốt nhất mỗi bài
  const best: ReadingDashboard["best"] = {};
  const first = new Map<string, DashAttempt>();
  const timed: { type: string; sec: number }[] = [];
  for (const a of valid) {
    const p = byId.get(a.passageId)!;
    if (!first.has(a.passageId)) first.set(a.passageId, a);
    const raw = a.durationSeconds && a.durationSeconds > 0 && p.questions.length > 0 ? a.durationSeconds / p.questions.length : null;
    const sec = raw !== null && raw >= MIN_SEC_PER_Q ? raw : null;
    if (sec !== null) timed.push({ type: p.type, sec });
    const cur = best[a.passageId];
    if (!cur) best[a.passageId] = { score: a.score, secPerQ: sec === null ? null : Math.round(sec) };
    else {
      if (a.score > cur.score) cur.score = a.score;
      if (sec !== null && (cur.secPerQ === null || sec < cur.secPerQ)) cur.secPerQ = Math.round(sec);
    }
  }

  // Dạng câu + loại văn bản, chỉ lần đầu
  const kindAcc = new Map<QuestionKind, { answered: number; correct: number }>();
  const catAcc = new Map<string, { answered: number; correct: number }>();
  for (const [pid, a] of first) {
    const p = byId.get(pid)!;
    const ck = categoryKey(p);
    p.questions.forEach((q, i) => {
      const ans = answerAt(a.answers, i);
      if (ans === null) return;
      const ok = ans === q.correct ? 1 : 0;
      const k = classifyQuestion(q.text);
      const ka = kindAcc.get(k) ?? { answered: 0, correct: 0 };
      ka.answered++;
      ka.correct += ok;
      kindAcc.set(k, ka);
      const ca = catAcc.get(ck) ?? { answered: 0, correct: 0 };
      ca.answered++;
      ca.correct += ok;
      catAcc.set(ck, ca);
    });
  }
  const kinds: KindStat[] = (Object.keys(KIND_LABEL) as QuestionKind[])
    .map((kind) => {
      const { answered, correct } = kindAcc.get(kind) ?? { answered: 0, correct: 0 };
      return { kind, label: KIND_LABEL[kind], hint: KIND_HINT[kind], answered, correct, pct: pctOf(correct, answered), few: answered > 0 && answered < MIN_KIND };
    })
    .sort((a, b) => (a.pct === null ? 1 : 0) - (b.pct === null ? 1 : 0) || (a.pct ?? 0) - (b.pct ?? 0) || b.answered - a.answered);

  const categories: ReadingDashboard["categories"] = {};
  for (const p of passages) {
    const ck = categoryKey(p);
    const c = (categories[ck] ??= { done: 0, total: 0, pct: null });
    c.total++;
    if (best[p.id]) c.done++;
  }
  for (const [ck, { answered, correct }] of catAcc) if (categories[ck]) categories[ck].pct = pctOf(correct, answered);

  // Tốc độ
  let speed: ReadingDashboard["speed"] = null;
  if (timed.length > 0) {
    const byType = {} as Record<PassageType, number | null>;
    for (const t of PASSAGE_TYPES) {
      const v = avg(timed.filter((x) => x.type === t).map((x) => x.sec));
      byType[t] = v === null ? null : Math.round(v);
    }
    const recentRaw = timed.slice(-10).map((x) => x.sec);
    const prevRaw = timed.slice(-20, -10).map((x) => x.sec);
    speed = {
      overall: Math.round(avg(timed.map((x) => x.sec))!),
      byType,
      recent: recentRaw.map(Math.round),
      delta: prevRaw.length >= 3 ? Math.round(avg(recentRaw)! - avg(prevRaw)!) : null,
    };
  }

  // Hoạt động + streak
  const dayCount: Record<string, number> = {};
  for (const a of valid) {
    const k = vnDay(a.completedAt);
    dayCount[k] = (dayCount[k] ?? 0) + 1;
  }
  const activity = Array.from({ length: 28 }, (_, i) => {
    const key = vnDay(new Date(now.getTime() - (27 - i) * 86_400_000));
    return { key, count: dayCount[key] ?? 0 };
  });

  // Gợi ý
  const ordered = [...passages].sort(byOrder);
  const notDone = ordered.filter((p) => !best[p.id]);
  const weak = kinds.find((k) => k.pct !== null && k.answered >= MIN_KIND && k.pct < WEAK_PCT) ?? null;
  let next: ReadingDashboard["next"] = null;
  const countKind = (p: DashPassage, k: QuestionKind) => p.questions.filter((q) => classifyQuestion(q.text) === k).length;
  if (valid.length === 0 && ordered.length > 0) {
    const p = ordered[0];
    next = { ...ref(p), questionCount: p.questions.length, reason: "Bắt đầu từ bài ngắn nhất của Part 7.", weakKind: null, kindCount: 0 };
  } else if (notDone.length > 0) {
    let pick = notDone[0];
    let kindCount = 0;
    if (weak) {
      for (const p of notDone) {
        const n = countKind(p, weak.kind);
        if (n > kindCount) {
          kindCount = n;
          pick = p;
        }
      }
    }
    next =
      weak && kindCount > 0
        ? {
            ...ref(pick),
            questionCount: pick.questions.length,
            reason: `${weak.label} là dạng bạn sai nhiều nhất (${weak.pct}%) — bài này có ${kindCount} câu dạng đó.`,
            weakKind: weak.kind,
            kindCount,
          }
        : { ...ref(pick), questionCount: pick.questions.length, reason: "Bài tiếp theo bạn chưa đọc.", weakKind: null, kindCount: 0 };
  } else if (ordered.length > 0) {
    const p = [...ordered].sort((a, b) => best[a.id].score - best[b.id].score)[0];
    next = { ...ref(p), questionCount: p.questions.length, reason: "Bạn đã đọc hết — làm lại bài điểm thấp nhất.", weakKind: null, kindCount: 0 };
  }

  const low = ordered.filter((p) => best[p.id] && best[p.id].score < 50).sort((a, b) => best[a.id].score - best[b.id].score)[0];
  const retry = low && low.id !== next?.passageId ? { ...ref(low), score: best[low.id].score } : null;

  const bestScores = Object.values(best).map((b) => b.score);
  const avgBest = avg(bestScores);
  return {
    streak: calcStreak(new Set(Object.keys(dayCount)), now),
    doneCount: bestScores.length,
    totalCount: passages.length,
    avgBest: avgBest === null ? null : Math.round(avgBest),
    secPerQ: speed?.overall ?? null,
    best,
    speed,
    kinds,
    categories,
    activity,
    activeDays: activity.filter((a) => a.count > 0).length,
    next,
    retry,
  };
}
