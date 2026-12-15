"use client";

import Link from "next/link";
import { useProfile } from "@/hooks/useProfile";
import { useStudent } from "@/hooks/firebase/useStudent";
import { useHomework } from "@/hooks/firebase/useHomework";
import { useAutoDoneOnMount } from "@/lib/homework/client";
import { useHwViewed } from "@/hooks/firebase/useHwViewed";
import { useDayLinks } from "@/hooks/firebase/useDayLinks";
import { useGoal } from "@/hooks/firebase/useGoal";
import { useSubmissions } from "@/hooks/firebase/useSubmissions";
import { useClasses } from "@/hooks/firebase/useClasses";
import { Sheet } from "@/components/journal/paper/Sheet";
import { saveSubmission, removeSubmission } from "@/lib/firebase/helpers";
import { hwTasks, hwIsDone, overdueHomework } from "@/lib/journal/homework";
import { dayToNum } from "@/lib/schedule-day";
import type { ScheduleItem, Goal } from "@/lib/firebase/types";
import { daysUntilDeadline, deadlineLabel } from "@/lib/exam-goal";
import { latestScore, type ScorePoint } from "@/lib/journal/today/view";
import { MonthPartGoals, MonthGoalCelebration } from "@/components/journal/MonthPartGoals";
import { usePartGoals } from "@/hooks/usePartGoals";
import { vnMonth } from "@/lib/part-goals/core";
import { DestinationHero, type HeroScore } from "@/components/journal/today/DestinationHero";
import { TodayCard, type TodayItem, type SubTask } from "@/components/journal/today/TodayCard";
import { StreakCard, WeekCard } from "@/components/journal/today/SideCards";
import { AbilityMap, ErrorsCard, RecapCard } from "@/components/journal/today/Insights";
import { TeacherCorner, type TeacherNote } from "@/components/journal/today/TeacherCorner";
import { dateLabel, itemFromTask } from "@/components/journal/today/fromSelf";
import { ACTION } from "@/components/journal/today/tone";
import type { SwWorkStats, OnlineFull, EnrolledSelf } from "./page";

/** Buổi học lặp hằng tuần của lớp → các buổi cụ thể từ `fromDate`. */
function weeklyDates(day: string, time: string, className: string, classId: string, fromDate: string, count = 4): ScheduleItem[] {
  const dayNum = dayToNum(day);
  if (dayNum === null) return [];
  const [fy, fm, fd] = fromDate.split("-").map(Number);
  const cur = new Date(fy, fm - 1, fd);
  cur.setDate(cur.getDate() + ((dayNum - cur.getDay() + 7) % 7));
  const out: ScheduleItem[] = [];
  for (let i = 0; i < count; i++) {
    const key = `${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, "0")}-${String(cur.getDate()).padStart(2, "0")}`;
    out.push({ id: `cls_${classId}_${key}`, date: key, time, title: className });
    cur.setDate(cur.getDate() + 7);
  }
  return out;
}

/** Ngày hôm nay theo giờ VN, khi server chưa gửi. */
function vnToday() {
  return new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 10);
}

/** Điểm hiện tại cho khối Đích đến: lần thi gần nhất (tự nhập + online), kèm Nghe/Đọc so lần trước có đủ hai phần. */
function heroScore(list: ScorePoint[]): HeroScore | null {
  const last = latestScore(list);
  if (!last) return null;
  const prevLR = [...list]
    .filter((x) => x.date < last.date && x.l !== undefined && x.r !== undefined)
    .sort((a, b) => b.date.localeCompare(a.date))[0];
  return {
    score: last.score,
    delta: last.delta,
    l: last.l,
    r: last.r,
    lDelta: prevLR && last.l !== undefined ? last.l - (prevLR.l as number) : null,
    rDelta: prevLR && last.r !== undefined ? last.r - (prevLR.r as number) : null,
  };
}

function NoGoal() {
  return (
    <Sheet className="p-5 md:p-6" style={{ borderTop: `5px solid ${ACTION}` }}>
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <p className="hand m-0 leading-none" style={{ fontSize: "clamp(1.5rem, 1.2rem + 1.2vw, 2rem)", color: "var(--text-primary)" }}>Bạn chưa đặt mục tiêu điểm</p>
          <p className="text-sm mt-2 mb-0" style={{ color: "var(--text-secondary)" }}>Có con số cụ thể, mở sổ là biết còn cách đích bao xa.</p>
        </div>
        <Link href="/journal/scores" className="paper-btn paper-btn--primary" style={{ borderRadius: 12, minHeight: 44 }}>Đặt mục tiêu</Link>
      </div>
    </Sheet>
  );
}

function Skeleton() {
  return (
    <div className="flex flex-col gap-4 animate-pulse" aria-busy="true">
      <div className="paper-sheet h-48" />
      <div className="flex flex-wrap gap-4">
        <div className="paper-sheet h-80 flex-[2_1_520px]" />
        <div className="paper-sheet h-80 flex-[1_1_300px]" />
      </div>
      <div className="paper-sheet h-56" />
    </div>
  );
}

/** Trang Hôm nay của học viên có mã: phần giáo viên từ Firebase + phần học online từ server. */
export default function DashboardClient({ swWork, onlineFulls, self }: {
  swWork: SwWorkStats | null;
  onlineFulls: OnlineFull[];
  self: EnrolledSelf | null;
}) {
  const { profile, loading: profileLoading } = useProfile();
  const code = profile?.studentCode;
  const { student, loading: studentLoading } = useStudent(code);
  const { homework } = useHomework(code);
  useAutoDoneOnMount(!!code);
  const { goal, loading: goalLoading } = useGoal(code);
  const { submissions } = useSubmissions(code);
  const { classes } = useClasses();
  const { hwViewed } = useHwViewed(code);
  const { dayLinks } = useDayLinks(code);
  const partGoals = usePartGoals(null, !!code);

  if (profileLoading || studentLoading) return <Skeleton />;

  if (!code) {
    return (
      <div className="text-center py-16">
        <p className="font-semibold">Chưa có hồ sơ học viên</p>
        <p className="text-sm mt-1" style={{ color: "var(--text-secondary)" }}>Tài khoản chưa được liên kết mã học viên. Vui lòng liên hệ giáo viên.</p>
      </div>
    );
  }

  const td = self?.todayKey ?? vnToday();
  const today = self?.today ?? null;
  const thisMonthGoal = partGoals.months.find((m) => m.goal.month === vnMonth()) ?? null;
  const name = (student?.name ?? self?.profile.name ?? profile?.displayName ?? "bạn").trim().split(/\s+/).slice(-1)[0];

  // ── Lịch: lịch riêng + buổi lặp hằng tuần của lớp ──
  const schedule: ScheduleItem[] = [...(Array.isArray(student?.schedule) ? student!.schedule : [])];
  for (const cls of classes) {
    if (!cls.members?.includes(code)) continue;
    for (const slot of cls.weeklySchedule ?? []) schedule.push(...weeklyDates(slot.day, slot.time, cls.name, cls.id, td));
  }
  schedule.sort((a, b) => (a.date + (a.time ?? "")).localeCompare(b.date + (b.time ?? "")));
  const nextClass = schedule.find((x) => x.date >= td) ?? null;

  // ── Việc hôm nay: quá hạn → BTVN → việc sổ gợi ý → lớp hôm nay ──
  const items: TodayItem[] = [];
  const overdue = overdueHomework(homework, submissions, dayLinks, td).length;
  if (overdue > 0) {
    items.push({ key: "overdue", href: "/journal/vocab", title: `${overdue} bài quá hạn chưa nộp`, reason: "Nộp bù sớm đỡ dồn", tone: "bad", done: false, icon: "alert" });
  }
  const todayHw = homework.find((hw) => hw.date <= td && (!hw.endDate || hw.endDate >= td)) ?? null;
  if (todayHw) {
    const tasks = hwTasks(todayHw, submissions);
    if (tasks.length > 0) {
      const doneN = tasks.filter((t) => t.done).length;
      items.push({
        key: "homework",
        href: "/journal/vocab",
        title: `Bài tập về nhà · ${doneN}/${tasks.length} việc`,
        reason: todayHw.endDate && todayHw.endDate > td ? `Hạn ${todayHw.endDate.slice(8, 10)}/${todayHw.endDate.slice(5, 7)}` : "Hạn hôm nay",
        tone: "todo",
        done: hwIsDone(todayHw, submissions, dayLinks),
        icon: "book",
        tasks: tasks.map((t) => ({ id: t.fbKey, label: t.label, done: t.done })),
      });
    }
  }
  for (const t of today?.tasks ?? []) items.push(itemFromTask(t));
  for (const c of schedule.filter((x) => x.date === td)) {
    items.push({ key: `class_${c.id}`, href: "/journal/schedule", title: c.title.replace(/^📚\s*/, ""), reason: "Lớp học hôm nay", meta: c.time || undefined, tone: "teacher", done: false, icon: "cal" });
  }

  async function toggleTask(t: SubTask) {
    if (!code) return;
    if (t.done) await removeSubmission(code, t.id);
    else await saveSubmission(code, t.id, { ticked: true, updatedAt: new Date().toISOString() });
  }

  // ── Nhận xét mới nhất: nhận xét chung hoặc nhận xét ảnh/video bài nộp ──
  let note: TeacherNote | null = null;
  for (const c of Object.values((student?.comments ?? {}) as Record<string, { text: string; ts: number }>)) {
    if (c?.text?.trim() && (!note || c.ts > note.ts)) note = { text: c.text, ts: c.ts };
  }
  for (const [hwId, hv] of Object.entries(hwViewed)) {
    for (const n of Object.values(hv?.fileNotes ?? {})) {
      if (!n?.text?.trim() || (note && n.ts <= note.ts)) continue;
      const [, m, d] = (homework.find((h) => h.id === hwId)?.date ?? "").split("-");
      note = { text: n.text, ts: n.ts, hwLabel: d ? `${d}/${m}` : undefined };
    }
  }

  // ── Đích đến ──
  const g: Goal | null = goal;
  const manual: ScorePoint[] = (student?.scores ?? []).map((x) => ({ score: x.score, date: x.date, l: x.l, r: x.r }));
  const est = today?.ability.estimate ?? null;
  const hero = (() => {
    if (typeof g?.target === "number") {
      const list = [...manual, ...onlineFulls];
      const actual = heroScore(list);
      const earliest = list.length ? Math.min(...list.map((x) => x.score)) : null;
      const fallback = Math.min(g.target - 50, 400);
      return {
        label: actual ? "ĐIỂM GẦN NHẤT" : "ĐIỂM ƯỚC TÍNH",
        current: actual ?? (est ? { score: est.total, l: est.listening, r: est.reading, delta: est.delta } : null),
        source: actual ? undefined : est ? `Từ ${est.questions} câu luyện trong 30 ngày` : undefined,
        start: Math.min(fallback, earliest ?? fallback),
        target: g.target,
        deadline: g.deadline,
      };
    }
    if (g && (g.swTargetS !== undefined || g.swTargetW !== undefined)) {
      const list = (student?.swScores ?? []).map((x) => ({ score: x.total, date: x.date }));
      const target = (g.swTargetS ?? 0) + (g.swTargetW ?? 0);
      const earliest = list.length ? Math.min(...list.map((x) => x.score)) : null;
      return { label: "ĐIỂM S&W GẦN NHẤT", current: heroScore(list), source: undefined, start: Math.min(earliest ?? 0, Math.max(0, target - 100)), target, deadline: g.swDeadline };
    }
    return null;
  })();

  const locked = self ? !self.profile.paid : false;

  return (
    <div className="flex flex-col gap-4">
      {student?.frozen && (
        <div className="px-4 py-3 rounded-2xl text-sm" style={{ background: "color-mix(in srgb, #E0A33A 16%, transparent)", color: "var(--text-primary)" }}>
          <strong>Tài khoản đang tạm dừng.</strong> Liên hệ giáo viên để tiếp tục học.
        </div>
      )}

      {hero ? (
        <DestinationHero
          label={hero.label}
          current={hero.current}
          start={hero.start}
          target={hero.target}
          daysLeft={hero.deadline ? daysUntilDeadline(hero.deadline) : null}
          examLabel={hero.deadline ? `Hạn ${deadlineLabel(hero.deadline)}` : undefined}
          sourceLabel={hero.source}
          editHref="/journal/scores"
          empty={{ text: "Nhập điểm lần thi thử gần nhất để biết còn cách đích bao xa.", cta: "Nhập điểm", href: "/journal/scores" }}
        >
          {thisMonthGoal && <MonthPartGoals data={thisMonthGoal} />}
        </DestinationHero>
      ) : goalLoading ? (
        <div className="paper-sheet h-40 animate-pulse" aria-busy="true" />
      ) : (
        <NoGoal />
      )}
      {partGoals.celebrate && <MonthGoalCelebration month={partGoals.celebrate} onClose={partGoals.dismissCelebrate} />}

      <div className="flex flex-wrap gap-4 items-stretch">
        <div className="flex-[2_1_520px] min-w-0">
          <TodayCard name={name} dateLabel={dateLabel(td)} items={items} onToggleTask={toggleTask} />
        </div>
        {self && (
          <aside className="flex-[1_1_300px] min-w-0 flex flex-col gap-4">
            <StreakCard streak={self.profile.streak} level={self.profile.level} xpPct={self.profile.xpPct} xpToNext={self.profile.xpToNext} />
            {today && <WeekCard days={today.week.days} minutes={today.week.minutes} plan={self.profile.minutesPerDay ?? 30} />}
          </aside>
        )}
      </div>

      <TeacherCorner note={note} swPending={swWork?.pending ?? 0} swGraded={swWork?.graded ?? 0} nextClass={nextClass} todayKey={td} />

      {today && (
        <>
          <AbilityMap rows={today.ability.rows} locked={locked} hasData={today.ability.hasData} />
          <div className="flex flex-wrap gap-4">
            <ErrorsCard rows={today.topErrors} locked={locked} />
            <RecapCard recap={today.recap} locked={locked} startHref={today.tasks.find((t) => !t.done)?.href ?? "/dictation"} />
          </div>
        </>
      )}
    </div>
  );
}
