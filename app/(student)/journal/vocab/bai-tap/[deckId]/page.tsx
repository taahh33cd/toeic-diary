import VocabHomework from "@/components/vocab/hw/VocabHomework";

export const metadata = { title: "Bài tập từ vựng" };

/** BTVN từ vựng dạng gói: Học + Luyện nhớ trong một link (lib/vocab/hw-pack.ts). */
export default async function VocabHomeworkPage({
  params,
  searchParams,
}: {
  params: Promise<{ deckId: string }>;
  searchParams: Promise<{ hw?: string | string[]; live?: string | string[] }>;
}) {
  const { deckId } = await params;
  const { hw, live } = await searchParams;
  // live=1: vào bằng mã phòng trên lớp (/on) → có phòng chờ của cuộc đua
  return <VocabHomework deckId={deckId} hwId={typeof hw === "string" ? hw : null} live={live === "1"} />;
}
