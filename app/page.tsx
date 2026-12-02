import { getCurrentUser } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export default async function RootPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/home");
  const role = user.app_metadata?.role as string | undefined;
  redirect(role === "admin" || role === "teacher" ? "/admin" : "/journal");
}
