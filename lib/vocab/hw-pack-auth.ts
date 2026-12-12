import "server-only";

import { getCurrentUser } from "@/lib/supabase/server";
import { prisma } from "@/lib/db/prisma";

export type PackGate =
  | { ok: false; error: string; status: number }
  | { ok: true; userId: string; code: string };

/** Học viên có mã — BTVN nằm trong RTDB theo mã học viên. */
export async function requirePackStudent(): Promise<PackGate> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Chưa đăng nhập", status: 401 };
  const p = await prisma.profile.findUnique({ where: { id: user.id }, select: { studentCode: true } });
  if (!p?.studentCode) return { ok: false, error: "Bài tập này dành cho học viên có mã", status: 403 };
  return { ok: true, userId: user.id, code: p.studentCode };
}
