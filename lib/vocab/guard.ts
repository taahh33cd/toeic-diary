import { getCurrentUser } from "@/lib/supabase/server";
import { prisma } from "@/lib/db/prisma";
import { isUsageExempt } from "@/lib/access";

/**
 * Cờ `ok` là literal true/false để TypeScript hẹp được kiểu sau `if (!gate.ok)`.
 * Phân biệt bằng `error` không đủ: `error: string` có thể là chuỗi rỗng nên
 * truthiness check không loại được nhánh từ chối.
 */
export type VocabGate =
  | { ok: false; error: string; status: number }
  | { ok: true; userId: string; studentCode: string | null; role: string };

/**
 * Cổng quyền cho khu bộ thẻ. Giống /api/vocab/access: mở cho Khoá 0 trở lên
 * (isUsageExempt: giáo viên/admin, HV có mã, đã mua khoá, thuê bao còn hạn).
 *
 * Trả userId để các route dùng làm chủ sở hữu bộ thẻ, nên không route nào
 * được nhận ownerId từ body của client.
 */
export async function requireVocabUser(): Promise<VocabGate> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Chưa đăng nhập", status: 401 };

  const profile = await prisma.profile.findUnique({
    where: { id: user.id },
    select: { role: true, studentCode: true, enrolledCourses: true, premiumUntil: true },
  });
  if (!profile) return { ok: false, error: "Không tìm thấy hồ sơ", status: 403 };

  if (!isUsageExempt(profile)) {
    return { ok: false, error: "Tính năng này dành cho học viên Khoá 0 trở lên", status: 403 };
  }

  return {
    ok: true,
    userId: user.id,
    studentCode: profile.studentCode,
    role: profile.role,
  };
}
