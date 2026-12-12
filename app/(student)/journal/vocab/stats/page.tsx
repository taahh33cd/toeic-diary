import { redirect } from "next/navigation";

/** Trang Tiến độ đã gộp vào cuối trang Ôn tập. */
export default function VocabStatsPage() {
  redirect("/journal/vocab/on-tap#tien-do");
}
