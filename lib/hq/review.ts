import "server-only";
import { prisma } from "@/lib/db/prisma";
import { sendPushToAdminSubs, sendPushToUser } from "@/lib/push";

type Payload = { title: string; body?: string; url?: string };

/** Admin tổng đang hoạt động (role admin, không bị khoá). */
export async function ownerIds(): Promise<string[]> {
  const [admins, locked] = await Promise.all([
    prisma.profile.findMany({ where: { role: "admin" }, select: { id: true } }),
    prisma.hqMember.findMany({ where: { disabled: true }, select: { userId: true } }),
  ]);
  const khoa = new Set(locked.map((l) => l.userId));
  return admins.map((a) => a.id).filter((id) => !khoa.has(id));
}

/** Push tới thiết bị của admin tổng. */
export async function pushOwners(payload: Payload, exceptUserId?: string): Promise<void> {
  const ids = (await ownerIds()).filter((id) => id !== exceptUserId);
  if (ids.length) await sendPushToAdminSubs(payload, ids).catch((e) => console.error("[hq push owners]", e));
}

/** Báo người duyệt: admin tổng (thiết bị admin) + sub-admin có quyền duyệt. Bỏ qua người gửi. */
export async function notifyReviewers(exceptUserId: string, payload: Payload): Promise<void> {
  const staff = await prisma.hqMember.findMany({
    where: { disabled: false, perms: { has: "review" }, userId: { not: exceptUserId } },
    select: { userId: true },
  });
  await Promise.all([
    pushOwners(payload, exceptUserId),
    ...staff.map((s) => sendPushToUser(s.userId, payload).catch(() => null)),
  ]);
}

/** Báo một người (sub-admin gửi duyệt) khi bộ được duyệt / trả lại. */
export async function notifyUser(userId: string, payload: Payload): Promise<void> {
  const m = await prisma.hqMember.findUnique({ where: { userId }, select: { disabled: true } });
  if (!m || m.disabled) return; // admin tổng tự duyệt bộ của mình, không cần báo
  await sendPushToUser(userId, payload).catch((e) => console.error("[hq review push user]", e));
}

/** Tên hiển thị cho một nhóm user id (sub-admin lấy từ hq_members, còn lại từ profiles). */
export async function namesOf(ids: (string | null | undefined)[]): Promise<Map<string, string>> {
  const uniq = [...new Set(ids.filter((x): x is string => !!x))];
  const out = new Map<string, string>();
  if (!uniq.length) return out;
  const [mem, prof] = await Promise.all([
    prisma.hqMember.findMany({ where: { userId: { in: uniq } }, select: { userId: true, name: true } }),
    prisma.profile.findMany({ where: { id: { in: uniq } }, select: { id: true, displayName: true, role: true } }),
  ]);
  for (const p of prof) out.set(p.id, p.displayName || (p.role === "admin" ? "Admin tổng" : "Không rõ"));
  for (const m of mem) out.set(m.userId, m.name);
  return out;
}
