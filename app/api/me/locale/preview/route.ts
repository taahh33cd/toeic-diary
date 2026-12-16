import { NextResponse, type NextRequest } from "next/server";
import { PREVIEW_COOKIE } from "@/lib/i18n/locale";
import { COOKIE_OPTS } from "@/lib/i18n/server";

/**
 * Bật / tắt xem trước bản dịch chưa duyệt (chủ web duyệt bản dịch trên web thật):
 * /api/me/locale/preview?on=1 — chỉ trình duyệt này thấy, học viên không bị ảnh hưởng.
 */
export async function GET(request: NextRequest) {
  const on = request.nextUrl.searchParams.get("on") === "1";
  const res = NextResponse.redirect(new URL("/journal/settings", request.url));
  if (on) res.cookies.set(PREVIEW_COOKIE, "1", COOKIE_OPTS);
  else res.cookies.delete(PREVIEW_COOKIE);
  return res;
}
