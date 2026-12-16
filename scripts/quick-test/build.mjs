// Dựng bộ 10 câu "Kiểm tra nhanh" từ đề ETS 2024 Test 2 (đủ đáp án, không phải
// đề đầu vào của lộ trình — dùng đề đó sẽ lộ đề đầu vào).
// Part 1 dùng câu 2: ảnh câu 1, 3, 6 của đề này dính watermark bên khác (12/2026).
// Chạy: node scripts/quick-test/build.mjs  →  lib/quick-test/questions.generated.json
import { readFileSync, writeFileSync } from "node:fs";

const SOURCE = "lib/full-tests/data/est-2024-test-2.json";
const PICK = [2, 9, 20, 41, 80, 105, 113, 124, 153, 154];

const test = JSON.parse(readFileSync(SOURCE, "utf8"));
const rows = test.groups.flatMap((g) => g.questions.map((q) => ({ g, q })));

const out = PICK.map((n) => {
  const hit = rows.find((r) => r.q.number === n);
  if (!hit) throw new Error(`Không thấy câu ${n}`);
  const { g, q } = hit;
  if (q.broken || !q.answer || !q.options) throw new Error(`Câu ${n} thiếu dữ liệu`);
  return {
    id: `${test.slug}-${n}`,
    part: q.part,
    audio: g.audio ? `${test.audioBase}/${g.audio}` : null,
    image: g.image ?? null,
    imageWidth: g.imageWidth ?? null,
    /** Part 3/4: cả đoạn có 3 câu, bài kiểm tra chỉ hỏi 1 */
    groupSize: g.questions.length,
    prompt: q.prompt,
    options: q.options,
    showText: q.showText,
    answer: q.answer,
    passage: g.part === 7 ? (g.passages ?? []).map((p) => ({ label: p.label, text: p.text })) : null,
    reasoning: q.explanation?.reasoning ?? null,
  };
});

writeFileSync("lib/quick-test/questions.generated.json", JSON.stringify({ source: test.title, questions: out }, null, 1) + "\n");
console.log(`OK: ${out.length} câu từ ${test.title}`);
