import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/supabase/server";
import { loadAttemptDetail } from "@/lib/journal/attempts";
import { AttemptReviewClient } from "./_review-client";

type Props = { params: Promise<{ id: string }> };

export const metadata: Metadata = { title: "Xem lại bài đã làm" };

export default async function AttemptDetailPage({ params }: Props) {
  const { id } = await params;

  const user = await getCurrentUser();
  if (!user) redirect(`/auth/login?next=/journal/attempts/${id}`);

  // Chỉ lấy được lượt của chính mình — loadAttemptDetail lọc theo userId.
  const detail = await loadAttemptDetail(user.id, id);
  if (!detail) notFound();

  return (
    <AttemptReviewClient
      test={detail.test}
      config={detail.config}
      answers={detail.answers}
      marked={detail.marked}
      testHref={detail.item.testHref}
    />
  );
}
