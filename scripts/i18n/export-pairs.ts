/**
 * Xuất mọi cặp t("vi", "en") của một khu ra CSV để chủ web duyệt bản dịch.
 *   npx tsx scripts/i18n/export-pairs.ts journal   → docs/i18n/journal-pairs.csv
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT, areaFiles, scanFile } from "./scan.ts";

const area = process.argv[2] ?? "journal";
const seen = new Set<string>();
const rows = [["file", "line", "tieng_viet", "english"]];
for (const f of areaFiles(area)) {
  for (const p of scanFile(f).pairs) {
    const key = p.vi + "\u0000" + p.en;
    if (seen.has(key)) continue; // cùng một cặp chỉ duyệt một lần
    seen.add(key);
    rows.push([p.file, String(p.line), p.vi, p.en]);
  }
}
const csv = rows.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(",")).join("\n");
mkdirSync(join(ROOT, "docs/i18n"), { recursive: true });
const out = join(ROOT, `docs/i18n/${area}-pairs.csv`);
writeFileSync(out, "﻿" + csv); // BOM để Excel / Google Sheets đọc đúng dấu
console.log(`✓ ${rows.length - 1} cặp → ${out}`);
