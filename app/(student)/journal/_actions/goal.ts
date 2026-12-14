"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db/prisma";
import { getCurrentUser } from "@/lib/supabase/server";
import { isValidGoal, type SelfGoal } from "@/lib/journal/self/goal";

/**
 * Lưu mục tiêu của nhật ký tự học (theo tài khoản). Học viên có mã dùng mục
 * tiêu trên Firebase nên không đi qua đây.
 */
export async function saveSelfGoal(goal: SelfGoal): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Bạn cần đăng nhập lại." };
  if (!isValidGoal(goal)) return { ok: false, error: "Mục tiêu chưa hợp lệ." };

  await prisma.profile.update({
    where: { id: user.id },
    data: {
      toeicTarget: goal.target,
      goalExamMonth: goal.examMonth,
      goalMinutesPerDay: goal.minutesPerDay,
      goalStartScore: goal.startScore,
      goalSetAt: new Date(),
    },
  });
  revalidatePath("/journal", "layout");
  return { ok: true };
}
