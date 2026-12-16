// scripts/brand/rasterize.mjs — SVG logo → PNG + favicon.ico.
//
//   python3 scripts/brand/build-logo.py && node scripts/brand/rasterize.mjs
//
// Dùng Playwright (Chromium) để vẽ SVG ở đúng kích thước; favicon.ico tự ghép
// từ 3 PNG 16/32/48 (ICO nhúng PNG, mọi trình duyệt hiện nay đều đọc được).
// Cần Playwright (không có trong package.json, chỉ dùng lúc sinh logo):
//   npm i --no-save playwright && npx playwright install chromium
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
let chromium;
try {
  ({ chromium } = require("playwright"));
} catch {
  console.error("Không tìm thấy Playwright. Cài tạm rồi chạy lại:\n  npm i --no-save playwright && npx playwright install chromium");
  process.exit(1);
}
const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..", "..");

// [nguồn SVG, đích PNG, rộng, cao]
const JOBS = [
  ["public/icon-app.svg", "public/icon-192.png", 192, 192],
  ["public/icon.svg", "public/favicon-192.png", 192, 192], // favicon PNG (Google, tab): cuốn sổ không chữ
  ["public/icon-app.svg", "public/icon-512.png", 512, 512],
  ["public/icon-maskable.svg", "public/icon-maskable-512.png", 512, 512],
  ["public/icon-maskable.svg", "public/apple-icon.png", 180, 180], // iOS tự bo góc
  ["public/brand/toeic-diary-mark.svg", "public/brand/toeic-diary-mark.png", 1024, 1024],
  ["public/brand/toeic-diary-logo.svg", "public/brand/toeic-diary-logo.png", 1200, 446],
  ["public/brand/toeic-diary-badge.svg", "public/brand/toeic-diary-badge.png", 1024, 1024],
  ["public/brand/toeic-diary-book.svg", "public/brand/toeic-diary-book.png", 868, 1008],
];
const ICO_SIZES = [16, 32, 48];

const browser = await chromium.launch();
const page = await browser.newPage({ deviceScaleFactor: 1 });

async function render(svgPath, w, h) {
  const svg = readFileSync(join(ROOT, svgPath), "utf8").replace(/width="\d+" height="\d+"/, `width="${w}" height="${h}"`);
  await page.setViewportSize({ width: w, height: h });
  await page.setContent(`<html><body style="margin:0;background:transparent">${svg}</body></html>`);
  return page.screenshot({ omitBackground: true, clip: { x: 0, y: 0, width: w, height: h } });
}

for (const [src, out, w, h] of JOBS) {
  writeFileSync(join(ROOT, out), await render(src, w, h));
  console.log("wrote", out);
}

const pngs = [];
for (const s of ICO_SIZES) pngs.push(await render("public/brand/toeic-diary-favicon.svg", s, s));
await browser.close();

// ICO: header 6 byte, mỗi mục 16 byte, rồi dữ liệu PNG nối tiếp
const header = Buffer.alloc(6 + 16 * pngs.length);
header.writeUInt16LE(0, 0);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(pngs.length, 4);
let offset = header.length;
pngs.forEach((png, i) => {
  const e = 6 + i * 16;
  header[e] = ICO_SIZES[i];
  header[e + 1] = ICO_SIZES[i];
  header.writeUInt16LE(1, e + 4); // planes
  header.writeUInt16LE(32, e + 6); // bpp
  header.writeUInt32LE(png.length, e + 8);
  header.writeUInt32LE(offset, e + 12);
  offset += png.length;
});
writeFileSync(join(ROOT, "app/favicon.ico"), Buffer.concat([header, ...pngs]));
console.log("wrote app/favicon.ico");
