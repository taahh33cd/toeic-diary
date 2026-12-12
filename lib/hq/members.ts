import "server-only";
import { randomInt } from "node:crypto";
import { prisma } from "@/lib/db/prisma";
import { createAdminClient } from "@/lib/supabase/admin";

/** Mật khẩu tạm dễ đọc qua tin nhắn: bỏ các ký tự dễ nhầm (0/O, 1/l/I). */
export function tempPassword(len = 12): string {
  const abc = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  let s = "";
  for (let i = 0; i < len; i++) s += abc[randomInt(abc.length)];
  return s;
}

// Khoá/mở khoá ghi thẳng banned_until (đúng cột mà ban_duration của Supabase Auth đặt),
// để không phụ thuộc Service Role Key trên mọi project Vercel.
/** Khoá đăng nhập ở Supabase Auth (~100 năm) và đá mọi phiên đang mở. */
export async function lockAuth(userId: string): Promise<void> {
  await prisma.$executeRaw`UPDATE auth.users SET banned_until = now() + interval '100 years' WHERE id = ${userId}::uuid`;
  await revokeSessions(userId);
}

export async function unlockAuth(userId: string): Promise<void> {
  await prisma.$executeRaw`UPDATE auth.users SET banned_until = NULL WHERE id = ${userId}::uuid`;
}

/** Xoá phiên đăng nhập để thiết bị đang mở phải đăng nhập lại. */
export async function revokeSessions(userId: string): Promise<void> {
  await prisma
    .$executeRaw`DELETE FROM auth.sessions WHERE user_id = ${userId}::uuid`
    .catch((e) => console.error("[hq revokeSessions]", e));
}

export async function setPassword(userId: string, password: string): Promise<void> {
  const { error } = await createAdminClient().auth.admin.updateUserById(userId, { password });
  if (error) throw new Error(error.message);
}

/** Lần đăng nhập cuối + vai trò của các tài khoản (Supabase Auth). */
export async function authInfo(ids: string[]): Promise<Map<string, { lastSignIn: string | null; role: string | null }>> {
  const out = new Map<string, { lastSignIn: string | null; role: string | null }>();
  if (!ids.length) return out;
  const rows = await prisma.$queryRaw<{ id: string; role: string | null; last: Date | null }[]>`
    SELECT id::text AS id, raw_app_meta_data->>'role' AS role, last_sign_in_at AS last
    FROM auth.users WHERE id = ANY(${ids}::uuid[])`;
  for (const r of rows) out.set(r.id, { lastSignIn: r.last?.toISOString() ?? null, role: r.role });
  return out;
}
