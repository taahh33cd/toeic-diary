/**
 * Kiểm logic set Reading (chọn bài, kiểm URL, chấm).
 * Chạy: npx tsx scripts/reading-practice/check-sets.ts
 */
import assert from "node:assert/strict";
import { gradeSet, isSetLevel, LEVELS, pickSet, validateSet } from "../../lib/reading/sets";

let failed = 0;
function check(name: string, fn: () => void) {
  try {
    fn();
  } catch (e) {
    failed++;
    console.error(`✗ ${name}\n  ${(e as Error).message}`);
  }
}

const mk = (type: string, n: number, q: number) => Array.from({ length: n }, (_, i) => ({ id: `${type[0]}${i + 1}`, type, questionCount: q }));
const POOL = [...mk("single", 12, 3), ...mk("double", 3, 5), ...mk("triple", 4, 5)];
const typeOf = (id: string) => POOL.find((p) => p.id === id)!.type;
let seed = 7;
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

check("levels", () => {
  assert.deepEqual(LEVELS.warmup.counts, { single: 3, double: 0, triple: 0 });
  assert.deepEqual(LEVELS.half.counts, { single: 5, double: 1, triple: 1 });
  assert.deepEqual(LEVELS.full.counts, { single: 10, double: 2, triple: 3 });
});

check("is-level", () => {
  assert.ok(isSetLevel("warmup") && isSetLevel("half") && isSetLevel("full"));
  for (const bad of ["constructor", "toString", "__proto__", "", "WARMUP"]) assert.ok(!isSetLevel(bad), bad);
});

check("pick-prefers-new", () => {
  const done = new Set(["s1", "s2", "s3", "s4", "s5", "s6", "d1"]);
  const ids = pickSet("half", POOL, done, rand);
  assert.equal(ids.length, 7);
  assert.ok(ids.filter((i) => typeOf(i) === "single").every((i) => !done.has(i)), "single phải là bài mới");
  assert.ok(!ids.includes("d1"), "double phải là bài mới");
  assert.equal(new Set(ids).size, ids.length);
});

check("pick-order", () => {
  const ids = pickSet("full", POOL, new Set(), rand);
  const types = ids.map(typeOf);
  assert.deepEqual(types, [...Array(10).fill("single"), "double", "double", "triple", "triple", "triple"]);
});

check("pick-fallback", () => {
  const done = new Set(POOL.filter((p) => p.type === "single").slice(0, 10).map((p) => p.id)); // còn 2 single mới
  const ids = pickSet("half", POOL, done, rand);
  const singles = ids.filter((i) => typeOf(i) === "single");
  assert.equal(singles.length, 5);
  assert.ok(singles.includes("s11") && singles.includes("s12"), "phải lấy hết bài mới trước");
});

check("pick-short", () => {
  const small = [...mk("single", 2, 3), ...mk("triple", 1, 5)];
  const ids = pickSet("half", small, new Set(), rand);
  assert.equal(ids.length, 3);
  assert.ok(validateSet("half", ids, small));
});

check("validate", () => {
  const ids = pickSet("half", POOL, new Set(), rand);
  assert.ok(validateSet("half", ids, POOL));
  assert.ok(!validateSet("half", [...ids.slice(0, 6), ids[0]], POOL), "lặp");
  assert.ok(!validateSet("warmup", ids, POOL), "sai mức");
  assert.ok(!validateSet("half", [...ids.slice(0, 6), "zzz"], POOL), "id lạ");
  assert.ok(!validateSet("half", [ids[5], ...ids.slice(0, 5), ids[6]], POOL), "sai thứ tự loại");
  assert.ok(!validateSet("half", ids.slice(0, 4), POOL), "thiếu bài khi kho còn đủ");
  assert.ok(!validateSet("half", [], POOL), "rỗng");
});

check("grade", () => {
  const r = gradeSet(
    [
      { id: "a", questions: [{ correct: "A" }, { correct: "B" }] },
      { id: "b", questions: [{ correct: "C" }, { correct: "D" }, { correct: "A" }] },
    ],
    { a: { "0": "A", "1": "C" }, b: { "0": "C", "1": "D", "2": "A" } },
  );
  assert.equal(r.correct, 4);
  assert.equal(r.total, 5);
  assert.deepEqual(r.perPassage[0], { passageId: "a", correct: 1, total: 2, answered: 2, score: 50 });
  assert.deepEqual(r.perPassage[1], { passageId: "b", correct: 3, total: 3, answered: 3, score: 100 });
});

check("grade-empty", () => {
  const r = gradeSet([{ id: "a", questions: [{ correct: "A" }, { correct: "B" }] }], {});
  assert.equal(r.correct, 0);
  assert.equal(r.total, 2);
  assert.equal(r.perPassage[0].answered, 0);
  // dữ liệu rác không làm sập
  const r2 = gradeSet([{ id: "a", questions: [{ correct: "A" }] }], { a: { "0": 5 as unknown as string } });
  assert.equal(r2.perPassage[0].answered, 0);
});

if (failed) {
  console.error(`\n${failed} case lỗi`);
  process.exit(1);
}
console.log("OK");
