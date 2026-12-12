import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { audit, requireHq } from "@/lib/hq/access";
import { HQ_PERMS } from "@/lib/hq/perms";
import { authInfo, lockAuth, unlockAuth } from "@/lib/hq/members";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

const permKeys = HQ_PERMS.map((p) => p.key) as [string, ...string[]];
const input = z.object({
  name: z.string().trim().min(1).max(80).optional(),
  perms: z.array(z.enum(permKeys)).optional(),
  disabled: z.boolean().optional(),
});

/** Đổi tên, cấp/thu quyền, khoá/mở khoá. Chỉ admin tổng; không tự khoá mình. */
export async function PATCH(req: NextRequest, { params }: Ctx) {
  const gate = await requireHq("owner");
  if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });
  const parsed = input.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });

  const { id } = await params;
  if (id === gate.userId) return NextResponse.json({ error: "Không tự sửa tài khoản của mình ở đây" }, { status: 400 });
  const m = await prisma.hqMember.findUnique({ where: { userId: id } });
  if (!m) return NextResponse.json({ error: "Không tìm thấy thành viên" }, { status: 404 });
  const isAdmin = (await authInfo([id])).get(id)?.role === "admin";

  const { name, perms, disabled } = parsed.data;
  if (isAdmin && (name !== undefined || perms !== undefined)) {
    return NextResponse.json({ error: "Tài khoản admin chỉ khoá hoặc mở khoá được" }, { status: 400 });
  }

  try {
    if (disabled === true && !m.disabled) await lockAuth(id);
    if (disabled === false && m.disabled) await unlockAuth(id);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ error: `Không đổi được trạng thái đăng nhập: ${msg}` }, { status: 500 });
  }

  const r = await prisma.hqMember.update({
    where: { userId: id },
    data: {
      ...(name !== undefined ? { name } : {}),
      ...(perms !== undefined ? { perms: [...new Set(perms)] } : {}),
      ...(disabled !== undefined ? { disabled } : {}),
    },
  });
  if (name !== undefined && name !== m.name) {
    await prisma.profile.update({ where: { id }, data: { displayName: name } }).catch(() => undefined);
    await audit(gate.userId, "member.rename", { targetUser: id, detail: { from: m.name, to: name } });
  }
  if (perms !== undefined && [...perms].sort().join() !== [...m.perms].sort().join()) {
    await audit(gate.userId, "member.perms", { targetUser: id, detail: { from: m.perms, to: r.perms } });
  }
  if (disabled !== undefined && disabled !== m.disabled) {
    await audit(gate.userId, disabled ? "member.lock" : "member.unlock", { targetUser: id });
  }
  return NextResponse.json({ ok: true });
}
