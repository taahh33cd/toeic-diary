import type { Metadata } from "next";
import { DeckEditor } from "@/components/hq/DeckEditor";

export const metadata: Metadata = { title: "Soạn bộ" };

export default async function HqDeckPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <DeckEditor id={id} />;
}
