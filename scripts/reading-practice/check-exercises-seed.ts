/**
 * Bài tập tự sinh (quiz từ vựng trước bài, bài tập sau đọc) phải ra GIỐNG HỆT nhau
 * với cùng một bài — server render và trình duyệt hydrate phải khớp, không thì React
 * báo hydration mismatch và thứ tự từ nhảy khi trang vừa tải.
 * Chạy: npx tsx scripts/reading-practice/check-exercises-seed.ts
 */
import assert from "node:assert/strict";
import { getStaticExercises, seededRandom, type RichExplanation } from "../../app/reading-practice/[type]/[id]/exercises";

const rich: RichExplanation[] = Array.from({ length: 4 }, (_, i) => ({
  dan_chung: `Quote ${i}`,
  ham_y: `Giải thích ${i} ↳ <i>'orig ${i}'</i> (a) = <i>'para ${i}'</i> (b)`,
  lien_he: "",
  tu_vung: Array.from({ length: 3 }, (_, j) => ({ tu: `word${i}-${j}`, nghia: `nghĩa ${i}-${j}` })),
  dich_bai: "",
}));
const questions = rich.map((_, i) => ({ text: `Q${i}?`, options: { A: "a", B: "b", C: "c", D: "d" }, correct: "A" }));

// orderIndex không có trong bộ soạn sẵn ⇒ chắc chắn đi nhánh tự sinh
const a = getStaticExercises("single", 99999, questions, rich, "passage-abc");
const b = getStaticExercises("single", 99999, questions, rich, "passage-abc");
assert.ok(a.vocab.length > 0, "phải sinh được quiz từ vựng");
assert.deepEqual(a, b, "cùng một bài phải ra cùng bài tập");

const r1 = seededRandom("x");
const r2 = seededRandom("x");
for (let i = 0; i < 5; i++) {
  const v = r1();
  assert.equal(v, r2());
  assert.ok(v >= 0 && v < 1);
}
assert.notEqual(seededRandom("x")(), seededRandom("y")());

console.log("OK");
