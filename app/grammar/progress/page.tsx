import { redirect } from "next/navigation";

// Tab "Tiến độ" đã gộp vào dashboard ở /grammar — giữ route để link cũ không gãy.
export default function GrammarProgressPage() {
  redirect("/grammar");
}
