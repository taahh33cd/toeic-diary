import { ImageResponse } from "next/og";
import { prisma } from "@/lib/db/prisma";
import { getCurrentUser } from "@/lib/supabase/server";
import { isUsageExempt } from "@/lib/access";
import { defaultRecapMonday, isMondayKey, loadWeeklyRecap, recapTiles } from "@/lib/journal/self/recap";
import { RecapImage, loadOgFonts, RECAP_SIZE } from "@/components/journal/self/RecapImage";

export const runtime = "nodejs";

/** Ảnh tổng kết tuần 1080×1350 để chia sẻ — chỉ của chính người đang đăng nhập. */
export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const week = new URL(request.url).searchParams.get("week") ?? undefined;
  const monday = isMondayKey(week) ? week : defaultRecapMonday();

  const [r, profile, fonts] = await Promise.all([
    loadWeeklyRecap(user.id, monday),
    prisma.profile.findUnique({ where: { id: user.id }, select: { displayName: true, role: true, studentCode: true, enrolledCourses: true, premiumUntil: true } }),
    loadOgFonts(),
  ]);
  const name = (profile?.displayName ?? user.email?.split("@")[0] ?? "").split(" ").slice(-1)[0];
  const deep = isUsageExempt(profile);
  const highlight = r.milestones.find((m) => deep || !m.deep)?.title;
  return new ImageResponse(<RecapImage r={r} name={name} tiles={recapTiles(r, deep)} highlight={highlight} />, {
    ...RECAP_SIZE,
    headers: { "Cache-Control": "private, no-store" },
    fonts,
  });
}
