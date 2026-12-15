import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/supabase/server";
import { prisma } from "@/lib/db/prisma";
import { isUsageExempt } from "@/lib/access";
import { addDays, vnDateKey, mondayOf } from "@/lib/roadmap/vn-date";
import { PageHeading } from "@/components/journal/paper/PageHeading";
import { Sheet } from "@/components/journal/paper/Sheet";
import { Delta, Locked } from "@/components/journal/self/parts";
import { ShareRecap } from "@/components/journal/self/ShareRecap";
import { MilestoneList } from "@/components/journal/self/Milestones";
import { defaultRecapMonday, fmtMinutes, isMondayKey, loadWeeklyRecap } from "@/lib/journal/self/recap";
import { loadMilestones } from "@/lib/journal/self/milestones";

export const metadata = { title: "Tổng kết tuần" };

async function load(userId: string, week: string | undefined) {
  const now = new Date();
  const today = vnDateKey(now);
  const thisMonday = mondayOf(today);
  const monday = isMondayKey(week) && week <= thisMonday ? week : defaultRecapMonday(today);
  const [recap, milestones, profile] = await Promise.all([
    loadWeeklyRecap(userId, monday, { withMilestones: false }),
    loadMilestones(userId, now),
    prisma.profile.findUnique({ where: { id: userId }, select: { role: true, studentCode: true, enrolledCourses: true, premiumUntil: true } }),
  ]);
  return { now, thisMonday, monday, recap, milestones, locked: !isUsageExempt(profile) };
}

/** Tổng kết một tuần + toàn bộ cột mốc. Dùng chung cho nhật ký tự học và học viên có mã. */
export default async function RecapPage({ searchParams }: { searchParams: Promise<{ [k: string]: string | string[] | undefined }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/auth/login?next=/journal/recap");
  const { week } = await searchParams;
  const { now, thisMonday, monday, recap: r, milestones, locked } = await load(user.id, typeof week === "string" ? week : undefined);
  const weekMilestones = milestones.filter((m) => vnDateKey(m.at) >= monday && vnDateKey(m.at) <= r.sunday && (!locked || !m.deep));
  const maxMin = Math.max(30, ...r.days.map((d) => d.minutes));
  const prev = addDays(monday, -7);
  const next = addDays(monday, 7);

  return (
    <div className="space-y-4">
      <PageHeading
        title="Tổng kết tuần"
        actions={
          <nav aria-label="Chọn tuần" className="flex items-center gap-1 text-sm">
            <Link href={`/journal/recap?week=${prev}`} className="paper-btn paper-btn--sm" style={{ borderRadius: 8, minHeight: 36 }} aria-label="Tuần trước">←</Link>
            <span className="px-2 font-semibold">Tuần {r.weekNo} · {r.label}</span>
            {next <= thisMonday
              ? <Link href={`/journal/recap?week=${next}`} className="paper-btn paper-btn--sm" style={{ borderRadius: 8, minHeight: 36 }} aria-label="Tuần sau">→</Link>
              : <span className="paper-btn paper-btn--sm" aria-hidden="true" style={{ borderRadius: 8, minHeight: 36, opacity: 0.35 }}>→</span>}
          </nav>
        }
      />

      <div className="flex flex-wrap gap-4 items-start">
        <section className="flex-[1_1_420px] min-w-0 rounded-[24px] p-6 md:p-8" style={{ background: "#3D2B1F", color: "#FFFDF6" }} aria-label={`Tổng kết tuần ${r.weekNo}`}>
          <div className="flex justify-between items-baseline gap-3 flex-wrap">
            <span className="hand text-2xl">Tuần {r.weekNo}{r.ongoing ? " (đang diễn ra)" : ""}</span>
            <span className="text-sm" style={{ color: "#E9DCCB" }}>{r.label}</span>
          </div>
          <div className="font-display font-bold leading-none mt-6" style={{ fontSize: "clamp(64px, 10vw, 110px)" }}>{fmtMinutes(r.minutes)}</div>
          <div className="text-sm mt-2" style={{ color: "#E9DCCB" }}>
            luyện TOEIC trong tuần{r.prevMinutes > 0 && r.minutes !== r.prevMinutes && (
              <> · <span className="font-semibold" style={{ color: r.minutes > r.prevMinutes ? "#8FD3B0" : "#F2C46D" }}>{r.minutes > r.prevMinutes ? "+" : "−"}{fmtMinutes(Math.abs(r.minutes - r.prevMinutes))}</span> so với tuần trước</>
            )}
          </div>
          <div className="grid grid-cols-7 gap-2 items-end h-28 mt-6 text-xs text-center" style={{ color: "#E9DCCB" }} role="img"
            aria-label={r.days.map((d) => `${d.label} ${d.minutes} phút`).join(", ")}>
            {r.days.map((d) => (
              <span key={d.key} className="flex flex-col justify-end h-full gap-1.5">
                <span className="block rounded-lg" style={{ height: `${Math.max(6, (d.minutes / maxMin) * 80)}px`, background: d.minutes > 0 ? "#E8885C" : d.future ? "transparent" : "#5A4333", border: d.future ? "1px dashed #6E4E38" : "none" }} />
                {d.label}
              </span>
            ))}
          </div>
          <div className="grid gap-3 mt-6" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))" }}>
            <div className="rounded-2xl p-4" style={{ background: "#4E3A2C" }}><div className="font-display text-3xl font-bold">{r.daysStudied}/7</div><div className="text-xs" style={{ color: "#E9DCCB" }}>ngày có học</div></div>
            <div className="rounded-2xl p-4" style={{ background: "#4E3A2C" }}><div className="font-display text-3xl font-bold">{r.questions.toLocaleString("vi-VN")}</div><div className="text-xs" style={{ color: "#E9DCCB" }}>câu đã làm</div></div>
            <div className="rounded-2xl p-4" style={{ background: "#4E3A2C" }}><div className="font-display text-3xl font-bold">{r.vocabReviews}</div><div className="text-xs" style={{ color: "#E9DCCB" }}>lượt ôn từ</div></div>
          </div>
        </section>

        <div className="flex-[1_1_320px] min-w-0 flex flex-col gap-4">
          <Sheet className="p-5">
            <h2 className="hand text-xl m-0 mb-3">Tiến bộ trong tuần</h2>
            <Locked locked={locked}>
              <ul className="list-none m-0 p-0 flex flex-col gap-2.5 text-sm">
                <li className="flex justify-between gap-3"><span>Điểm ước tính</span><strong>{locked ? "640 ▲15" : r.estimate ? <>{r.estimate.total} <Delta v={r.estimate.delta} /></> : "chưa đủ dữ liệu"}</strong></li>
                <li className="flex justify-between gap-3"><span>Tiến bộ nhất</span><strong>{locked ? "Part 3 ▲12%" : r.bestPart ? <>{r.bestPart.label} <Delta v={r.bestPart.delta} unit="%" /></> : "—"}</strong></li>
                <li className="flex justify-between gap-3"><span>Lỗi giảm nhiều nhất</span><strong className="text-right">{locked ? "Sót đuôi -ed −40%" : r.mistakeDrop ? `${r.mistakeDrop.label} −${r.mistakeDrop.pct}%` : "—"}</strong></li>
              </ul>
            </Locked>
          </Sheet>
          <Sheet className="p-5">
            <h2 className="hand text-xl m-0 mb-1">Chia sẻ tuần này</h2>
            <p className="text-xs mt-0 mb-3" style={{ color: "var(--text-muted)" }}>Ảnh dọc 1080×1350, hợp đăng Facebook, Instagram.</p>
            <ShareRecap week={monday} weekNo={r.weekNo} />
            {weekMilestones.length > 0 && (
              <p className="text-sm mt-3 mb-0">Cột mốc tuần này: <strong>{weekMilestones.map((m) => m.title).join(" · ")}</strong></p>
            )}
          </Sheet>
        </div>
      </div>

      <Sheet className="p-5">
        <h2 className="hand text-xl m-0 mb-4">Cột mốc</h2>
        <MilestoneList items={milestones} locked={locked} now={now} />
      </Sheet>
    </div>
  );
}
