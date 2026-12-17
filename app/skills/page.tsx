import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/supabase/server";
import { prisma } from "@/lib/db/prisma";
import { loadSkillsDashboard } from "@/lib/skills/dashboard-server";
import { SkillsOverview } from "@/components/skills/SkillsDashboard";

export const metadata: Metadata = { title: "Luyện đề — TOEIC" };

export default async function SkillsLanding() {
  const user = await getCurrentUser();
  if (!user) return null; // layout lo chuyển hướng

  const [profile, d] = await Promise.all([
    prisma.profile.findUnique({ where: { id: user.id }, select: { displayName: true } }).catch(() => null),
    loadSkillsDashboard(user.id),
  ]);
  const displayName = profile?.displayName ?? user.email?.split("@")[0] ?? "bạn";

  return <SkillsOverview d={d} displayName={displayName} />;
}
