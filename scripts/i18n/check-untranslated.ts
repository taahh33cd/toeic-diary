/**
 * Báo chữ tiếng Việt chưa bọc t("vi", "en") trong các khu đã bật EN hoặc đang chờ duyệt
 * (EN_READY + EN_PREVIEW). Chạy trong `npm test`.
 *   npx tsx scripts/i18n/check-untranslated.ts            # các khu đã bật / chờ duyệt
 *   npx tsx scripts/i18n/check-untranslated.ts journal    # một khu, kể cả chưa bật
 * Chữ tiếng Việt cố ý giữ (dữ liệu, chuỗi gửi server…): thêm `// i18n-ignore` cuối dòng.
 */
import { EN_PREVIEW, EN_READY } from "../../lib/i18n/locale.ts";
import { AREA_ROUTES, areaFiles, scanFile } from "./scan.ts";

const arg = process.argv[2];
const areas = arg ? [arg] : [...new Set([...EN_READY, ...EN_PREVIEW])].filter((a) => a in AREA_ROUTES);
let total = 0;
for (const area of areas) {
  for (const f of areaFiles(area)) {
    for (const h of scanFile(f).hits) {
      console.log(`${h.file}:${h.line}  ${h.text}`);
      total++;
    }
  }
}
if (total) {
  console.error(`✗ ${total} chữ tiếng Việt chưa dịch trong ${areas.join(", ")}`);
  process.exit(1);
}
console.log(`✓ check-untranslated: ${areas.join(", ") || "(chưa có khu nào)"} sạch`);
