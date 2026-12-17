import { test } from "node:test";
import assert from "node:assert/strict";
import { analyzeSheet, imagesFrom, sheetToCards } from "./library-sheet.ts";

test("imagesFrom: chỉ nhận link https, bỏ giá trị lạ", () => {
  const sheet = { word: "x", images: { invoice: "https://a/b.jpg", tray: "http://x", bad: 3 } };
  assert.deepEqual(imagesFrom(sheet), { invoice: "https://a/b.jpg" });
  assert.deepEqual(imagesFrom(null), {});
  assert.deepEqual(imagesFrom({ images: "x" }), {});
});

test("sheetToCards: ảnh gắn theo từ, không theo dòng", () => {
  const sheet = {
    word: "Invoice\ntray",
    pos: "n\nn",
    ipa: "/ˈɪnvɔɪs/\n/treɪ/",
    meaning: "hoá đơn\nkhay",
    example: "Please send the invoice by Friday.\nShe put the cups on a tray.",
  };
  const cards = sheetToCards(analyzeSheet(sheet), { invoice: "https://img/invoice.jpg" });
  assert.equal(cards[0].imageUrl, "https://img/invoice.jpg");
  assert.equal(cards[1].imageUrl, null);
});
