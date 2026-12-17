import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/supabase/server";
import { loadSkillsDashboard } from "@/lib/skills/dashboard-server";
import { SkillsProgress } from "@/components/skills/SkillsProgress";

export const metadata: Metadata = { title: "Tiến độ Luyện đề — TOEIC" };

export default async function SkillsProgressPage() {
  const user = await getCurrentUser();
  if (!user) return null; // layout lo chuyển hướng
  return <SkillsProgress d={await loadSkillsDashboard(user.id)} />;
}
