import { test } from "node:test";
import assert from "node:assert/strict";
import { EN_PREVIEW, EN_READY, effectiveLocale, fmtDate, parseLocale, switchAvailable, tFor } from "./locale.ts";

test("parseLocale: chỉ 'en' là EN, còn lại VI", () => {
  assert.equal(parseLocale("en"), "en");
  for (const v of ["vi", "fr", "", "EN", null, undefined]) assert.equal(parseLocale(v), "vi");
});

test("effectiveLocale: khu chưa sẵn sàng luôn VI; xem trước chỉ mở khu đang chờ duyệt", () => {
  assert.equal(effectiveLocale("vi", "journal", true), "vi");
  // grammar chưa dịch: kể cả xem trước vẫn VI
  assert.equal(effectiveLocale("en", "grammar", true), "vi");
  for (const a of EN_READY) assert.equal(effectiveLocale("en", a), "en");
  for (const a of EN_PREVIEW) {
    assert.equal(effectiveLocale("en", a, true), "en");
    if (!EN_READY.includes(a)) assert.equal(effectiveLocale("en", a, false), "vi");
  }
});

test("switchAvailable: ẩn công tắc khi chưa có khu nào bật (trừ xem trước)", () => {
  assert.equal(switchAvailable(false), EN_READY.length > 0);
  assert.equal(switchAvailable(true), EN_READY.length > 0 || EN_PREVIEW.length > 0);
});

test("tFor chọn đúng bản", () => {
  assert.equal(tFor("vi")("Xin chào", "Hello"), "Xin chào");
  assert.equal(tFor("en")("Xin chào", "Hello"), "Hello");
});

test("fmtDate: EN kiểu Mỹ, VI kiểu Việt, giờ Việt Nam", () => {
  const d = new Date("2026-12-16T20:00:00Z"); // 17/12 03:00 giờ VN
  assert.equal(fmtDate(d, "vi"), "17/12/2026");
  assert.equal(fmtDate(d, "en"), "12/17/2026");
  assert.equal(fmtDate(d, "en", { day: "numeric", month: "short" }), "Dec 17");
});
