/**
 * Chạy ở prebuild: build fail nếu
 *  1. có page trong app/subskills/ mà không mục registry nào phủ (thêm subskill mà quên khai);
 *  2. href của một mục registry không trỏ tới page nào;
 *  3. bài trong catalog lộ trình nằm ngoài dải điểm registry khai cho subskill đó.
 */
import { readdirSync, statSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { SUBSKILLS, NAV_ROUTES, SYMPTOMS } from "../../lib/subskills/registry";
import { CATALOG_ITEMS } from "../../lib/roadmap/catalog.generated";

const ROOT = join(__dirname, "..", "..");
const APP = join(ROOT, "app");

function pages(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) return pages(p);
    return n === "page.tsx" ? [p] : [];
  });
}

const routes = pages(join(APP, "subskills")).map(
  (p) => "/" + relative(APP, p).split(sep).slice(0, -1).filter((s) => !/^\(.*\)$/.test(s)).join("/"),
);
const under = (route: string, prefix: string) => route === prefix || route.startsWith(prefix + "/");
const errors: string[] = [];

for (const r of routes) {
  if (NAV_ROUTES.includes(r)) continue;
  if (!SUBSKILLS.some((s) => s.routes.some((pre) => under(r, pre))))
    errors.push(`Route ${r} chưa có mục trong lib/subskills/registry.ts (thêm vào SUBSKILLS[].routes).`);
}

const toRe = (r: string) => new RegExp("^" + r.replace(/\[[^\]]+\]/g, "[^/]+") + "$");
const routeRes = routes.map(toRe);
const symptomIds = new Set(SYMPTOMS.map((s) => s.id));
const ids = new Set<string>();
for (const s of SUBSKILLS) {
  if (ids.has(s.id)) errors.push(`Trùng id registry: ${s.id}`);
  ids.add(s.id);
  const path = s.href.split("?")[0];
  if (!routeRes.some((re) => re.test(path))) errors.push(`${s.id}: href ${s.href} không khớp page nào.`);
  if (!s.symptoms.length || s.symptoms.some((x) => !symptomIds.has(x))) errors.push(`${s.id}: triệu chứng thiếu/sai.`);
  if (s.bandMin > s.bandMax) errors.push(`${s.id}: bandMin > bandMax.`);
}
for (const sym of SYMPTOMS)
  if (!SUBSKILLS.some((s) => s.symptoms.includes(sym.id))) errors.push(`Triệu chứng ${sym.id} chưa có subskill nào.`);

for (const item of CATALOG_ITEMS) {
  const path = item.href.split("?")[0];
  if (!path.startsWith("/subskills/")) continue;
  const owners = SUBSKILLS.filter((s) => s.routes.some((pre) => under(path, pre)));
  if (!owners.length) { errors.push(`Catalog ${item.id}: ${item.href} không thuộc subskill nào.`); continue; }
  if (!owners.some((s) => s.bandMin <= item.bandMin && item.bandMax <= s.bandMax))
    errors.push(`Catalog ${item.id} (${item.bandMin}–${item.bandMax}) lệch dải registry ${owners.map((o) => `${o.id} ${o.bandMin}–${o.bandMax}`).join(", ")}.`);
}

if (errors.length) {
  console.error("✗ Subskill registry:\n  " + errors.join("\n  "));
  process.exit(1);
}
console.log(`✓ Subskill registry: ${SUBSKILLS.length} subskill phủ ${routes.length} route, khớp catalog.`);
