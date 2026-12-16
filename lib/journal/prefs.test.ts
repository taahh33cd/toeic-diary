import { test } from "node:test";
import assert from "node:assert/strict";
import { BOOK_NAME_MAX, DEFAULT_PREFS, contrastRatio, effectivePrefs, parsePrefs, themeVars } from "./prefs.ts";
import { PRESET_VARS } from "./theme-presets.ts";

test("parsePrefs: dữ liệu rác về mặc định, không crash", () => {
  for (const raw of [null, undefined, [], 42, "warm", { color: 1 }, { color: { kind: "preset", id: "nope" } }]) {
    assert.deepEqual(parsePrefs(raw), DEFAULT_PREFS);
  }
});

test("parsePrefs: tên cuốn sổ được làm sạch", () => {
  const c = { kind: "preset", id: "warm" };
  assert.equal(parsePrefs({ color: c, bookName: "  Sổ\n của   Mai  " }).bookName, "Sổ của Mai");
  assert.equal(parsePrefs({ color: c, bookName: "   " }).bookName, undefined);
  assert.equal(parsePrefs({ color: c, bookName: "x".repeat(200) }).bookName?.length, BOOK_NAME_MAX);
  assert.equal(parsePrefs({ color: c, bookName: 5 }).bookName, undefined);
});

test("parsePrefs: màu tự phối phải là #RRGGBB", () => {
  assert.deepEqual(
    parsePrefs({ color: { kind: "custom", header: "#a1b2c3", accent: "#000000", paper: "#FFFFFF" } }).color,
    { kind: "custom", header: "#A1B2C3", accent: "#000000", paper: "#FFFFFF" },
  );
  assert.deepEqual(parsePrefs({ color: { kind: "custom", header: "#abc", accent: "#000000", paper: "#FFFFFF" } }).color, DEFAULT_PREFS.color);
});

test("parsePrefs: kiểu giấy / chữ lạ bị bỏ, hợp lệ được giữ", () => {
  const c = { kind: "preset", id: "midnight" };
  assert.deepEqual(parsePrefs({ color: c, paper: "lace", font: "comic" }), { v: 1, color: c });
  assert.deepEqual(parsePrefs({ color: c, paper: "grid", font: "serif" }), { v: 1, color: c, paper: "grid", font: "serif" });
});

test("effectivePrefs: chặn khi không có quyền, đọc journal_theme cũ", () => {
  const custom = { v: 1, color: { kind: "custom", header: "#111111", accent: "#FF0000", paper: "#FFFFFF" }, bookName: "Mai" };
  assert.deepEqual(effectivePrefs(custom, "ocean", false), DEFAULT_PREFS);
  assert.deepEqual(effectivePrefs(null, "ocean", false), DEFAULT_PREFS);
  assert.deepEqual(effectivePrefs(null, "ocean", true).color, { kind: "preset", id: "ocean" });
  assert.deepEqual(effectivePrefs(null, "bogus", true), DEFAULT_PREFS);
  assert.equal(effectivePrefs(custom, "ocean", true).bookName, "Mai");
});

test("themeVars: bộ cũ giữ nguyên biến, bộ mới & tự phối đủ khoá", () => {
  const warm = themeVars(DEFAULT_PREFS);
  for (const [k, v] of Object.entries(PRESET_VARS.warm)) assert.equal(warm.vars[k], v);
  assert.equal(warm.dark, false);
  assert.ok(warm.vars["--accent-on-dark"]);

  const keys = Object.keys(warm.vars).sort();
  const fresh = themeVars({ v: 1, color: { kind: "preset", id: "coffee" } });
  const custom = themeVars({ v: 1, color: { kind: "custom", header: "#223344", accent: "#CC5500", paper: "#FAFAF0" } });
  assert.deepEqual(Object.keys(fresh.vars).sort(), keys);
  assert.deepEqual(Object.keys(custom.vars).sort(), keys);
});

test("themeVars: giấy tối thì chữ sáng và bật cờ tối", () => {
  const t = themeVars({ v: 1, color: { kind: "custom", header: "#000000", accent: "#7C9CFF", paper: "#101010" } });
  assert.equal(t.dark, true);
  assert.ok(contrastRatio(t.vars["--text-primary"], "#101010") > 10);
  assert.equal(themeVars({ v: 1, color: { kind: "preset", id: "dark" } }).dark, true);
  assert.equal(themeVars({ v: 1, color: { kind: "preset", id: "midnight" } }).dark, true);
});

test("contrastRatio: đen/trắng = 21, cùng màu = 1", () => {
  assert.equal(Math.round(contrastRatio("#000000", "#FFFFFF")), 21);
  assert.equal(contrastRatio("#C4622D", "#C4622D"), 1);
});
