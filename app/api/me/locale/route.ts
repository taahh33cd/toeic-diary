import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/db/prisma";
import { LOCALE_COOKIE } from "@/lib/i18n/locale";
import { COOKIE_OPTS } from "@/lib/i18n/server";

/** Đổi ngôn ngữ giao diện: ghi hồ sơ (nếu đã đăng nhập) + cookie để server đọc. */
export async function PATCH(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as { locale?: string } | null;
  const locale = body?.locale;
  if (locale !== "vi" && locale !== "en") {
    return NextResponse.json({ error: "invalid locale" }, { status: 400 });
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (user) {
    await prisma.profile.updateMany({ where: { id: user.id }, data: { uiLocale: locale } });
  }

  const res = NextResponse.json({ ok: true, locale });
  res.cookies.set(LOCALE_COOKIE, locale, COOKIE_OPTS);
  return res;
}
