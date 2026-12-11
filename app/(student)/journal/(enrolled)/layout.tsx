import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/supabase/server";
import { prisma } from "@/lib/db/prisma";

/**
 * Các trang nhật ký cần mã học viên (bài tập, lịch học, điểm…). Sổ từ vựng nằm
 * ngoài nhóm này để HV Khoá 0 chưa có mã vẫn dùng được.
 */
export default async function EnrolledLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/auth/login?next=/journal");
  const profile = await prisma.profile.findUnique({
    where: { id: user.id },
    select: { studentCode: true },
  });
  if (!profile?.studentCode) redirect("/auth/onboarding-incomplete");
  return children;
}
