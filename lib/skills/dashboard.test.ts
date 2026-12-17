import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildSkillsDashboard,
  type FullRun,
  type PartRun,
  type SkillsCatalog,
  type SkillsInput,
  type SwSub,
} from "./dashboard.ts";

const NOW = new Date("2026-12-17T05:00:00Z"); // 12:00 giờ VN
const daysAgo = (d: number) => new Date(NOW.getTime() - d * 86_400_000);

const CATALOG: SkillsCatalog = {
  listening: {
    1: [
      { slug: "p1-a", href: "/skills/listening/part1/1", questions: 6 },
      { slug: "p1-b", href: "/skills/listening/part1/2", questions: 6 },
    ],
    2: [
      { slug: "p2-a", href: "/skills/listening/part2/1", questions: 25 },
      { slug: "p2-b", href: "/skills/listening/part2/2", questions: 25 },
    ],
    3: [{ slug: "p3-a", href: "/skills/listening/part3/1", questions: 39 }],
    4: [],
  },
  fullSets: [{ slug: "est-2026", title: "EST 2026", tests: 10 }],
  sw: { speaking: { "q8-10": 50 }, writing: { "q1-5": 20, q8: 24 } },
};

function input(over: Partial<SkillsInput> = {}): SkillsInput {
  return { parts: [], fulls: [], subs: [], q15Best: {}, catalog: CATALOG, now: NOW, ...over };
}

function part(over: Partial<PartRun>): PartRun {
  return {
    skill: "listening", part: 1, testSlug: "p1-a", title: "Test A", href: "/skills/listening/part1/1",
    status: "done", mode: "practice", correct: 5, gradable: 6, answered: 6, at: daysAgo(1), ...over,
  };
}

function full(over: Partial<FullRun>): FullRun {
  return {
    examSlug: "est-2026", testNumber: 1, title: "Test 1", href: "/skills/full-tests/est-2026/1",
    status: "done", mode: "real", correct: 150, gradable: 200, total: 700, listening: 380, reading: 320,
    partScores: null, parts: [1, 2, 3, 4, 5, 6, 7], answered: 200, at: daysAgo(2), ...over,
  };
}

function sub(over: Partial<SwSub>): SwSub {
  return { skill: "writing", unit: "q8", testKey: "t1", title: "Writing Q8 · Đề 1", status: "graded", band: 150, at: daysAgo(3), ...over };
}

test("empty input: mọi thẻ ở trạng thái trống, không số giả", () => {
  const d = buildSkillsDashboard(input());
  assert.equal(d.kpi.latestFull, null);
  assert.equal(d.kpi.submitted, 0);
  assert.equal(d.kpi.listeningPct, null);
  assert.equal(d.resume, null);
  assert.equal(d.suggest, null);
  assert.equal(d.parts.length, 7);
  for (const p of d.parts) assert.equal(p.pct30, null);
  assert.equal(d.full[0].next, 1);
  assert.equal(d.full[0].tests.length, 10);
  assert.equal(d.trend.length, 0);
  assert.equal(d.progressKpi.best, null);
  assert.equal(d.progressKpi.gain, null);
  assert.equal(d.heatmap.length, 84);
  assert.equal(d.skills.listening.total, 5);
  assert.equal(d.skills.listening.pct, null);
  assert.equal(d.skills.speaking.total, 50);
  assert.equal(d.skills.writing.total, 44);
  assert.equal(d.recent.length, 0);
});

test("resume: lượt dở mới nhất; tổng câu lấy từ catalog / số part của lượt full", () => {
  const d = buildSkillsDashboard(input({
    parts: [part({ status: "in_progress", testSlug: "p3-a", part: 3, correct: null, gradable: null, answered: 18, at: daysAgo(1), title: "CA 5" })],
    fulls: [full({ status: "in_progress", total: null, correct: null, gradable: null, answered: 40, at: daysAgo(3) })],
  }));
  assert.deepEqual(d.resume, { title: "P3 · CA 5", href: "/skills/listening/part1/1", answered: 18, total: 39, at: daysAgo(1).toISOString() });

  const d2 = buildSkillsDashboard(input({
    fulls: [full({ status: "in_progress", total: null, parts: [1, 2], answered: 10 })],
  }));
  assert.equal(d2.resume?.total, 31);
  const d3 = buildSkillsDashboard(input({ fulls: [full({ status: "in_progress", total: null, parts: [] })] }));
  assert.equal(d3.resume?.total, 200);
});

test("parts: gộp luyện part + partScores full; lượt dở không tính; delta so với 30 ngày trước", () => {
  const d = buildSkillsDashboard(input({
    parts: [
      part({ part: 2, testSlug: "p2-a", correct: 15, gradable: 25, at: daysAgo(5) }),
      part({ part: 2, testSlug: "p2-b", correct: null, gradable: null, status: "in_progress", at: daysAgo(1) }),
      part({ part: 2, testSlug: "p2-a", correct: 20, gradable: 25, at: daysAgo(40) }),
    ],
    fulls: [full({ total: null, partScores: [{ part: 2, correct: 15, gradable: 25 }, { part: 7, correct: 30, gradable: 54 }], at: daysAgo(3) })],
  }));
  const p2 = d.parts[1];
  assert.equal(p2.part, 2);
  assert.equal(p2.n, 50);
  assert.equal(p2.pct30, 60);
  assert.equal(p2.pctPrev30, 80);
  assert.equal(p2.delta, -20);
  assert.equal(d.parts[6].pct30, 56);
  assert.equal(d.parts[0].pct30, null);
  assert.equal(d.parts[0].delta, null);
});

test("full thiếu part (total null) không vào trend nhưng vẫn góp phần Part", () => {
  const d = buildSkillsDashboard(input({
    fulls: [
      full({ total: null, partScores: [{ part: 1, correct: 6, gradable: 6 }], at: daysAgo(1) }),
      full({ testNumber: 2, total: 720, at: daysAgo(10) }),
      full({ testNumber: 3, total: 785, at: daysAgo(4) }),
    ],
  }));
  assert.deepEqual(d.trend.map((t) => t.total), [720, 785]);
  assert.equal(d.parts[0].pct30, 100);
  assert.equal(d.kpi.latestFull, 785);
  assert.equal(d.progressKpi.best, 785);
  assert.equal(d.progressKpi.gain, 65);
});

test("skills: listening đếm slug khác nhau có trong catalog; slug lạ vẫn ở recent", () => {
  const d = buildSkillsDashboard(input({
    parts: [
      part({ testSlug: "p1-a", correct: 4, gradable: 6 }),
      part({ testSlug: "p1-a", correct: 6, gradable: 6, at: daysAgo(0.5) }),
      part({ testSlug: "p2-a", part: 2, correct: 20, gradable: 25 }),
      part({ testSlug: "khong-con", part: 2, correct: 10, gradable: 25, title: "Đề cũ", at: daysAgo(0.1) }),
    ],
  }));
  assert.equal(d.skills.listening.done, 2);
  assert.equal(d.skills.listening.pct, Math.round((100 * 40) / 62));
  assert.equal(d.kpi.submitted, 4);
  assert.equal(d.recent[0].label, "P2 · Đề cũ");
  assert.equal(d.recent[0].value, "10/25");
});

test("skills: reading từ partScores P5-7; writing pending + band TB; q1-5 từ q15Best", () => {
  const d = buildSkillsDashboard(input({
    fulls: [full({ partScores: [{ part: 5, correct: 20, gradable: 30 }, { part: 7, correct: 34, gradable: 54 }, { part: 1, correct: 6, gradable: 6 }] })],
    subs: [
      sub({ band: 150 }),
      sub({ testKey: "t2", band: 130, at: daysAgo(2) }),
      sub({ testKey: "t3", status: "submitted", band: null }),
      sub({ skill: "speaking", unit: "q8-10", testKey: "s1", status: "draft", band: null }),
    ],
    q15Best: { a: 80, b: 60 },
  }));
  assert.equal(d.skills.reading.done, 1);
  assert.equal(d.skills.reading.total, 10);
  assert.equal(d.skills.reading.pct, Math.round((100 * 54) / 84));
  assert.equal(d.skills.writing.done, 4); // 3 bộ đề + 2 câu Q1-5 cũ = 1 bộ
  assert.equal(d.skills.writing.pending, 1);
  assert.equal(d.skills.writing.band, 140);
  assert.equal(d.skills.speaking.done, 1);
  assert.equal(d.skills.speaking.band, null);
  assert.equal(d.kpi.submitted, 4); // 1 full + 3 bài writing đã gửi; bài nháp speaking không tính
  const q8 = d.sw.find((s) => s.label === "Writing Q8");
  assert.equal(q8?.value, "130"); // band của bài đã chấm mới nhất
  assert.equal(d.sw.find((s) => s.label === "Speaking Q8-10")?.value, "đã lưu");
  assert.equal(d.sw.find((s) => s.label === "Writing Q1-5")?.value, "2 câu");
});

test("suggest: Part yếu nhất (≥10 câu) → đề chưa làm đầu tiên; P5-7 → full kế tiếp", () => {
  const d = buildSkillsDashboard(input({
    parts: [
      part({ part: 1, testSlug: "p1-a", correct: 6, gradable: 6 }),
      part({ part: 1, testSlug: "p1-b", correct: 6, gradable: 6 }),
      part({ part: 2, testSlug: "p2-a", correct: 12, gradable: 25 }),
    ],
  }));
  assert.deepEqual(d.suggest, { part: 2, pct: 48, href: "/skills/listening/part2/2", remaining: 1 });

  const d2 = buildSkillsDashboard(input({
    fulls: [full({ testNumber: 1, partScores: [{ part: 7, correct: 10, gradable: 54 }, { part: 1, correct: 6, gradable: 6 }] })],
  }));
  assert.deepEqual(d2.suggest, { part: 7, pct: 19, href: "/skills/full-tests/est-2026/2", remaining: 9 });

  // Part 1 chỉ 6 câu < 10 ⇒ không đủ căn cứ
  const d3 = buildSkillsDashboard(input({ parts: [part({ correct: 1, gradable: 6 })] }));
  assert.equal(d3.suggest, null);
});

test("full: best = total cao nhất; next = đề dở, không thì số nhỏ nhất chưa làm", () => {
  const d = buildSkillsDashboard(input({
    fulls: [
      full({ testNumber: 1, total: 700 }),
      full({ testNumber: 1, total: 760, at: daysAgo(1) }),
      full({ testNumber: 2, total: null, partScores: [{ part: 1, correct: 5, gradable: 6 }] }),
      full({ testNumber: 4, status: "in_progress", total: null }),
    ],
  }));
  const s = d.full[0];
  assert.equal(s.tests[0].best, 760);
  assert.equal(s.tests[1].done, true);
  assert.equal(s.tests[1].best, null);
  assert.equal(s.tests[3].inProgress, true);
  assert.equal(s.done, 2);
  assert.equal(s.next, 4);
  const s2 = buildSkillsDashboard(input({ fulls: [full({ testNumber: 1 }), full({ testNumber: 2 })] })).full[0];
  assert.equal(s2.next, 3);
});

test("heatmap + ngày luyện theo giờ VN: 23:30 VN ngày 16 vẫn là ngày 16", () => {
  const d = buildSkillsDashboard(input({
    parts: [part({ at: new Date("2026-12-16T16:30:00Z") }), part({ at: new Date("2026-12-16T17:30:00Z") })],
  }));
  const map = Object.fromEntries(d.heatmap.map((h) => [h.day, h.count]));
  assert.equal(map["2026-12-16"], 1);
  assert.equal(map["2026-12-17"], 1);
  assert.equal(d.heatmap[83].day, "2026-12-17");
  assert.equal(d.progressKpi.activeDays30, 2);
});

test("lượt full nộp trắng (total ≤ 10) không vào trend / ô Full Test / cao nhất", () => {
  const d = buildSkillsDashboard(input({
    fulls: [
      full({ testNumber: 1, total: 540, at: daysAgo(20) }),
      full({ testNumber: 2, total: 745, at: daysAgo(10) }),
      full({ testNumber: 3, total: 10, correct: 0, at: daysAgo(1) }),
    ],
  }));
  assert.deepEqual(d.trend.map((t) => t.total), [540, 745]);
  assert.equal(d.kpi.latestFull, 745);
  assert.equal(d.progressKpi.best, 745);
  assert.equal(d.full[0].tests[2].done, true);
  assert.equal(d.full[0].tests[2].best, null);
});

test("writing q1-5: bài nộp theo bộ đề thắng điểm từng câu cũ; đã chấm không band → 'đã chấm'", () => {
  const d = buildSkillsDashboard(input({
    subs: [
      sub({ unit: "q1-5", testKey: "easy-6", status: "graded", band: null, at: daysAgo(1) }),
      sub({ unit: "q1-5", testKey: "easy-6", status: "submitted", band: null, at: daysAgo(2) }),
      sub({ unit: "q1-5", testKey: "easy-1", status: "graded", band: 70, at: daysAgo(5) }),
    ],
    q15Best: { a: 80, b: 60, c: 70 },
  }));
  assert.equal(d.skills.writing.done, 2);
  assert.equal(d.sw.find((s) => s.label === "Writing Q1-5")?.value, "đã chấm");
});

test("số liệu mockup đầu: bài S/W đã chấm, câu đã làm, đơn vị S/W theo catalog", () => {
  const d = buildSkillsDashboard(input({
    parts: [part({ correct: 5, gradable: 6 }), part({ status: "in_progress", correct: null, gradable: null, at: daysAgo(0.2) })],
    fulls: [full({ gradable: 200 })],
    subs: [sub({ status: "graded", band: 150 }), sub({ testKey: "t2", status: "submitted", band: null })],
  }));
  assert.equal(d.kpi.swGraded, 1);
  assert.equal(d.progressKpi.questions, 206);
  assert.deepEqual(d.swUnits.speaking.map((u) => [u.unit, u.value]), [["q8-10", null]]);
  assert.deepEqual(d.swUnits.writing.map((u) => [u.unit, u.value]), [["q1-5", null], ["q8", "150"]]);
});

test("10 lượt gần nhất kèm chế độ: Thi thử / Luyện tập / Đang làm / Speaking / Writing", () => {
  const parts = Array.from({ length: 12 }, (_, k) => part({ at: daysAgo(10 + k) }));
  const d = buildSkillsDashboard(input({
    parts: [...parts, part({ status: "in_progress", correct: null, gradable: null, answered: 2, at: daysAgo(0.1) })],
    fulls: [full({ at: daysAgo(0.2) })],
    subs: [sub({ skill: "speaking", unit: "q8-10", at: daysAgo(0.3) })],
  }));
  assert.equal(d.recent.length, 10);
  assert.deepEqual(d.recent.slice(0, 4).map((r) => r.mode), ["Đang làm", "Thi thử", "Speaking", "Luyện tập"]);
});

test("Bài S/W đã chấm đếm theo bộ đề khác nhau, nộp lại cùng bộ không cộng dồn", () => {
  const d = buildSkillsDashboard(input({
    subs: [
      sub({ unit: "q1-5", testKey: "easy-6", status: "graded", band: null }),
      sub({ unit: "q1-5", testKey: "easy-6", status: "graded", band: null }),
      sub({ unit: "q1-5", testKey: "easy-1", status: "graded", band: 70 }),
      sub({ unit: "q8", testKey: "t1", status: "submitted", band: null }),
    ],
  }));
  assert.equal(d.kpi.swGraded, 2);
});
