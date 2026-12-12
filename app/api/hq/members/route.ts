import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db/prisma";
import { createAdminClient } from "@/lib/supabase/admin";
import { audit, requireHq } from "@/lib/hq/access";
import { HQ_PERMS } from "@/lib/hq/perms";
import { authInfo, tempPassword } from "@/lib/hq/members";

export const dynamic = "force-dynamic";

export interface HqMemberRow {
  userId: string;
  email: string;
  name: string;
  isAdmin: boolean;
  perms: string[];
  disabled: boolean;
  mustChangePassword: boolean;
  createdAt: string;
  lastSignIn: string | null;
  lastAction: string | null;
  stats: { created: number; submitted: number; approved: number; returned: number };
}

/** Danh sách sub-admin (và tài khoản admin đã khoá) kèm số liệu hoạt động. Chỉ admin tổng. */
export async function GET() {
  const gate = await requireHq("owner");
  if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });

  const members = await prisma.hqMember.findMany({ orderBy: { createdAt: "asc" } });
  const ids = members.map((m) => m.userId);
  const [auth, created, acts, last, reviewed] = await Promise.all([
    authInfo(ids),
    prisma.vocabDeck.groupBy({
      by: ["ownerId"],
      where: { ownerId: { in: ids }, libraryStatus: { not: null } },
      _count: { _all: true },
    }),
    prisma.hqAudit.groupBy({
      by: ["actorId", "action"],
      where: { actorId: { in: ids }, action: "deck.submit" },
      _count: { _all: true },
    }),
    prisma.hqAudit.groupBy({ by: ["actorId"], where: { actorId: { in: ids } }, _max: { at: true } }),
    // Bộ của người này được duyệt / bị trả lại (ai duyệt cũng được)
    prisma.$queryRaw<{ who: string; action: string; n: bigint }[]>`
      SELECT detail->>'requestedBy' AS who, action, count(*) AS n
      FROM hq_audit
      WHERE action IN ('deck.approve', 'deck.update_live', 'deck.return')
        AND detail->>'requestedBy' = ANY(${ids})
        AND (action = 'deck.return' OR (detail->>'wasPending')::boolean)
      GROUP BY 1, 2`,
  ]);
  const soBo = new Map(created.map((c) => [c.ownerId, c._count._all]));
  const soGui = new Map(acts.map((a) => [a.actorId, a._count._all]));
  const cuoi = new Map(last.map((l) => [l.actorId, l._max.at?.toISOString() ?? null]));
  const duyet = new Map<string, { approved: number; returned: number }>();
  for (const r of reviewed) {
    const x = duyet.get(r.who) ?? { approved: 0, returned: 0 };
    if (r.action === "deck.return") x.returned += Number(r.n);
    else x.approved += Number(r.n);
    duyet.set(r.who, x);
  }

  const rows: HqMemberRow[] = members.map((m) => ({
    userId: m.userId,
    email: m.email,
    name: m.name,
    isAdmin: auth.get(m.userId)?.role === "admin",
    perms: m.perms,
    disabled: m.disabled,
    mustChangePassword: m.mustChangePassword,
    createdAt: m.createdAt.toISOString(),
    lastSignIn: auth.get(m.userId)?.lastSignIn ?? null,
    lastAction: cuoi.get(m.userId) ?? null,
    stats: {
      created: soBo.get(m.userId) ?? 0,
      submitted: soGui.get(m.userId) ?? 0,
      approved: duyet.get(m.userId)?.approved ?? 0,
      returned: duyet.get(m.userId)?.returned ?? 0,
    },
  }));
  return NextResponse.json({ members: rows });
}

const permKeys = HQ_PERMS.map((p) => p.key) as [string, ...string[]];
const createInput = z.object({
  email: z.string().trim().toLowerCase().email("Email không hợp lệ"),
  name: z.string().trim().min(1, "Nhập tên").max(80),
  perms: z.array(z.enum(permKeys)).default([]),
});

/** Tạo sub-admin: tài khoản email + mật khẩu tạm (hiện một lần). Chỉ admin tổng. */
export async function POST(req: NextRequest) {
  const gate = await requireHq("owner");
  if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });
  const parsed = createInput.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" }, { status: 400 });
  }
  const { email, name, perms } = parsed.data;
  const password = tempPassword();

  let admin: ReturnType<typeof createAdminClient>;
  try {
    admin = createAdminClient();
  } catch (e) {
    return NextResponse.json({ error: e instanceof Error ? e.message : String(e) }, { status: 500 });
  }
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    app_metadata: { role: "staff" },
    user_metadata: { full_name: name, display_name: name },
  });
  if (error || !data.user) {
    const taken = /already|registered|exists/i.test(error?.message ?? "");
    return NextResponse.json(
      { error: taken ? "Email này đã có tài khoản trên hệ thống. Dùng email khác." : error?.message ?? "Không tạo được tài khoản" },
      { status: taken ? 409 : 500 }
    );
  }
  const userId = data.user.id;
  try {
    await prisma.$transaction([
      prisma.profile.create({ data: { id: userId, role: "staff", displayName: name, acceptedAt: new Date() } }),
      prisma.hqMember.create({ data: { userId, email, name, perms: [...new Set(perms)], createdBy: gate.userId } }),
    ]);
  } catch (e) {
    // Không để lại tài khoản Auth mồ côi
    await admin.auth.admin.deleteUser(userId).catch(() => undefined);
    const msg = e instanceof Error ? e.message : String(e);
    console.error("[hq/members POST]", msg);
    return NextResponse.json({ error: `Lỗi máy chủ: ${msg}` }, { status: 500 });
  }
  await audit(gate.userId, "member.create", { targetUser: userId, detail: { email, name, perms } });
  return NextResponse.json({ ok: true, userId, email, password }, { status: 201 });
}
