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

// Tên khu hiện cạnh logo V2 trong header
eq("khu /skills", headerZone("/skills").area, "Luyện đề");
eq("khu /skills/full-tests/x", headerZone("/skills/full-tests/x").area, "Luyện đề");
eq("khu /dictation", headerZone("/dictation").area, "Dictation");
eq("khu /test/a/b (thuộc Dictation)", headerZone("/test/a/b").area, "Dictation");
eq("khu /practice/p1", headerZone("/practice/p1").area, "Luyện tập theo Part");
eq("khu /progress", headerZone("/progress").area, "Tiến độ");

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
