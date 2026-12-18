import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanTags, facetsFromTitle, naturalCompare, tagsFrom } from "./deck-facets.ts";

test("facetsFromTitle: đọc nguồn, test, Nghe/Đọc từ tên", () => {
  assert.deepEqual(facetsFromTitle("TEST 7 - ETS 2024 (LC) - P1", 1), { src: "ETS 2024", test: 7, skill: "LC" });
  assert.deepEqual(facetsFromTitle("TEST 10 - ETS 2026 (RC) - P2", 6), { src: "ETS 2026", test: 10, skill: "RC" });
  assert.deepEqual(facetsFromTitle("Test 3 – ETS-2026 rc", null), { src: "ETS 2026", test: 3, skill: "RC" });
});

test("facetsFromTitle: bộ chủ đề → Khác, Nghe/Đọc suy từ Part", () => {
  assert.deepEqual(facetsFromTitle("PART 7 - ĐOẠN ĐƠN - QUẢNG CÁO", 7), { src: "Khác", test: null, skill: "RC" });
  assert.deepEqual(facetsFromTitle("Từ vựng Part 2", 2), { src: "Khác", test: null, skill: "LC" });
  assert.deepEqual(facetsFromTitle("Bộ mới chưa đặt tên", null), { src: "Khác", test: null, skill: null });
});

test("tagsFrom / cleanTags: bỏ trùng, cắt gọn", () => {
  assert.deepEqual(tagsFrom({ tags: [" Chủ đề ", "chủ đề", "Part  7", 3] }), ["Chủ đề", "Part 7"]);
  assert.deepEqual(tagsFrom(null), []);
  assert.equal(cleanTags(Array.from({ length: 20 }, (_, i) => `t${i}`)).length, 12);
});

test("naturalCompare: Test 2 trước Test 10", () => {
  const ds = ["TEST 10 - ETS 2026", "TEST 2 - ETS 2026", "TEST 1 - ETS 2026"].sort(naturalCompare);
  assert.deepEqual(ds, ["TEST 1 - ETS 2026", "TEST 2 - ETS 2026", "TEST 10 - ETS 2026"]);
});
