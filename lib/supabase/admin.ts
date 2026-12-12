import { createClient } from "@supabase/supabase-js";

/** Supabase Admin client — dùng Service Role Key, chỉ dùng server-side. */
export function createAdminClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("Máy chủ thiếu SUPABASE_SERVICE_ROLE_KEY (thêm ở Vercel → Settings → Environment Variables rồi deploy lại)");
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    key,
    { auth: { autoRefreshToken: false, persistSession: false } },
  );
}
