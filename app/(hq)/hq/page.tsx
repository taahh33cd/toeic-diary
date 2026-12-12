import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Dashboard } from "@/components/hq/Dashboard";
import { can, getHqActor } from "@/lib/hq/access";
import { DASHBOARD_PERMS } from "@/lib/hq/perms";

export const metadata: Metadata = { title: "Tổng quan" };

export default async function HqHome() {
  const r = await getHqActor();
  // Sub-admin chưa được cấp quyền xem số liệu: vào thẳng Xưởng soạn bộ
  if (!r.ok || !DASHBOARD_PERMS.some((p) => can(r.actor, p))) redirect("/hq/vocab");
  return <Dashboard />;
}
