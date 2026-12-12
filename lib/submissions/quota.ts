import { prisma } from "@/lib/db/prisma";

/** Gói Tự luyện: AI-graded Writing/Speaking submissions per calendar month (VN time). */
export const SELF_STUDY_AI_GRADES_PER_MONTH = 20;

/** First instant of the current month in Vietnam time (UTC+7). */
export function startOfMonthIct(now = new Date()): Date {
  const ict = new Date(now.getTime() + 7 * 3_600_000);
  return new Date(Date.UTC(ict.getUTCFullYear(), ict.getUTCMonth(), 1) - 7 * 3_600_000);
}

/** AI grades used this month — counted on `ai_graded_at`, like the daily cap. */
export function aiGradesThisMonth(userId: string): Promise<number> {
  return prisma.skillSubmission.count({
    where: { userId, aiGradedAt: { gte: startOfMonthIct() } },
  });
}

export const SELF_STUDY_TEACHER_ONLY_ERROR =
  "Phần này do giáo viên chấm — chỉ có trong khoá học có giáo viên. Gói Tự luyện gồm các phần AI chấm.";

export const SELF_STUDY_MONTHLY_CAP_ERROR =
  `Tháng này bạn đã dùng hết ${SELF_STUDY_AI_GRADES_PER_MONTH} lượt AI chấm của Gói Tự luyện. Lượt mới mở lại vào ngày 1 tháng sau.`;
