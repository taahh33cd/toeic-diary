import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/supabase/server";
import { prisma } from "@/lib/db/prisma";

/**
 * Các trang nhật ký chỉ dành cho học viên có mã (lịch học, đặt lịch, học phí,
 * BTVN). Tài khoản tự học không có các trang này → về trang Hôm nay của họ.
 */
export default async function EnrolledLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/auth/login?next=/journal");
  const profile = await prisma.profile.findUnique({
    where: { id: user.id },
    select: { studentCode: true },
  });
  if (!profile?.studentCode) redirect("/journal");
  return children;
}
