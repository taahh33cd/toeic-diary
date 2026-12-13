import { NextResponse, type NextRequest } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { requireVocabUser } from "@/lib/vocab/guard";
import { normSettings } from "@/lib/vocab/settings";

export const dynamic = "force-dynamic";

/** Tuỳ chỉnh Học / Ôn của người đang đăng nhập (chưa lưu thì trả mặc định). */
export async function GET() {
  const gate = await requireVocabUser();
  if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });
  const row = await prisma.vocabUserSettings.findUnique({ where: { userId: gate.userId }, select: { settings: true } });
  return NextResponse.json({ settings: normSettings(row?.settings) });
}

/** Lưu cả bộ tuỳ chỉnh. Server chuẩn hoá lại nên client gửi gì lạ cũng bị bỏ. */
export async function PUT(req: NextRequest) {
  const gate = await requireVocabUser();
  if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });
  const body = (await req.json().catch(() => null)) as { settings?: unknown } | null;
  if (!body || typeof body.settings !== "object") return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });
  const settings = normSettings(body.settings) as unknown as Prisma.InputJsonValue;
  await prisma.vocabUserSettings.upsert({
    where: { userId: gate.userId },
    create: { userId: gate.userId, settings },
    update: { settings },
  });
  return NextResponse.json({ ok: true, settings });
}
