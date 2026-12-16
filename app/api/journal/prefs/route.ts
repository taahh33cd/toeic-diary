import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/db/prisma";
import { isUsageExempt } from "@/lib/access";
import { parsePrefs } from "@/lib/journal/prefs";

/** Lưu tuỳ chỉnh giao diện nhật ký — chỉ tài khoản Khoá 0 trở lên. */
export async function PATCH(request: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const profile = await prisma.profile.findUnique({
    where: { id: user.id },
    select: { role: true, studentCode: true, enrolledCourses: true, premiumUntil: true },
  });
  if (!isUsageExempt(profile)) {
    return NextResponse.json({ error: "Tuỳ chỉnh giao diện dành cho Gói Tự luyện" }, { status: 403 });
  }

  const body = await request.json().catch(() => null);
  const prefs = parsePrefs(body);
  await prisma.profile.update({ where: { id: user.id }, data: { journalPrefs: prefs } });

  return NextResponse.json({ ok: true, prefs });
}
