import type { Metadata } from "next";
import { Suspense } from "react";
import { DeckList } from "@/components/hq/DeckList";

export const metadata: Metadata = { title: "Xưởng soạn bộ" };

export default function HqVocabPage() {
  // DeckList đọc bộ lọc từ đường dẫn (useSearchParams) nên cần Suspense
  return (
    <Suspense>
      <DeckList />
    </Suspense>
  );
}
