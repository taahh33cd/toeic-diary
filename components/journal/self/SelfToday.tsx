import Link from "next/link";
import { Sheet } from "@/components/journal/paper/Sheet";
import { EmptyNote } from "@/components/journal/paper/EmptyNote";
import { daysLeft, monthLabel } from "@/lib/journal/self/goal";
import type { SelfProfile, SelfToday as TodayData } from "@/lib/journal/self/today";
import { fmtMinutes } from "@/lib/journal/self/recap";
import { MilestoneList } from "./Milestones";
import {
  AbilityBars, Delta, ErrorList, EstimateBlock, GOOD, Locked, SheetTitle,
  SAMPLE_ERRORS, SAMPLE_ESTIMATE, SAMPLE_ROWS,
} from "./parts";

const WEEKDAY = ["Chủ nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"];

function Circle({ big, small, color }: { big: string; small: string; color: string }) {
  return (
    <span className="w-[72px] h-[72px] rounded-full flex flex-col items-center justify-center hand" style={{ border: `2px solid ${color}`, color }}>
      <strong className="text-xl leading-none">{big}</strong>
      <span className="text-[11px] mt-0.5">{small}</span>
    </span>
  );
}

/** Trang Hôm nay của nhật ký tự học (tài khoản chưa có mã học viên). */
export function SelfToday({ profile, data, todayKey, now }: { profile: SelfProfile; data: TodayData; todayKey: string; now: Date }) {
  const { tasks, week, ability, topErrors, milestones, recap } = data;
  const locked = !profile.paid;
  const open = tasks.filter((t) => !t.done);
  const est = ability.estimate;

  // Dải mục tiêu: từ điểm bắt đầu tới mục tiêu, chấm ở điểm ước tính (nếu có và được xem)
  const target = profile.target ?? 750;
  const start = profile.startScore ?? Math.min(target - 50, 400);
  const nowScore = !locked && est ? est.total : null;
  const pctAt = (v: number) => Math.max(0, Math.min(100, ((v - start) / Math.max(1, target - start)) * 100));
  const left = profile.examMonth ? daysLeft(profile.examMonth, todayKey) : null;
  const perDay = nowScore !== null && left && left > 0 && target > nowScore ? ((target - nowScore) / left).toFixed(1).replace(".", ",") : null;

  const [y, m, d] = todayKey.split("-");
  const dayLabel = `${WEEKDAY[new Date(`${todayKey}T00:00:00Z`).getUTCDay()]}, ${d}/${m}/${y}`;
  const maxMin = Math.max(30, ...week.days.map((x) => x.minutes));
  const plan = profile.minutesPerDay ?? 30;
  const daysMet = week.days.filter((x) => !x.future && x.minutes >= plan).length;

  return (
    <div className="space-y-4">
      {locked && (
        <div className="flex flex-wrap items-center gap-3 rounded-2xl px-4 py-3 text-sm" style={{ background: "var(--accent-faint)", border: "1px solid var(--border)" }}>
          <span className="flex-[1_1_220px]">Dùng thử còn <strong>{Math.ceil(profile.freeSecondsLeft / 60)}/120 phút</strong></span>
          <span className="flex-[0_0_140px] h-2 rounded-full overflow-hidden" style={{ background: "var(--bg-elevated)" }}>
            <span className="block h-full" style={{ width: `${(profile.freeSecondsLeft / 7200) * 100}%`, background: "var(--accent-primary)" }} />
          </span>
          <Link href="/course/khoa-0" className="font-bold" style={{ color: "var(--accent-primary)" }}>Mở Gói Tự luyện →</Link>
        </div>
      )}

      {/* Mục tiêu */}
      <Sheet className="p-5 md:p-6" style={{ borderTop: "4px solid var(--accent-primary)" }}>
        <div className="flex flex-wrap items-center gap-6">
          <div>
            <div className="hand text-lg" style={{ color: "var(--text-primary)" }}>Mục tiêu</div>
            <div className="font-display font-bold leading-none" style={{ fontSize: 60, color: "var(--accent-primary)" }}>{target}</div>
          </div>
          <div className="flex-[1_1_420px] min-w-0">
            <div className="relative h-3 rounded-full mt-6 mb-2.5" style={{ background: "var(--bg-secondary)" }}>
              <span className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${nowScore !== null ? pctAt(nowScore) : 0}%`, background: "var(--accent-primary)" }} />
              <span className="absolute -top-5 left-0 text-xs" style={{ color: "var(--text-muted)" }}>Bắt đầu {profile.startScore ?? "—"}</span>
              {nowScore !== null && (
                <span className="absolute -top-6 text-sm font-bold" style={{ left: `${pctAt(nowScore)}%`, transform: "translateX(-50%)" }}>{nowScore}</span>
              )}
            </div>
            <div className="text-sm" style={{ color: "var(--text-secondary)" }}>
              {profile.examMonth ? `Thi ${monthLabel(profile.examMonth).toLowerCase()}` : "Chưa chọn tháng thi"}
              {left !== null && left >= 0 && ` · còn ${left} ngày`}
              {left !== null && left < 0 && " · đã qua tháng thi, đặt hạn mới nhé"}
              {perDay && ` · cần +${perDay} điểm/ngày`}
            </div>
          </div>
          <Link href="/journal/account" className="text-sm font-semibold py-2" style={{ color: "var(--accent-primary)" }}>Sửa mục tiêu →</Link>
        </div>
      </Sheet>

      {/* Lời chào + việc hôm nay */}
      <Sheet stack className="p-5 md:p-6">
        <div className="flex flex-wrap justify-between items-start gap-4">
          <div>
            <div className="text-xs" style={{ color: "var(--text-muted)" }}>{dayLabel}</div>
            <h1 className="hand m-0 mt-1" style={{ fontSize: "clamp(1.8rem, 1.3rem + 1.6vw, 2.3rem)", color: "var(--text-primary)" }}>
              Chào {profile.name.split(" ").slice(-1)[0]},
            </h1>
            <div className="text-sm" style={{ color: "var(--text-secondary)" }}>
              {open.length > 0 ? `hôm nay còn ${open.length} việc trong sổ` : "xong hết việc hôm nay rồi"}
            </div>
          </div>
          <div className="flex gap-3">
            <Circle big={String(profile.streak)} small="ngày liền" color="var(--accent-primary)" />
            <Circle big={`Lv.${profile.level}`} small={`${profile.totalXp.toLocaleString("vi-VN")} XP`} color="#4E7D63" />
          </div>
        </div>
        <div className="my-4" style={{ borderTop: "1px dashed var(--border)" }} />
        <ol className="list-none m-0 p-0 flex flex-col">
          {tasks.map((t) => (
            <li key={t.key} className="flex items-center gap-3.5 py-2.5">
              <span
                aria-hidden="true"
                className="w-[22px] h-[22px] shrink-0 rounded-[5px] flex items-center justify-center text-xs"
                style={t.done ? { border: "2px solid #4E7D63", background: "#E3F1E8", color: GOOD } : { border: "2px solid var(--text-muted)" }}
              >
                {t.done ? "✓" : ""}
              </span>
              <span className="flex-1 min-w-0 text-sm">
                <span className={t.done ? "line-through" : "font-semibold"} style={{ color: t.done ? "var(--text-muted)" : "var(--text-primary)" }}>{t.title}</span>
                {t.meta && <span style={{ color: "var(--text-muted)" }}> · {t.meta}</span>}
                {t.reason && !t.done && (
                  // Lý do từ điểm yếu ("vì …") tô đỏ; lời dẫn bài mở đầu thì để màu thường
                  <span className="block text-xs mt-0.5" style={{ color: t.reason.startsWith("vì") ? "#A33A2A" : "var(--text-secondary)" }}>{t.reason}</span>
                )}
                {t.done && <span className="sr-only"> (đã xong)</span>}
              </span>
              {!t.done && (
                <Link href={t.href} aria-label={`Làm: ${t.title}`} className="font-bold px-2 py-2" style={{ color: "var(--accent-primary)" }}>→</Link>
              )}
            </li>
          ))}
        </ol>
      </Sheet>

      {/* Điểm ước tính + tuần này */}
      <div className="grid gap-4" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))" }}>
        <Sheet className="p-5">
          <SheetTitle>Điểm ước tính</SheetTitle>
          <Locked locked={locked}>
            {locked ? <EstimateBlock e={SAMPLE_ESTIMATE} /> : est ? <EstimateBlock e={est} /> : (
              <EmptyNote icon="🎯" title="Chưa đủ dữ liệu" hint="Cần khoảng 20 câu Nghe và 20 câu Đọc trong 30 ngày. Một đề full cho kết quả chính xác nhất." actionLabel="Luyện đề" actionHref="/skills" />
            )}
          </Locked>
        </Sheet>
        <Sheet className="p-5">
          <SheetTitle aside={<span className="text-xs" style={{ color: "var(--text-muted)" }}>ước tính từ bài đã làm</span>}>Tuần này</SheetTitle>
          <div className="flex items-end gap-5 flex-wrap">
            <div className="font-display font-bold leading-none" style={{ fontSize: 44 }}>
              {Math.floor(week.minutes / 60) > 0 ? `${Math.floor(week.minutes / 60)}h${String(week.minutes % 60).padStart(2, "0")}` : `${week.minutes}p`}
              <span className="text-sm font-sans ml-2"><Delta v={week.minutes - week.prevMinutes} unit="p" /></span>
            </div>
            <div className="flex-[1_1_180px] grid grid-cols-7 gap-1.5 items-end h-16 text-[11px] text-center" style={{ color: "var(--text-muted)" }} role="img" aria-label={`Số phút học từng ngày tuần này: ${week.days.map((x) => `${x.label} ${x.minutes} phút`).join(", ")}`}>
              {week.days.map((x) => (
                <span key={x.key} className="flex flex-col justify-end h-full">
                  <span className="block rounded" style={{ height: `${Math.max(4, (x.minutes / maxMin) * 44)}px`, background: x.minutes > 0 ? (x.today ? "var(--accent-primary)" : "#E8885C") : "var(--bg-secondary)" }} />
                  <span className={x.today ? "font-bold" : ""}>{x.label}</span>
                </span>
              ))}
            </div>
          </div>
          <div className="text-xs mt-3" style={{ color: "var(--text-muted)" }}>Kế hoạch {plan} phút/ngày · đã đạt {daysMet} ngày tuần này</div>
        </Sheet>
      </div>

      {/* Bản đồ năng lực */}
      <Sheet className="p-5">
        <SheetTitle aside={<span className="text-xs" style={{ color: "var(--text-muted)" }}>% đúng 30 ngày · so với tuần trước</span>}>Bản đồ năng lực</SheetTitle>
        <Locked locked={locked}>
          {locked ? <AbilityBars rows={SAMPLE_ROWS} /> : ability.hasData ? <AbilityBars rows={ability.rows} /> : (
            <EmptyNote icon="🗺️" title="Bản đồ sẽ hiện khi bạn luyện đề" hint="Mỗi Part bạn làm sẽ được tô lên bản đồ, kèm mức tăng giảm so với tuần trước." actionLabel="Luyện đề Part 1–7" actionHref="/skills" />
          )}
        </Locked>
      </Sheet>

      {/* Lỗi hay gặp */}
      <Sheet className="p-5">
        <SheetTitle aside={<Link href="/journal/errors" className="text-xs font-semibold" style={{ color: "var(--accent-primary)" }}>Nhật ký lỗi →</Link>}>Lỗi hay gặp tuần này</SheetTitle>
        <Locked locked={locked}>
          {locked ? <ErrorList rows={SAMPLE_ERRORS} /> : topErrors.length ? <ErrorList rows={topErrors} /> : (
            <p className="text-sm m-0" style={{ color: "var(--text-secondary)" }}>Tuần này chưa ghi lỗi nào. Làm vài bài chép chính tả hoặc ngữ pháp, nhật ký sẽ tự ghi lại.</p>
          )}
        </Locked>
      </Sheet>

      {/* Cột mốc + tổng kết tuần */}
      <div className="grid gap-4" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))" }}>
        <Sheet className="p-5">
          <SheetTitle aside={<Link href="/journal/recap" className="text-xs font-semibold" style={{ color: "var(--accent-primary)" }}>Xem tất cả →</Link>}>Cột mốc</SheetTitle>
          <MilestoneList items={milestones} locked={locked} limit={4} now={now} />
        </Sheet>
        <section className="rounded-[20px] p-5 flex flex-col gap-2" style={{ background: "#3D2B1F", color: "#FFFDF6" }}>
          <span className="hand text-lg">Tổng kết tuần {recap.weekNo}{recap.ongoing ? " (đang diễn ra)" : ""}</span>
          {recap.minutes === 0 ? (
            <>
              <span className="text-sm" style={{ color: "#E9DCCB" }}>Tuần này chưa có buổi học nào. Học vài bài, tối Chủ nhật nhật ký sẽ gửi bạn trang tổng kết để chia sẻ.</span>
              <Link href={tasks.find((t) => !t.done)?.href ?? "/dictation"} className="mt-auto self-start font-bold rounded-xl px-4 py-3 no-underline" style={{ background: "#E8885C", color: "#3D2B1F" }}>
                Học bài đầu tiên
              </Link>
            </>
          ) : (
            <>
              <span className="font-display text-3xl font-bold">
                {fmtMinutes(recap.minutes)}{!locked && recap.estimate?.delta ? ` · ${recap.estimate.delta > 0 ? "+" : ""}${recap.estimate.delta} điểm` : ""}
              </span>
              <span className="text-sm" style={{ color: "#E9DCCB" }}>
                {recap.daysStudied}/7 ngày có học · {recap.questions.toLocaleString("vi-VN")} câu
                {!locked && recap.bestPart ? ` · tiến bộ nhất: ${recap.bestPart.label} +${recap.bestPart.delta}%` : ""}
              </span>
              <Link href={`/journal/recap?week=${recap.monday}`} className="mt-auto self-start font-bold rounded-xl px-4 py-3 no-underline" style={{ background: "#E8885C", color: "#3D2B1F" }}>
                Xem &amp; chia sẻ
              </Link>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
