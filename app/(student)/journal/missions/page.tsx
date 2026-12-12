import { redirect } from "next/navigation";

/** Nhiệm vụ đã gộp vào trang Sổ từ vựng; giữ đường dẫn cho thông báo và bookmark cũ. */
export default function MissionsRedirect() {
  redirect("/journal/vocab");
}
