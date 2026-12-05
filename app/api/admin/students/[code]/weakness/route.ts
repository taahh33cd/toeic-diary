import { NextResponse, type NextRequest } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { requireGrader } from "@/lib/submissions/guard";
import { loadWeaknesses } from "@/lib/subskills/weakness-server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/admin/students/{code}/weakness — bảng điểm yếu của HV (cùng engine với /subskills). */
export async function GET(_req: NextRequest, ctx: { params: Promise<{ code: string }> }) {
  const gate = await requireGrader();
  if (gate.error) return NextResponse.json({ error: gate.error }, { status: gate.status });
  const { code } = await ctx.params;
  const profile = await prisma.profile.findUnique({ where: { studentCode: code }, select: { id: true } });
  if (!profile) return NextResponse.json({ state: "empty" });
  return NextResponse.json(await loadWeaknesses(profile.id));
}
