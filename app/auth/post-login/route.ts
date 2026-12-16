import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/db/prisma";
import { LOCALE_COOKIE } from "@/lib/i18n/locale";
import { COOKIE_OPTS } from "@/lib/i18n/server";

export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.redirect(new URL("/auth/login", request.url));
  }

  const role = (user.app_metadata?.role as string | undefined) ?? "student";
  const target = role === "staff" ? "/hq" : role === "teacher" || role === "admin" ? "/admin" : "/";
  const res = NextResponse.redirect(new URL(target, request.url));
  // Ngôn ngữ giao diện theo hồ sơ — đăng nhập máy khác vẫn giữ lựa chọn
  const profile = await prisma.profile.findUnique({ where: { id: user.id }, select: { uiLocale: true } }).catch(() => null);
  if (profile?.uiLocale === "en" || profile?.uiLocale === "vi") res.cookies.set(LOCALE_COOKIE, profile.uiLocale, COOKIE_OPTS);
  return res;
}
