import type { Metadata } from "next";
import { DeckList } from "@/components/hq/DeckList";

export const metadata: Metadata = { title: "Xưởng soạn bộ" };

export default function HqVocabPage() {
  return <DeckList />;
}
