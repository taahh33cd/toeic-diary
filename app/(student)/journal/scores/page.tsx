import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/supabase/server";
import { describeAttemptGroups, loadAttemptHistory, toClientAttempt } from "@/lib/journal/attempts";
import { ScoresClient } from "./_scores-client";
import { SelfResults } from "./_self-results";
import { prisma } from "@/lib/db/prisma";
import type { ClientAttempt, GroupMeta } from "@/components/results/ResultsParts";

export const metadata = { title: "Kết quả" };

/**
 * Trang Kết quả: điểm thi thật (nhập tay, đọc từ Firebase ở client) + mọi lượt
 * làm bài ở khu Luyện đề (Postgres, nạp ở đây). ?tab=errorlog / ?tab=paraphrase
 * là hai mục cũ đã gỡ — link cũ quay về trang này.
 */
export default async function ScoresPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const { tab } = await searchParams;
  if (tab === "errorlog" || tab === "paraphrase") redirect("/journal/scores");
  const user = await getCurrentUser();
  if (!user) redirect("/auth/login?next=/journal/scores");
  const { studentCode } = (await prisma.profile.findUnique({ where: { id: user.id }, select: { studentCode: true } })) ?? {};
  const self = !studentCode;

  let attempts: ClientAttempt[] | null = null;
  let groupMeta: GroupMeta[] = [];
  let attemptsError = false;

  try {
    const items = await loadAttemptHistory(user.id);
    attempts = items.map(toClientAttempt);
    // Tổng số đề mỗi dạng bài — "nên luyện gì tiếp" cần biết còn bao nhiêu đề
    // chưa làm. Catalog là JSON chỉ đọc được ở server.
    groupMeta = describeAttemptGroups([...new Set(items.map((i) => i.groupKey))]);
  } catch (err) {
    // Lỗi DB không được làm sập cả trang: điểm thi thật vẫn xem/nhập được.
    console.error("[journal/scores] loadAttemptHistory failed", err);
    attempts = [];
    attemptsError = true;
  }

  if (self) return <SelfResults attempts={attempts ?? []} groupMeta={groupMeta} attemptsError={attemptsError} />;
  return <ScoresClient attempts={attempts} groupMeta={groupMeta} attemptsError={attemptsError} />;
}
