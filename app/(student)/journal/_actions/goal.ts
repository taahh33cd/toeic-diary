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

/**
 * Lưu kết quả Kiểm tra nhanh làm điểm bắt đầu của nhật ký — chỉ khi chưa có
 * điểm bắt đầu (không ghi đè điểm học viên đã chọn).
 */
export async function saveQuickTestStart(estimate: number): Promise<{ ok: boolean }> {
  const user = await getCurrentUser();
  if (!user || !Number.isFinite(estimate) || estimate < 10 || estimate > 990) return { ok: false };
  await prisma.profile.upsert({
    where: { id: user.id },
    create: { id: user.id, goalStartScore: Math.round(estimate) },
    update: {},
  });
  await prisma.profile.updateMany({ where: { id: user.id, goalStartScore: null }, data: { goalStartScore: Math.round(estimate) } });
  revalidatePath("/journal", "layout");
  return { ok: true };
}
