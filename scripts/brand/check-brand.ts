/**
 * scripts/brand/check-brand.ts — chốt chặn cho bộ logo TOEIC Diary.
 *
 *   npx tsx scripts/brand/check-brand.ts
 *
 * Thoát mã 1 nếu: file logo thiếu hoặc còn <text> (chữ phải là path, để không
 * phụ thuộc font máy người xem).
 * Spec: docs/superpowers/specs/2026-12-15-logo-toeic-diary-design.md
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = join(__dirname, "..", "..");
const errors: string[] = [];
const read = (p: string) => readFileSync(join(ROOT, p), "utf8");

const SVGS = [
  "public/brand/toeic-diary-mark.svg",
  "public/brand/toeic-diary-logo.svg",
  "public/brand/toeic-diary-badge.svg",
  "public/icon.svg",
  "public/icon-maskable.svg",
];

function checkSvgs() {
  for (const p of SVGS) {
    if (!existsSync(join(ROOT, p))) { errors.push(`${p}: thiếu file`); continue; }
    const s = read(p);
    if (!/viewBox="/.test(s)) errors.push(`${p}: không có viewBox`);
    if (/<text/i.test(s)) errors.push(`${p}: còn <text> — chữ phải là path`);
    if (!s.includes("#C4622D")) errors.push(`${p}: thiếu màu cam đất #C4622D`);
  }
  const mask = existsSync(join(ROOT, "public/icon-maskable.svg")) ? read("public/icon-maskable.svg") : "";
  if (mask && !/<rect(?![^>]*\brx=)[^>]*width="512"[^>]*height="512"/.test(mask))
    errors.push("public/icon-maskable.svg: nền phải phủ kín 512×512, không bo góc");
  const art = "lib/brand/logo-art.ts";
  if (!existsSync(join(ROOT, art))) errors.push(`${art}: thiếu file`);
  else for (const name of ["B1", "B1_SMALL", "V2", "V3"])
    if (!new RegExp(`export const ${name}: LogoArt`).test(read(art))) errors.push(`${art}: thiếu export ${name}`);
}

checkSvgs();

if (errors.length) {
  console.error(`✗ ${errors.length} lỗi:\n` + errors.map((e) => "  - " + e).join("\n"));
  process.exit(1);
}
console.log("✓ check-brand: OK");
