import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { cache } from "react";

/**
 * Supabase client cho phía SERVER (Server Components, API Routes, Server Actions).
 * Tự động đọc/ghi cookies từ request để duy trì session.
 *
 * Dùng: const supabase = await createClient()
 */
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Server Component không thể set cookies.
            // Middleware sẽ handle việc này.
          }
        },
      },
    }
  );
}

/**
 * User đã xác thực của request hiện tại.
 *
 * Bọc trong React cache() nên MỘT lượt render chỉ hỏi Supabase Auth một lần,
 * dù layout, page và các server component lồng bên trong cùng gọi. Trước đây
 * mỗi chỗ tự createClient() rồi getUser(): riêng layout + page đã là hai chuyến
 * gọi mạng (và hai lần nạp @supabase/ssr) cho mỗi lượt xem trang.
 *
 * Vẫn là getUser() như cũ — token vẫn được Supabase xác thực, chỉ gộp lại một
 * lần thay vì lặp. KHÔNG đổi sang getSession() (đọc cookie, không xác thực).
 *
 * Route handler mỗi lượt chỉ gọi một lần nên không cần đổi; cứ createClient()
 * như cũ.
 */
export const getCurrentUser = cache(async () => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user;
});
