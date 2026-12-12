import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { audit, requireHq } from "@/lib/hq/access";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const input = z
  .object({ password: z.string().min(8, "Mật khẩu cần ít nhất 8 ký tự").max(72), confirm: z.string() })
  .refine((v) => v.password === v.confirm, { message: "Hai lần nhập không khớp" });

/** Sub-admin đổi mật khẩu (bắt buộc ở lần đăng nhập đầu, sau khi được cấp mật khẩu tạm). */
export async function POST(req: NextRequest) {
  const gate = await requireHq(undefined, { allowTempPassword: true });
  if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });
  if (gate.actor.isOwner) {
    return NextResponse.json({ error: "Admin tổng đổi mật khẩu ở trang đăng nhập" }, { status: 400 });
  }
  const parsed = input.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" }, { status: 400 });
  }
  // Đổi bằng chính phiên đăng nhập (không dùng quyền quản trị): giữ phiên hiện tại, chỉ phiên khác bị đăng xuất
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    const msg = error.message;
    const same = /different|same/i.test(msg);
    const weak = /weak|pwned|short|characters/i.test(msg);
    return NextResponse.json(
      { error: same ? "Mật khẩu mới phải khác mật khẩu tạm" : weak ? "Mật khẩu quá yếu, chọn mật khẩu khác" : msg },
      { status: same || weak ? 400 : 500 }
    );
  }
  await prisma.hqMember.update({ where: { userId: gate.userId }, data: { mustChangePassword: false } });
  await audit(gate.userId, "self.password");
  return NextResponse.json({ ok: true });
}
