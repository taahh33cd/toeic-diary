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
  "public/icon-app.svg", // V1 có chữ — nguồn icon app 192/512
  "public/icon-maskable.svg",
  "public/brand/toeic-diary-favicon.svg", // biểu tượng to hơn trong ô, cho 16–48px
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

// [đường dẫn, rộng, cao] — PNG sinh bởi scripts/brand/rasterize.mjs
const PNGS: [string, number, number][] = [
  ["public/icon-192.png", 192, 192],
  ["public/favicon-192.png", 192, 192], // favicon cho Google/tab: cuốn sổ không chữ
  ["public/icon-512.png", 512, 512],
  ["public/icon-maskable-512.png", 512, 512],
  ["public/apple-icon.png", 180, 180],
  ["public/brand/toeic-diary-mark.png", 1024, 1024],
  ["public/brand/toeic-diary-logo.png", 1200, 446],
  ["public/brand/toeic-diary-badge.png", 1024, 1024],
];

function pngSize(buf: Buffer): [number, number] | null {
  if (buf.length < 24 || buf.toString("ascii", 1, 4) !== "PNG") return null;
  return [buf.readUInt32BE(16), buf.readUInt32BE(20)];
}

function checkRasters() {
  for (const [p, w, h] of PNGS) {
    if (!existsSync(join(ROOT, p))) { errors.push(`${p}: thiếu file`); continue; }
    const size = pngSize(readFileSync(join(ROOT, p)));
    if (!size) errors.push(`${p}: không phải PNG`);
    else if (size[0] !== w || size[1] !== h) errors.push(`${p}: ${size.join("×")}, cần ${w}×${h}`);
  }
  const ico = "app/favicon.ico";
  const buf = readFileSync(join(ROOT, ico));
  const n = buf.readUInt16LE(4);
  const dims = Array.from({ length: n }, (_, i) => buf[6 + i * 16] || 256).sort((a, b) => a - b);
  if (buf.readUInt16LE(2) !== 1 || dims.join(",") !== "16,32,48") errors.push(`${ico}: cần 3 cỡ 16/32/48, đang có ${dims.join("/")}`);
  // Mỗi mục phải là PNG đúng cỡ (favicon cũ là BMP "H²")
  for (let i = 0; i < n; i++) {
    const off = buf.readUInt32LE(6 + i * 16 + 12);
    const size = pngSize(buf.subarray(off));
    if (!size || size[0] !== (buf[6 + i * 16] || 256)) errors.push(`${ico}: mục ${i} không phải PNG đúng cỡ`);
  }
}

const OLD_BRAND = /H²|Anh Hiếu/;

function checkCopy() {
  const brand = read("components/shared/Brand.tsx");
  if (OLD_BRAND.test(brand)) errors.push("components/shared/Brand.tsx: còn H² / Anh Hiếu");
  if (!/import \{[^}]*BrandMark[^}]*\} from "\.\/BrandLogo"/.test(brand)) errors.push("components/shared/Brand.tsx: chưa dùng BrandMark");
  if (!/import \{[^}]*BrandLogo[^}]*\} from "@\/components\/shared\/BrandLogo"/.test(read("components/home/LandingHeader.tsx")))
    errors.push("components/home/LandingHeader.tsx: chưa dùng BrandLogo");

  // Những chỗ học viên / giáo viên nhìn thấy tên thương hiệu
  for (const p of [
    "app/layout.tsx",
    "app/(student)/journal/layout.tsx",
    "app/roadmap/layout.tsx",
    "app/(teacher)/admin/layout.tsx",
    "app/auth/onboarding-incomplete/page.tsx",
    "app/offline/page.tsx",
    "components/shared/InstallBanner.tsx",
    "components/admin/Sidebar.tsx",
    "components/admin/HwExportModal.tsx",
    "public/sw.js", // trang /offline đã cache + tiêu đề push mặc định
  ]) if (OLD_BRAND.test(read(p))) errors.push(`${p}: còn H² / Anh Hiếu`);

  const manifest = JSON.parse(read("public/manifest.json"));
  if (manifest.name !== "TOEIC Diary" || manifest.short_name !== "TOEIC Diary") errors.push("public/manifest.json: name/short_name phải là TOEIC Diary");
  if (!manifest.icons?.some((i: { src: string; purpose?: string }) => i.src === "/icon-maskable-512.png" && i.purpose === "maskable"))
    errors.push("public/manifest.json: thiếu icon maskable /icon-maskable-512.png");
  if (!/apple:\s*"\/apple-icon\.png"/.test(read("app/layout.tsx"))) errors.push("app/layout.tsx: icons.apple phải là /apple-icon.png (iOS không đọc SVG)");
  // Đổi nội dung trang /offline thì phải đổi version cache, nếu không máy đã cài giữ bản cũ
  if (/mytoeicdiary-shell-v6\b/.test(read("public/sw.js"))) errors.push("public/sw.js: cache shell vẫn v6, máy đã cài sẽ giữ trang offline cũ");
  // Trang /offline có nền tối ở dark mode: viền sổ phải theo màu chữ, không cố định espresso
  if (!/<BrandMark[^>]*outline="currentColor"/.test(read("app/offline/page.tsx"))) errors.push("app/offline/page.tsx: BrandMark cần outline=\"currentColor\" (mất viền ở dark mode)");
  // Script tạo PNG phải nói rõ khi thiếu Playwright, không chết với lỗi require khó hiểu
  if (!/npx playwright install chromium/.test(read("scripts/brand/rasterize.mjs"))) errors.push("scripts/brand/rasterize.mjs: thiếu hướng dẫn cài Playwright khi không tìm thấy");
  // Header các khu luyện tập (Dictation/Practice/Test/Skills/Lộ trình, Grammar, Reading, Subskills)
  // dùng logo có chữ V2 + tên khu (AreaBrand)
  for (const p of ["components/layout/Header.tsx", "components/grammar/GrammarShell.tsx", "components/reading/ReadingBannerAndNav.tsx", "components/subskills/SubskillsHeader.tsx", "components/journal/JournalAreaBrand.tsx"])
    if (!read(p).includes("<AreaBrand")) errors.push(`${p}: header chưa dùng AreaBrand (logo V2 + tên khu)`);
  // Header các khu trên điện thoại: V2 (~120px) làm khuất tên → luôn đổi sang V1 (sổ đứng, ~38px) dưới 640px
  { const ab = read("components/shared/AreaBrand.tsx");
    if (/compactOnMobile/.test(ab)) errors.push("components/shared/AreaBrand.tsx: bỏ tuỳ chọn compactOnMobile — mọi header đều đổi sang V1 trên điện thoại");
    if (!/className="flex sm:hidden[^"]*"><BrandBook/.test(ab) || !/className="hidden sm:flex[^"]*"><BrandLogo/.test(ab))
      errors.push("components/shared/AreaBrand.tsx: cần V1 (BrandBook) dưới 640px và V2 (BrandLogo) từ 640px"); }
  if (/compactOnMobile/.test(read("components/journal/JournalAreaBrand.tsx"))) errors.push("components/journal/JournalAreaBrand.tsx: còn compactOnMobile");
  // Favicon: URL có số phiên bản (trình duyệt đã cache /icon.svg cũ "H²" tới 8 ngày) và PNG 192 là bản không chữ
  { const lay = read("app/layout.tsx");
    if (/url: "\/icon\.svg"/.test(lay)) errors.push("app/layout.tsx: favicon SVG cần ?v=… để trình duyệt bỏ bản cũ");
    if (/url: "\/icon-192\.png"/.test(lay)) errors.push("app/layout.tsx: favicon PNG 192 phải là /favicon-192.png (không chữ), không phải icon app V1");
    if (!/url: "\/favicon-192\.png\?v=/.test(lay)) errors.push("app/layout.tsx: thiếu favicon PNG /favicon-192.png?v=…"); }
  // Icon app dùng V1 (sổ đứng, tên trên bìa — bìa V1 là rect 96×112); favicon vẫn là cuốn sổ không chữ
  for (const p of ["public/icon-app.svg", "public/icon-maskable.svg"])
    if (!/<rect x="8" y="22" width="96" height="112"/.test(read(p))) errors.push(`${p}: icon app phải là V1 (sổ đứng có chữ)`);
  if (!/export const V1: LogoArt/.test(read("lib/brand/logo-art.ts"))) errors.push("lib/brand/logo-art.ts: thiếu export V1");
  const raster = read("scripts/brand/rasterize.mjs");
  for (const out of ["public/icon-192.png", "public/icon-512.png"])
    if (!raster.includes(`["public/icon-app.svg", "${out}"`)) errors.push(`rasterize.mjs: ${out} phải vẽ từ public/icon-app.svg (V1)`);
  if (/"src": "\/icon\.svg"/.test(JSON.stringify(JSON.parse(read("public/manifest.json")).icons, null, 1)))
    errors.push("public/manifest.json: icons không được dùng /icon.svg (cuốn sổ không chữ) làm icon app");
  if (!read("components/shared/InstallBanner.tsx").includes('src="/icon-192.png"')) errors.push("components/shared/InstallBanner.tsx: ảnh phải là icon app /icon-192.png");
  // Ảnh chia sẻ (next/og)
  for (const p of ["app/opengraph-image.tsx", "app/home/opengraph-image.tsx", "components/journal/self/RecapImage.tsx"]) {
    const src = read(p);
    if (OLD_BRAND.test(src)) errors.push(`${p}: còn ô H²`);
    if (!src.includes("<BrandLogo")) errors.push(`${p}: chưa dùng logo có chữ BrandLogo (V2)`);
  }
  // Avatar giáo viên, không phải logo — giữ nguyên (spec)
  if (!read("components/admin/AdminTopBar.tsx").includes("H²")) errors.push("components/admin/AdminTopBar.tsx: avatar H² phải giữ nguyên");
}

checkSvgs();
checkRasters();
checkCopy();

if (errors.length) {
  console.error(`✗ ${errors.length} lỗi:\n` + errors.map((e) => "  - " + e).join("\n"));
  process.exit(1);
}
console.log("✓ check-brand: OK");
