"use client";

import { AreaBrand } from "@/components/shared/AreaBrand";
import { useJournalTheme } from "./ThemeProvider";

/** Góc trái bìa sổ: tên cuốn sổ do học viên đặt, hoặc "Nhật ký · tên". */
export function JournalAreaBrand({ name }: { name?: string | null }) {
  const bookName = useJournalTheme().preview.bookName?.trim();
  return bookName
    ? <AreaBrand href="/journal" area={bookName} compactOnMobile />
    : <AreaBrand href="/journal" area="Nhật ký" name={name} compactOnMobile />;
}
