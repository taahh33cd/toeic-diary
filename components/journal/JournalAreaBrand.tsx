"use client";

import { AreaBrand } from "@/components/shared/AreaBrand";
import { useJournalTheme } from "./ThemeProvider";

/** Góc trái bìa sổ: tên cuốn sổ do học viên đặt, hoặc "Journal · tên". */
export function JournalAreaBrand({ name }: { name?: string | null }) {
  const bookName = useJournalTheme().preview.bookName?.trim();
  return bookName
    ? <AreaBrand href="/journal" area={bookName} />
    : <AreaBrand href="/journal" area="Journal" name={name} />;
}
