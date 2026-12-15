/**
 * Kiểm buildReadingDashboard() + classifyQuestion() trên dữ liệu giả.
 * Chạy: npx tsx scripts/reading-practice/check-dashboard.ts
 */
import assert from "node:assert/strict";
import { classifyQuestion } from "../../lib/reading/question-kind";
import { buildReadingDashboard, type DashAttempt, type DashPassage } from "../../lib/reading/dashboard";

let failed = 0;
function check(name: string, fn: () => void) {
  try {
    fn();
  } catch (e) {
    failed++;
    console.error(`✗ ${name}\n  ${(e as Error).message}`);
  }
}

// ── classify ────────────────────────────────────────────────────────────────
check("classify", () => {
  assert.equal(classifyQuestion("What is the purpose of the e-mail?"), "main");
  assert.equal(classifyQuestion('The word "fair" in paragraph 1, line 2, is closest in meaning to'), "synonym");
  assert.equal(classifyQuestion("What is NOT mentioned about the hotel?"), "not");
  assert.equal(classifyQuestion("What is most likely true about Ms. Lee?"), "inference");
  assert.equal(classifyQuestion("When will the event begin?"), "detail");
  assert.equal(
    classifyQuestion('In which of the positions marked [1], [2], [3], and [4] does the following sentence best belong?'),
    "insert",
  );
  assert.equal(classifyQuestion("At 10:15, what does Mr. Ito mean when he writes, \"Sure thing\"?"), "inference");
});

// ── dữ liệu giả ────────────────────────────────────────────────────────────
const INF = "What is most likely true about the company?";
const DET = "When will the store open?";
const q = (text: string, correct = "A") => ({ text, correct });

const P: DashPassage[] = [
  { id: "s1", type: "single", category: "A. E-MAIL - LETTER", orderIndex: 1, questions: [q(DET), q(INF)] },
  { id: "s2", type: "single", category: "A. E-MAIL - LETTER", orderIndex: 2, questions: [q(DET), q(DET)] },
  { id: "d1", type: "double", category: null, orderIndex: 1, questions: [q(INF), q(INF), q(INF), q(DET), q(DET)] },
  { id: "t1", type: "triple", category: null, orderIndex: 1, questions: [q(INF), q(DET), q(DET), q(DET), q(DET)] },
];
const NOW = new Date("2026-12-15T05:00:00Z");
const at = (iso: string) => new Date(iso);
const att = (passageId: string, answers: Record<string, string>, score: number, iso: string, dur: number | null = null): DashAttempt => ({
  passageId,
  answers,
  score,
  durationSeconds: dur,
  completedAt: at(iso),
});

check("empty", () => {
  const d = buildReadingDashboard({ passages: P, attempts: [], now: NOW });
  assert.equal(d.doneCount, 0);
  assert.equal(d.totalCount, 4);
  assert.equal(d.avgBest, null);
  assert.equal(d.secPerQ, null);
  assert.equal(d.speed, null);
  assert.equal(d.streak, 0);
  assert.ok(d.kinds.every((k) => k.pct === null));
  assert.equal(d.activity.length, 28);
  assert.ok(d.activity.every((a) => a.count === 0));
  assert.equal(d.activeDays, 0);
  assert.equal(d.next?.passageId, "s1");
  assert.equal(d.retry, null);
});

check("first-try + best", () => {
  const d = buildReadingDashboard({
    passages: P,
    attempts: [
      att("s1", { "0": "A", "1": "B" }, 50, "2026-12-14T03:00:00Z"),
      att("s1", { "0": "A", "1": "A" }, 100, "2026-12-14T03:10:00Z"),
    ],
    now: NOW,
  });
  const inf = d.kinds.find((k) => k.kind === "inference")!;
  assert.equal(inf.answered, 1);
  assert.equal(inf.correct, 0);
  assert.equal(inf.few, true);
  assert.equal(d.best.s1.score, 100);
  assert.equal(d.avgBest, 100);
  assert.equal(d.doneCount, 1);
  assert.equal(d.categories["A. E-MAIL - LETTER"].done, 1);
  assert.equal(d.categories["A. E-MAIL - LETTER"].total, 2);
  assert.equal(d.categories["A. E-MAIL - LETTER"].pct, 50);
});

check("blank", () => {
  const d = buildReadingDashboard({ passages: P, attempts: [att("s1", { "0": "A" }, 50, "2026-12-14T03:00:00Z")], now: NOW });
  const inf = d.kinds.find((k) => k.kind === "inference")!;
  assert.equal(inf.answered, 0);
  assert.equal(inf.pct, null);
});

check("speed-null", () => {
  const d = buildReadingDashboard({ passages: P, attempts: [att("s1", { "0": "A" }, 50, "2026-12-14T03:00:00Z", null)], now: NOW });
  assert.equal(d.speed, null);
  assert.equal(d.secPerQ, null);
  assert.equal(d.best.s1.secPerQ, null);
  const d0 = buildReadingDashboard({ passages: P, attempts: [att("s1", { "0": "A" }, 50, "2026-12-14T03:00:00Z", 0)], now: NOW });
  assert.equal(d0.speed, null);
  // 9s/câu = bấm nộp không đọc → không tính
  const d2 = buildReadingDashboard({ passages: P, attempts: [att("s1", { "0": "A" }, 50, "2026-12-14T03:00:00Z", 18)], now: NOW });
  assert.equal(d2.speed, null);
  assert.equal(d2.best.s1.secPerQ, null);
});

check("speed", () => {
  const d = buildReadingDashboard({
    passages: P,
    attempts: [
      att("s1", { "0": "A", "1": "A" }, 100, "2026-12-14T03:00:00Z", 120),
      att("d1", { "0": "A" }, 20, "2026-12-14T04:00:00Z", 450),
    ],
    now: NOW,
  });
  assert.ok(d.speed);
  assert.equal(d.speed!.byType.single, 60);
  assert.equal(d.speed!.byType.double, 90);
  assert.equal(d.speed!.byType.triple, null);
  assert.equal(d.speed!.overall, 75);
  assert.deepEqual(d.speed!.recent, [60, 90]);
  assert.equal(d.speed!.delta, null);
  assert.equal(d.best.s1.secPerQ, 60);
});

check("next-weak", () => {
  // 5 câu suy luận sai: s1 (1 câu) + t1 (1 câu) + ... dùng d1 chưa làm → phải gợi ý d1 (3 câu suy luận)
  const passages: DashPassage[] = [
    ...P,
    { id: "s3", type: "single", category: "B. NOTICE - MEMO - ARTICLE", orderIndex: 3, questions: [q(INF), q(INF), q(INF)] },
  ];
  const d = buildReadingDashboard({
    passages,
    attempts: [
      att("s1", { "0": "A", "1": "B" }, 50, "2026-12-14T03:00:00Z"),
      att("t1", { "0": "B", "1": "A", "2": "A", "3": "A", "4": "A" }, 80, "2026-12-14T04:00:00Z"),
      att("s3", { "0": "B", "1": "B", "2": "B" }, 0, "2026-12-14T05:00:00Z"),
    ],
    now: NOW,
  });
  assert.equal(d.kinds[0].kind, "inference");
  assert.equal(d.next?.passageId, "d1");
  assert.equal(d.next?.weakKind, "inference");
  assert.equal(d.next?.kindCount, 3);
  assert.equal(d.retry?.passageId, "s3");
});

check("all-done", () => {
  const d = buildReadingDashboard({
    passages: P,
    attempts: [
      att("s1", { "0": "A", "1": "A" }, 100, "2026-12-14T03:00:00Z"),
      att("s2", { "0": "A", "1": "A" }, 100, "2026-12-14T03:00:00Z"),
      att("d1", { "0": "A", "1": "A", "2": "A", "3": "A", "4": "B" }, 80, "2026-12-14T03:00:00Z"),
      att("t1", { "0": "A", "1": "A", "2": "A", "3": "B", "4": "B" }, 60, "2026-12-14T03:00:00Z"),
    ],
    now: NOW,
  });
  assert.equal(d.next?.passageId, "t1");
  assert.equal(d.retry, null);
});

check("orphan", () => {
  const d = buildReadingDashboard({ passages: P, attempts: [att("gone", { "0": "A" }, 100, "2026-12-14T03:00:00Z")], now: NOW });
  assert.equal(d.doneCount, 0);
  assert.equal(d.avgBest, null);
});

check("streak-vn", () => {
  const now = new Date("2026-12-15T01:00:00Z"); // 08:00 VN ngày 15
  const d = buildReadingDashboard({
    passages: P,
    attempts: [
      att("s1", { "0": "A" }, 50, "2026-12-14T18:30:00Z"), // 01:30 VN ngày 15
      att("s2", { "0": "A" }, 50, "2026-12-13T10:00:00Z"), // 17:00 VN ngày 13
      att("s2", { "0": "A" }, 50, "2026-12-14T10:00:00Z"), // 17:00 VN ngày 14
    ],
    now,
  });
  assert.equal(d.streak, 3);
  assert.equal(d.activity[27].count, 1);
  assert.equal(d.activeDays, 3);
});

if (failed) {
  console.error(`\n${failed} case lỗi`);
  process.exit(1);
}
console.log("OK");
