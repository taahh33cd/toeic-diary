import Link from "next/link";
import { daysLeft, monthLabel } from "@/lib/journal/self/goal";
import type { SelfProfile, SelfToday as TodayData } from "@/lib/journal/self/today";
import { DestinationHero } from "@/components/journal/today/DestinationHero";
import { TodayCard } from "@/components/journal/today/TodayCard";
import { StreakCard, WeekCard } from "@/components/journal/today/SideCards";
import { AbilityMap, ErrorsCard, RecapCard } from "@/components/journal/today/Insights";
import { dateLabel, itemFromTask } from "@/components/journal/today/fromSelf";
import { ACTION, wash } from "@/components/journal/today/tone";
import { SAMPLE_ERRORS, SAMPLE_ROWS } from "./parts";

/** Trang Hôm nay của nhật ký tự học (tài khoản chưa có mã học viên). */
export function SelfToday({ profile, data, todayKey }: { profile: SelfProfile; data: TodayData; todayKey: string; now: Date }) {
  const { tasks, week, ability, topErrors, recap } = data;
  const locked = !profile.paid;
  const est = ability.estimate;
  const target = profile.target ?? 750;
  const left = profile.examMonth ? daysLeft(profile.examMonth, todayKey) : null;

  return (
    <div className="flex flex-col gap-4">
      {locked && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl px-4 py-3 text-sm" style={{ background: wash("#C4622D", 14), color: "var(--text-primary)" }}>
          <span className="flex-[1_1_200px]">Dùng thử còn <strong>{Math.ceil(profile.freeSecondsLeft / 60)} / 120 phút</strong></span>
          <span className="flex-[0_1_180px] h-2 rounded-full overflow-hidden" style={{ background: "var(--paper-sheet, #fff)" }}>
            <span className="block h-full rounded-full" style={{ width: `${(profile.freeSecondsLeft / 7200) * 100}%`, background: ACTION }} />
          </span>
          <Link href="/course/khoa-0" className="font-bold no-underline" style={{ color: ACTION }}>Mở Gói Tự luyện →</Link>
        </div>
      )}

      <DestinationHero
        label="ĐIỂM ƯỚC TÍNH"
        locked={locked}
        current={est ? { score: est.total, l: est.listening, r: est.reading, delta: est.delta } : null}
        start={profile.startScore ?? Math.min(target - 50, 400)}
        target={target}
        daysLeft={left}
        examLabel={profile.examMonth ? `Kỳ thi ${monthLabel(profile.examMonth).toLowerCase()}` : undefined}
        sourceLabel={est ? `Từ ${est.questions} câu trong 30 ngày` : undefined}
        editHref="/journal/account"
        empty={{ text: "Cần khoảng 20 câu Nghe và 20 câu Đọc trong 30 ngày. Một đề full cho kết quả chính xác nhất.", cta: "Luyện đề", href: "/skills" }}
      />

      <div className="flex flex-wrap gap-4 items-stretch">
        <div className="flex-[2_1_520px] min-w-0">
          <TodayCard name={profile.name.split(" ").slice(-1)[0]} dateLabel={dateLabel(todayKey)} items={tasks.map(itemFromTask)} />
        </div>
        <aside className="flex-[1_1_300px] min-w-0 flex flex-col gap-4">
          <StreakCard streak={profile.streak} level={profile.level} xpPct={profile.xpPct} xpToNext={profile.xpToNext} />
          <WeekCard days={week.days} minutes={week.minutes} prevMinutes={week.prevMinutes} plan={profile.minutesPerDay ?? 30} />
        </aside>
      </div>

      <AbilityMap
        rows={locked ? SAMPLE_ROWS : ability.rows}
        locked={locked}
        hasData={ability.hasData}
      />

      <div className="flex flex-wrap gap-4">
        <ErrorsCard rows={locked ? SAMPLE_ERRORS : topErrors} locked={locked} />
        <RecapCard recap={recap} locked={locked} startHref={tasks.find((t) => !t.done)?.href ?? "/dictation"} />
      </div>
    </div>
  );
}
