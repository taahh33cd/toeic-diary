/**
 * scripts/check-header-zones.ts — tiêu đề và nav của Header dùng chung
 * (Dictation / Practice / Test / Luyện đề / Tiến độ) theo từng khu.
 *
 *   npx tsx scripts/check-header-zones.ts
 */
import { headerZone, headerNavHrefs } from "../components/layout/header-zones";

const errors: string[] = [];
const eq = (what: string, got: unknown, want: unknown) => {
  if (JSON.stringify(got) !== JSON.stringify(want)) errors.push(`${what}: được ${JSON.stringify(got)}, cần ${JSON.stringify(want)}`);
};

// Tiêu đề theo khu
eq("tiêu đề /skills", headerZone("/skills").title, "TOEIC Test Diary");
eq("tiêu đề /skills/full-tests/x", headerZone("/skills/full-tests/x").title, "TOEIC Test Diary");
eq("tiêu đề /dictation", headerZone("/dictation").title, "TOEIC Dictation Diary");
eq("tiêu đề /test/a/b (thuộc Dictation)", headerZone("/test/a/b").title, "TOEIC Dictation Diary");

// Nav: ở Luyện đề phải có đường về Dictation, không lặp Luyện đề
eq("nav /skills", headerNavHrefs("/skills"), ["/journal", "/progress", "/dictation", "/grammar", "/reading-practice", "/subskills"]);
// Ở khu Dictation, Dictation là nút Home nên không lặp trong nav
eq("nav /dictation", headerNavHrefs("/dictation"), ["/journal", "/progress", "/grammar", "/reading-practice", "/subskills", "/skills"]);
eq("nav /test/a/b", headerNavHrefs("/test/a/b"), ["/journal", "/progress", "/grammar", "/reading-practice", "/subskills", "/skills"]);

if (errors.length) {
  console.error(`✗ ${errors.length} lỗi:\n` + errors.map((e) => "  - " + e).join("\n"));
  process.exit(1);
}
console.log("✓ check-header-zones: OK");
