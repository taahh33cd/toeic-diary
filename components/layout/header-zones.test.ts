import { test } from "node:test";
import assert from "node:assert/strict";
import { activeZoneTab, headerZone } from "./header-zones.ts";

test("headerZone: tên khu cạnh logo", () => {
  assert.equal(headerZone("/skills").area, "Mock Tests");
  assert.equal(headerZone("/skills/full-tests/x").area, "Mock Tests");
  assert.equal(headerZone("/roadmap/start").area, "Roadmap");
  for (const p of ["/dictation", "/test/a/b", "/series/x", "/practice/part-1", "/progress"]) {
    assert.equal(headerZone(p).area, "Dictation", p);
  }
});

test("activeZoneTab: tab Dictation đúng trang", () => {
  const z = headerZone("/dictation");
  assert.equal(activeZoneTab(z, "/dictation"), "/dictation");
  assert.equal(activeZoneTab(z, "/test/a/b"), "/dictation");
  assert.equal(activeZoneTab(z, "/practice/part-3/l1"), "/practice");
  assert.equal(activeZoneTab(z, "/progress"), "/progress");
  assert.equal(activeZoneTab(headerZone("/skills"), "/skills"), null);
});
