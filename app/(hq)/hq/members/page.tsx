import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getHqActor } from "@/lib/hq/access";
import { Members } from "@/components/hq/Members";

export const metadata: Metadata = { title: "Thành viên" };

export default async function HqMembersPage() {
  const r = await getHqActor();
  if (!r.ok || !r.actor.isOwner) redirect("/hq/vocab");
  return <Members />;
}
