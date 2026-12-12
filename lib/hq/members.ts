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

const BAN_FOREVER = "876000h"; // ~100 năm

/** Khoá đăng nhập ở Supabase Auth và đá mọi phiên đang mở. */
export async function lockAuth(userId: string): Promise<void> {
  const { error } = await createAdminClient().auth.admin.updateUserById(userId, { ban_duration: BAN_FOREVER });
  if (error) throw new Error(error.message);
  await revokeSessions(userId);
}

export async function unlockAuth(userId: string): Promise<void> {
  const { error } = await createAdminClient().auth.admin.updateUserById(userId, { ban_duration: "none" });
  if (error) throw new Error(error.message);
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
  const admin = createAdminClient();
  const out = new Map<string, { lastSignIn: string | null; role: string | null }>();
  await Promise.all(
    ids.map(async (id) => {
      const { data } = await admin.auth.admin.getUserById(id);
      out.set(id, {
        lastSignIn: data.user?.last_sign_in_at ?? null,
        role: (data.user?.app_metadata?.role as string | undefined) ?? null,
      });
    })
  );
  return out;
}
