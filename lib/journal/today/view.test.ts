import { test } from "node:test";
import assert from "node:assert/strict";
import { abilityTone, fmtMinutes, latestScore, rateChange, partPracticeHref, pointsPerDay, trackPct, weakestRow } from "./view.ts";

test("abilityTone theo ngưỡng 75 / 60", () => {
  assert.equal(abilityTone(75), "good");
  assert.equal(abilityTone(74), "warn");
  assert.equal(abilityTone(60), "warn");
  assert.equal(abilityTone(59), "bad");
  assert.equal(abilityTone(null), "none");
});

test("trackPct kẹp trong 0–100", () => {
  assert.equal(trackPct(615, 450, 750), 55);
  assert.equal(trackPct(800, 450, 750), 100);
  assert.equal(trackPct(300, 450, 750), 0);
  assert.equal(trackPct(null, 450, 750), 0);
  assert.equal(trackPct(500, 750, 750), 0);
});

test("pointsPerDay", () => {
  assert.equal(pointsPerDay(615, 750, 48), "2,8");
  assert.equal(pointsPerDay(760, 750, 10), null);
  assert.equal(pointsPerDay(615, 750, 0), null);
  assert.equal(pointsPerDay(null, 750, 10), null);
});

test("latestScore chọn ngày mới nhất và so với lần liền trước", () => {
  const r = latestScore([
    { score: 500, date: "2026-10-01" },
    { score: 615, date: "2026-12-12", l: 320, r: 295 },
    { score: 560, date: "2026-11-20" },
  ]);
  assert.deepEqual(r, { score: 615, date: "2026-12-12", l: 320, r: 295, delta: 55 });
  assert.deepEqual(latestScore([{ score: 400, date: "2026-01-01" }]), { score: 400, date: "2026-01-01", delta: null });
  assert.equal(latestScore([]), null);
});

test("weakestRow bỏ qua dòng chưa có dữ liệu", () => {
  const rows = [{ k: "a", value: null }, { k: "b", value: 70 }, { k: "c", value: 56 }];
  assert.equal(weakestRow(rows)?.k, "c");
  assert.equal(weakestRow([{ value: null }]), null);
});

test("partPracticeHref", () => {
  assert.equal(partPracticeHref("p2"), "/skills/listening/part2");
  assert.equal(partPracticeHref("p5"), "/skills/reading/part5");
  assert.equal(partPracticeHref("speaking"), "/skills");
});

test("fmtMinutes", () => {
  assert.equal(fmtMinutes(200), "3h20");
  assert.equal(fmtMinutes(40), "40 phút");
});

test("rateChange chỉ tính khi cả hai kỳ đủ câu", () => {
  assert.equal(rateChange({ count: 9, prev: 10, items: 100, prevItems: 94 }), -15);
  assert.equal(rateChange({ count: 9, prev: 2, items: 100, prevItems: 100 }), null);
  assert.equal(rateChange({ count: 9, prev: 10, items: 5, prevItems: 100 }), null);
});
