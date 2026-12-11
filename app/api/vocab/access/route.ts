import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isUsageExempt } from "@/lib/access";

export const dynamic = "force-dynamic";

export type VocabAccessReason = "ok" | "not_logged_in" | "free";

export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ canUse: false, reason: "not_logged_in" });
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role, student_code, enrolled_courses, premium_until")
      .eq("id", user.id)
      .single<{
        role: string;
        student_code: string | null;
        enrolled_courses: number[] | null;
        premium_until: string | null;
      }>();

    if (!profile) {
      return NextResponse.json({ canUse: false, reason: "not_logged_in" });
    }

    // Khoá 0 trở lên: staff, HV có mã, đã mua khoá, thuê bao Gói Tự luyện còn hạn
    const exempt = isUsageExempt({
      role: profile.role,
      studentCode: profile.student_code,
      enrolledCourses: profile.enrolled_courses ?? [],
      premiumUntil: profile.premium_until,
    });
    return NextResponse.json(exempt ? { canUse: true, reason: "ok" } : { canUse: false, reason: "free" });
  } catch (err) {
    console.error("[vocab/access]", err);
    // Fail open — don't block legitimate users due to infra error
    return NextResponse.json({ canUse: true, reason: "ok" });
  }
}
