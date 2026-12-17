/**
 * scripts/roadmap/audit-catalog-live.ts — mở thật từng link trong kho bài.
 *
 *   npm run audit:catalog-live
 *   BASE_URL=https://toeicdiary.com STUDENT_CODE=TEST npm run audit:catalog-live
 *
 * `check:catalog` kiểm tra bằng code; script này kiểm tra bằng trình duyệt:
 * đăng nhập tài khoản học viên (tab "Mã học viên"), gọi từng href và báo link
 * nào không trả 200 hoặc bị chuyển sang trang khác. Chạy sau khi đổi route,
 * đổi tên miền hoặc nghi kho có link chết.
 *
 * Cần Playwright + Chromium trên máy chạy (không nằm trong dependencies).
 */

import { CATALOG_ITEMS } from "../../lib/roadmap/catalog.generated";

const BASE = (process.env.BASE_URL ?? "https://toeicdiary.com").replace(/\/$/, "");
const CODE = process.env.STUDENT_CODE ?? "TEST";
const PARALLEL = 6;

async function main() {
  // Playwright không có trong dependencies nên không có kiểu: khai đủ phần dùng tới.
  type Res = { status(): number; url(): string };
  type Ctx = {
    newPage(): Promise<{
      goto(u: string, o?: object): Promise<unknown>;
      getByText(t: string): { first(): { click(): Promise<void> } };
      locator(s: string): { first(): { fill(v: string): Promise<void> } };
      keyboard: { press(k: string): Promise<void> };
      waitForURL(f: (u: URL) => boolean, o?: object): Promise<void>;
    }>;
    request: { get(u: string, o?: object): Promise<Res> };
  };
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { chromium } = require("playwright") as {
    chromium: { launch(): Promise<{ newContext(): Promise<Ctx>; close(): Promise<void> }> };
  };
  const browser = await chromium.launch();
  const ctx = await browser.newContext();
  const page = await ctx.newPage();

  await page.goto(`${BASE}/auth/login`, { waitUntil: "networkidle" });
  await page.getByText("Mã học viên").first().click();
  await page.locator("input:visible").first().fill(CODE);
  await page.keyboard.press("Enter");
  await page.waitForURL((u) => !u.pathname.startsWith("/auth/login"), { timeout: 20_000 });

  const byHref = new Map<string, string[]>();
  for (const i of CATALOG_ITEMS) byHref.set(i.href, [...(byHref.get(i.href) ?? []), i.id]);
  const queue = [...byHref.keys()];
  const bad: string[] = [];
  let done = 0;

  await Promise.all(
    Array.from({ length: PARALLEL }, async () => {
      for (let href = queue.shift(); href; href = queue.shift()) {
        const r = await ctx.request.get(BASE + href, { timeout: 30_000 }).catch(() => null);
        const finalPath = r ? new URL(r.url()).pathname : "";
        if (!r || r.status() !== 200 || finalPath !== href.split("?")[0]) {
          bad.push(`${r?.status() ?? "ERR"} ${href}${finalPath && finalPath !== href.split("?")[0] ? ` → ${finalPath}` : ""}  (${byHref.get(href)!.join(", ")})`);
        }
        if (++done % 100 === 0) console.log(`… ${done}/${byHref.size}`);
      }
    }),
  );
  await browser.close();

  console.log(`\nĐã mở ${byHref.size} link (${CATALOG_ITEMS.length} mục) trên ${BASE}.`);
  if (bad.length === 0) {
    console.log("✓ Mọi link đều mở được.");
    return;
  }
  console.log(`✗ ${bad.length} link lỗi:`);
  for (const b of bad.sort()) console.log("  " + b);
  process.exit(1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
