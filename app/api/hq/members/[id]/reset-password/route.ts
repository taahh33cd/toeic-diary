import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { audit, requireHq } from "@/lib/hq/access";
import { authInfo, revokeSessions, setPassword, tempPassword } from "@/lib/hq/members";

export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

/** Cấp mật khẩu tạm mới (hiện một lần), đăng xuất mọi thiết bị, bắt đổi khi vào lại. */
export async function POST(_req: NextRequest, { params }: Ctx) {
  const gate = await requireHq("owner");
  if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });
  const { id } = await params;
  const m = await prisma.hqMember.findUnique({ where: { userId: id } });
  if (!m) return NextResponse.json({ error: "Không tìm thấy thành viên" }, { status: 404 });
  if ((await authInfo([id])).get(id)?.role === "admin") {
    return NextResponse.json({ error: "Không đặt lại mật khẩu cho tài khoản admin" }, { status: 400 });
  }
  const password = tempPassword();
  try {
    await setPassword(id, password);
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : "Không đặt được mật khẩu" }, { status: 500 });
  }
  await revokeSessions(id);
  await prisma.hqMember.update({ where: { userId: id }, data: { mustChangePassword: true } });
  await audit(gate.userId, "member.reset_password", { targetUser: id });
  return NextResponse.json({ ok: true, email: m.email, password });
}
