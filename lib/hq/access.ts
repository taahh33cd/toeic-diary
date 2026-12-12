import "server-only";
import { cache } from "react";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { getCurrentUser } from "@/lib/supabase/server";
import { HQ_PERMS, type HqPerm } from "./perms";

/**
 * Ai đang dùng web admin (/hq):
 *  - admin tổng: app_metadata.role = "admin" — toàn quyền
 *  - sub-admin : app_metadata.role = "staff" + một dòng hq_members — soạn bộ,
 *                quyền khác do admin tổng cấp (perms)
 * Một dòng hq_members có disabled = true khoá luôn tài khoản đó (kể cả admin).
 */
export interface HqActor {
  userId: string;
  isOwner: boolean;
  perms: HqPerm[];
  name: string;
  email: string;
  mustChangePassword: boolean;
}

/** Không phải admin/sub-admin (vd giáo viên): layout chuyển về web giáo viên. */
export const NOT_HQ = "Tài khoản này không dùng được web admin";

type ActorResult = { ok: true; actor: HqActor } | { ok: false; error: string; status: number };

export const getHqActor = cache(async (): Promise<ActorResult> => {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: "Chưa đăng nhập", status: 401 };
  const role = user.app_metadata?.role as string | undefined;
  if (role !== "admin" && role !== "staff") {
    return { ok: false, error: NOT_HQ, status: 403 };
  }
  const member = await prisma.hqMember.findUnique({ where: { userId: user.id } });
  if (member?.disabled) return { ok: false, error: "Tài khoản đã bị khoá", status: 403 };

  if (role === "admin") {
    return {
      ok: true,
      actor: {
        userId: user.id,
        isOwner: true,
        perms: HQ_PERMS.map((p) => p.key),
        name: (user.user_metadata?.full_name as string | undefined) ?? user.email ?? "Admin",
        email: user.email ?? "",
        mustChangePassword: false,
      },
    };
  }
  if (!member) return { ok: false, error: "Tài khoản chưa được cấp quyền web admin", status: 403 };
  return {
    ok: true,
    actor: {
      userId: user.id,
      isOwner: false,
      perms: member.perms.filter((p): p is HqPerm => HQ_PERMS.some((x) => x.key === p)),
      name: member.name,
      email: member.email,
      mustChangePassword: member.mustChangePassword,
    },
  };
});

export function can(actor: HqActor, perm: HqPerm): boolean {
  return actor.isOwner || actor.perms.includes(perm);
}

type Gate = { ok: true; actor: HqActor; userId: string } | { ok: false; error: string; status: number };

/**
 * Chặn ở máy chủ cho mọi API web admin. `need`: một quyền, hoặc "owner".
 * Sub-admin còn mật khẩu tạm bị chặn tới khi đổi xong (trừ `allowTempPassword`).
 */
export async function requireHq(
  need?: HqPerm | HqPerm[] | "owner",
  opts: { allowTempPassword?: boolean } = {}
): Promise<Gate> {
  const r = await getHqActor();
  if (!r.ok) return r;
  const a = r.actor;
  if (a.mustChangePassword && !opts.allowTempPassword) {
    return { ok: false, error: "Đổi mật khẩu tạm trước khi dùng web admin", status: 403 };
  }
  if (need === "owner" && !a.isOwner) {
    return { ok: false, error: "Chỉ admin tổng làm được việc này", status: 403 };
  }
  if (need && need !== "owner") {
    const list = Array.isArray(need) ? need : [need];
    if (!list.some((p) => can(a, p))) {
      return { ok: false, error: "Bạn chưa được cấp quyền này", status: 403 };
    }
  }
  return { ok: true, actor: a, userId: a.userId };
}

export type AuditAction =
  | "deck.create" | "deck.edit" | "deck.delete" | "deck.submit" | "deck.approve"
  | "deck.return" | "deck.update_live" | "deck.unpublish"
  | "member.create" | "member.perms" | "member.lock" | "member.unlock"
  | "member.reset_password" | "member.rename" | "self.password";

/** Ghi nhật ký. Không bao giờ làm hỏng thao tác chính. */
export async function audit(
  actorId: string,
  action: AuditAction,
  extra: { deckId?: string; targetUser?: string; detail?: Prisma.InputJsonValue } = {}
): Promise<void> {
  await prisma.hqAudit
    .create({ data: { actorId, action, deckId: extra.deckId, targetUser: extra.targetUser, detail: extra.detail } })
    .catch((e) => console.error("[hq audit]", e));
}

/** Sửa bộ: ghi một dòng "deck.edit" mỗi 30 phút mỗi người mỗi bộ, khỏi ngập nhật ký vì tự lưu. */
export async function auditEdit(actorId: string, deckId: string): Promise<void> {
  const gan = await prisma.hqAudit.findFirst({
    where: { actorId, deckId, action: "deck.edit", at: { gt: new Date(Date.now() - 30 * 60_000) } },
    select: { id: true },
  });
  if (!gan) await audit(actorId, "deck.edit", { deckId });
}
