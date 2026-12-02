import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/db/prisma";
import { KHOA0_COURSE_ID } from "@/lib/payment/khoa0";

export const dynamic = "force-dynamic";

/**
 * GET /api/me/course-unlock
 * Tells the client whether to show the "unlocked" celebration popup:
 * - legacy lifetime Khoá 0 owner who hasn't seen it yet, or
 * - a Gói Tự luyện order paid after the last time they saw it (so every
 *   purchase/renewal gets its moment).
 */
export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ celebrate: false });

  const profile = await prisma.profile.findUnique({
    where: { id: user.id },
    select: { enrolledCourses: true, courseUnlockCelebratedAt: true, premiumUntil: true },
  });
  if (!profile) return NextResponse.json({ celebrate: false });

  const seen = profile.courseUnlockCelebratedAt;
  if (profile.enrolledCourses.includes(KHOA0_COURSE_ID)) {
    return NextResponse.json({ celebrate: seen === null });
  }

  if (!profile.premiumUntil || profile.premiumUntil.getTime() <= Date.now()) {
    return NextResponse.json({ celebrate: false });
  }
  const latest = await prisma.coursePurchase.findFirst({
    where: { userId: user.id, courseId: KHOA0_COURSE_ID, status: "paid" },
    orderBy: { paidAt: "desc" },
    select: { paidAt: true },
  });
  const celebrate = !!latest?.paidAt && (seen === null || latest.paidAt > seen);
  return NextResponse.json({ celebrate, premiumUntil: profile.premiumUntil });
}

/**
 * POST /api/me/course-unlock
 * Marks the celebration as seen (until the next paid order).
 */
export async function POST() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  await prisma.profile.update({
    where: { id: user.id },
    data: { courseUnlockCelebratedAt: new Date() },
  });

  return NextResponse.json({ ok: true });
}
