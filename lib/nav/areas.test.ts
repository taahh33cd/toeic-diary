import { test } from "node:test";
import assert from "node:assert/strict";
import { activeArea, areasFor } from "./areas.ts";

test("activeArea: mỗi khu nhận đúng trang của mình", () => {
  assert.equal(activeArea("/journal"), "journal");
  assert.equal(activeArea("/journal/settings"), "journal");
  assert.equal(activeArea("/dictation"), "dictation");
  assert.equal(activeArea("/grammar/review"), "grammar");
  assert.equal(activeArea("/reading-practice/set/half"), "reading");
  assert.equal(activeArea("/subskills/ipa"), "subskills");
  assert.equal(activeArea("/skills/full-tests/x"), "tests");
  assert.equal(activeArea("/admin/students"), "admin");
});

test("activeArea: Part Practice, Progress, bài nghe thuộc Dictation", () => {
  for (const p of ["/test/a/b", "/series/x", "/practice", "/practice/part-1/l1", "/progress"]) {
    assert.equal(activeArea(p), "dictation", p);
  }
});

test("activeArea: trang ngoài khu và tiền tố trùng tên → null", () => {
  for (const p of ["/", "/roadmap", "/course/khoa-0", "/grammarx", "/skillset", "/testing"]) {
    assert.equal(activeArea(p), null, p);
  }
});

test("areasFor: Admin chỉ cho giáo viên / admin", () => {
  const ids = (r?: string | null) => areasFor(r).map((a) => a.id);
  assert.ok(!ids().includes("admin"));
  assert.ok(!ids("student").includes("admin"));
  assert.ok(ids("teacher").includes("admin"));
  assert.ok(ids("admin").includes("admin"));
  assert.deepEqual(ids(null), ["journal", "dictation", "grammar", "reading", "subskills", "tests"]);
});
