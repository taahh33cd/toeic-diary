import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/supabase/server";
import { prisma } from "@/lib/db/prisma";
import { isUsageExempt } from "@/lib/access";
import { addDays, vnDateKey } from "@/lib/roadmap/vn-date";
import { PageHeading } from "@/components/journal/paper/PageHeading";
import { Sheet } from "@/components/journal/paper/Sheet";
import { Delta, Locked } from "@/components/journal/self/parts";
import { loadAbility, loadHabits, type FamilyShare, type HabitBlock } from "@/lib/journal/self/data";

export const metadata = { title: "Thói quen học" };

const FAMILY_COLOR: Record<string, string> = {
  listening: "#C4622D", grammar: "#5A52A0", reading: "#2A7A5A", vocab: "#B06010",
  subskill: "#8A6A3C", speaking: "#3E6E99", writing: "#7A4E7E",
};
const FAMILY_HREF: Record<string, string> = {
  listening: "/dictation", grammar: "/grammar", reading: "/reading-practice", vocab: "/journal/vocab",
  subskill: "/subskills", speaking: "/skills/speaking", writing: "/skills/writing",
};
const HEAT = ["var(--bg-secondary)", "#F3C7A8", "#E8885C", "#B4531F"];
const level = (m: number) => (m <= 0 ? 0 : m < 15 ? 1 : m < 45 ? 2 : 3);
const fmtMin = (m: number) => (m >= 60 ? `${Math.floor(m / 60)}h${String(m % 60).padStart(2, "0")}` : `${m}p`);

const SAMPLE_BLOCKS: HabitBlock[] = [["5–9h", 66], ["9–12h", 58], ["12–15h", 63], ["15–18h", 61], ["18–21h", 72], ["21–24h", 81]].map(([label, a]) => ({ label: String(label), accuracy: a as number, items: 40 }));
const SAMPLE_SHARES: FamilyShare[] = [["listening", "Nghe", 45, 40], ["grammar", "Ngữ pháp", 25, 20], ["reading", "Đọc", 15, 25], ["vocab", "Từ vựng", 10, 10], ["writing", "Writing", 5, 5]]
  .map(([family, label, actual, recommended]) => ({ family: family as FamilyShare["family"], label: String(label), actual: actual as number, recommended: recommended as number }));

function ShareBar({ shares, pick }: { shares: FamilyShare[]; pick: "actual" | "recommended" }) {
  return (
    <div className="flex h-7 rounded-lg overflow-hidden text-[11px] font-semibold text-white" role="img"
      aria-label={shares.map((s) => `${s.label} ${s[pick]}%`).join(", ")}>
      {shares.filter((s) => s[pick] > 0).map((s) => (
        <span key={s.family} className="flex items-center pl-2 overflow-hidden whitespace-nowrap" style={{ width: `${s[pick]}%`, background: FAMILY_COLOR[s.family] }}>
          {s[pick] >= 12 ? `${s.label} ${s[pick]}%` : ""}
        </span>
      ))}
    </div>
  );
}

/** Thói quen học: lịch 26 tuần, phút học, khung giờ học tốt nhất, thời gian chia cho kỹ năng. */
export default async function HabitsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/auth/login?next=/journal/habits");
  const profile = await prisma.profile.findUnique({
    where: { id: user.id },
    select: { role: true, studentCode: true, enrolledCourses: true, premiumUntil: true, currentStreak: true, longestStreak: true, lastActiveDate: true, goalMinutesPerDay: true },
  });
  const locked = !isUsageExempt(profile);
  const ability = await loadAbility(user.id);
  const h = await loadHabits(user.id, ability);

  const today = vnDateKey();
  const last = profile?.lastActiveDate ? vnDateKey(profile.lastActiveDate) : null;
  const streak = last === today || last === addDays(today, -1) ? profile?.currentStreak ?? 0 : 0;
  const plan = (profile?.goalMinutesPerDay ?? 30) * 5;

  const blocks = locked ? SAMPLE_BLOCKS : h.blocks;
  const shares = locked ? SAMPLE_SHARES : h.shares;
  const best = locked ? SAMPLE_BLOCKS[5] : h.best;
  const gap = [...shares].sort((a, b) => (b.recommended - b.actual) - (a.recommended - a.actual))[0];
  const gapMinutes = gap ? Math.round(((gap.recommended - gap.actual) / 100) * (profile?.goalMinutesPerDay ?? 30)) : 0;
  const maxAcc = Math.max(1, ...blocks.map((b) => b.accuracy ?? 0));

  return (
    <div className="space-y-4">
      <PageHeading title="Thói quen học" note="Ước tính từ các bài bạn đã làm" />

      <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))" }}>
        <Sheet className="p-4">
          <div className="text-xs" style={{ color: "var(--text-muted)" }}>Chuỗi hiện tại</div>
          <div className="font-display text-3xl font-bold">{streak} ngày</div>
          <div className="text-xs" style={{ color: "var(--text-muted)" }}>dài nhất {profile?.longestStreak ?? 0} ngày</div>
        </Sheet>
        <Sheet className="p-4">
          <div className="text-xs" style={{ color: "var(--text-muted)" }}>Tuần này</div>
          <div className="font-display text-3xl font-bold">{fmtMin(h.weekMinutes)} <span className="text-sm font-sans"><Delta v={h.weekMinutes - h.prevWeekMinutes} unit="p" /></span></div>
          <div className="text-xs" style={{ color: "var(--text-muted)" }}>kế hoạch {fmtMin(plan)}</div>
        </Sheet>
        <Sheet className="p-4">
          <div className="text-xs" style={{ color: "var(--text-muted)" }}>Ngày học mỗi tuần</div>
          <div className="font-display text-3xl font-bold">{String(h.daysPerWeek).replace(".", ",")}</div>
          <div className="text-xs" style={{ color: "var(--text-muted)" }}>trung bình 8 tuần</div>
        </Sheet>
        <Sheet className="p-4">
          <div className="text-xs" style={{ color: "var(--text-muted)" }}>Chép chính tả: nộp đến khi đạt</div>
          <div className="font-display text-3xl font-bold">{h.retries.now !== null ? `${String(h.retries.now).replace(".", ",")} lần` : "—"}</div>
          <div className="text-xs" style={{ color: "var(--text-muted)" }}>
            {h.retries.now !== null && h.retries.prev !== null ? `trước đó ${String(h.retries.prev).replace(".", ",")} lần` : "60 ngày gần nhất"}
          </div>
        </Sheet>
      </div>

      <Sheet className="p-5">
        <div className="flex items-baseline justify-between flex-wrap gap-2 mb-3">
          <h2 className="hand text-xl m-0">26 tuần</h2>
          <span className="flex items-center gap-1 text-[11px]" style={{ color: "var(--text-muted)" }}>
            0 phút {HEAT.map((c) => <span key={c} className="w-3 h-3 rounded-[3px] inline-block" style={{ background: c }} />)} 45+ phút
          </span>
        </div>
        <div className="overflow-x-auto">
          <div className="grid gap-[3px] min-w-[520px]" style={{ gridTemplateRows: "repeat(7, 14px)", gridAutoFlow: "column", gridAutoColumns: "minmax(14px, 1fr)" }}
            role="img" aria-label={`Lịch học 26 tuần: ${h.heat.filter((d) => d.minutes > 0).length} ngày có học`}>
            {h.heat.map((d) => (
              <span key={d.key} title={`${d.key}: ${d.minutes} phút`} className="rounded-[3px]"
                style={{ background: d.future ? "transparent" : HEAT[level(d.minutes)] }} />
            ))}
          </div>
        </div>
      </Sheet>

      <div className="grid gap-4" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))" }}>
        <Sheet className="p-5">
          <h2 className="hand text-xl m-0 mb-1">Bạn học tốt nhất lúc</h2>
          <Locked locked={locked}>
            <div className="font-display text-2xl font-bold mb-3" style={{ color: "var(--accent-primary)" }}>
              {best ? `${best.label} · đúng ${best.accuracy}%` : "Chưa đủ dữ liệu"}
            </div>
            <div className="grid grid-cols-6 gap-2 items-end h-28 text-[11px] text-center" style={{ color: "var(--text-muted)" }}>
              {blocks.map((b) => (
                <span key={b.label} className="flex flex-col justify-end h-full">
                  <span className="block rounded-t-md" style={{ height: `${b.accuracy === null ? 4 : Math.max(6, (b.accuracy / maxAcc) * 80)}px`, background: best && b.label === best.label ? "#B4531F" : "var(--border)" }} />
                  {b.label}
                </span>
              ))}
            </div>
            <p className="text-xs mt-2 mb-0" style={{ color: "var(--text-muted)" }}>Cột = % đúng theo khung giờ · 30 ngày</p>
          </Locked>
        </Sheet>

        <Sheet className="p-5">
          <h2 className="hand text-xl m-0 mb-3">Thời gian chia cho từng kỹ năng</h2>
          <Locked locked={locked}>
            <div className="text-xs mb-1.5" style={{ color: "var(--text-secondary)" }}>Bạn đang học (30 ngày)</div>
            <ShareBar shares={shares} pick="actual" />
            <div className="text-xs mt-3 mb-1.5" style={{ color: "var(--text-secondary)" }}>Nên chia theo điểm yếu</div>
            <ShareBar shares={shares} pick="recommended" />
            <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] mt-2" style={{ color: "var(--text-muted)" }}>
              {shares.map((s) => <span key={s.family}><span style={{ color: FAMILY_COLOR[s.family] }}>■</span> {s.label}</span>)}
            </div>
            {gap && gapMinutes >= 5 && (
              <div className="mt-3 rounded-xl px-3.5 py-3 text-sm" style={{ background: "var(--accent-faint)" }}>
                Thêm khoảng <strong>{gapMinutes} phút {gap.label.toLowerCase()}</strong> mỗi ngày.{" "}
                <Link href={FAMILY_HREF[gap.family]} className="font-bold" style={{ color: "var(--accent-primary)" }}>Luyện ngay →</Link>
              </div>
            )}
          </Locked>
        </Sheet>
      </div>
    </div>
  );
}
