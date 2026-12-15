import { Sheet } from "@/components/journal/paper/Sheet";
import { fmtMinutes } from "@/lib/journal/today/view";
import { CountUp } from "./CountUp";
import { NUM, ink, toneInk } from "./tone";
import s from "./today.module.css";

const GOOD = "#2F7A55";
const WARN = "#E0A33A";

/** Chuỗi ngày học + Level. Mỗi thứ chỉ hiện ở đây — không lặp chỗ khác. */
export function StreakCard({ streak, level, xpPct, xpToNext }: { streak: number; level: number; xpPct: number; xpToNext: number }) {
  const lit = streak > 0;
  return (
    <section
      className="rounded-[20px] px-5 py-5 flex items-center gap-4"
      style={{ background: "var(--journal-header-bg, #3D2B1F)", color: "#FFFDF6" }}
    >
      <svg className={lit ? s.flame : undefined} width="46" height="54" viewBox="0 0 24 28" aria-hidden="true" style={{ opacity: lit ? 1 : 0.35 }}>
        <path d="M12 1c1 5 7 8 7 15a7 7 0 0 1-14 0c0-4 2-6 3-8 0 3 1 4 2 5 0-5 1-9 2-12z" fill="#F08A4B" />
        <path d="M12 13c.6 3 4 4 4 8a4 4 0 0 1-8 0c0-2 1-3 2-4 0 1 .5 2 1 2 0-3 .5-4 1-6z" fill="#FFD27A" />
      </svg>
      <div>
        <div style={{ ...NUM, fontSize: 40, lineHeight: 1 }}><CountUp value={streak} /></div>
        <div className="text-[13px]" style={{ color: "#E9DCCB" }}>{lit ? "ngày học liền" : "học hôm nay để bắt đầu chuỗi"}</div>
      </div>
      <div className="ml-auto text-right">
        <div className="hand text-[22px] leading-none" style={{ color: "#FFD27A" }}>Lv.{level}</div>
        <div className="w-24 h-1.5 rounded-full overflow-hidden mt-2 ml-auto" style={{ background: "rgba(255,255,255,.15)" }}>
          <span className={`${s.bar} block h-full`} style={{ width: `${Math.round(xpPct)}%`, background: "#FFD27A" }} />
        </div>
        <div className="text-[11px] mt-1.5" style={{ color: "#E9DCCB" }}>{xpToNext.toLocaleString("vi-VN")} XP nữa lên Lv.{level + 1}</div>
      </div>
    </section>
  );
}

export type WeekDay = { key: string; label: string; minutes: number; today: boolean; future: boolean };

/** Phút học từng ngày tuần này, so với kế hoạch mỗi ngày. */
export function WeekCard({ days, minutes, prevMinutes, plan }: { days: WeekDay[]; minutes: number; prevMinutes: number; plan: number }) {
  const max = Math.max(plan * 1.6, ...days.map((d) => d.minutes));
  const diff = minutes - prevMinutes;
  const met = days.filter((d) => !d.future && d.minutes >= plan).length;
  return (
    <Sheet className="p-5 flex-1">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="hand text-lg m-0" style={{ color: "var(--text-primary)" }}>Tuần này</h2>
        <span style={{ ...NUM, fontSize: 20, color: "var(--text-primary)" }}>
          {fmtMinutes(minutes)}{" "}
          {diff !== 0 && prevMinutes > 0 && (
            <span className="text-[13px] font-bold" style={{ fontFamily: "inherit", color: toneInk(diff > 0 ? "good" : "bad") }}>
              {diff > 0 ? "▲" : "▼"}{fmtMinutes(Math.abs(diff))}
            </span>
          )}
        </span>
      </div>
      <div
        className="grid grid-cols-7 gap-2 items-end h-24 mt-3.5"
        role="img"
        aria-label={`Phút học từng ngày: ${days.map((d) => `${d.label} ${d.minutes} phút`).join(", ")}`}
      >
        {days.map((d, i) => {
          const color = d.future ? "transparent" : d.minutes >= plan ? GOOD : d.minutes > 0 ? WARN : "var(--border)";
          return (
            <div key={d.key} className="flex flex-col items-center justify-end gap-1.5 h-full">
              <span
                className={`${s.col} block w-full rounded-t-lg rounded-b`}
                style={{
                  height: d.future ? 6 : Math.max(6, Math.round((d.minutes / max) * 70)),
                  background: color,
                  border: d.future ? "1.5px dashed var(--border)" : undefined,
                  outline: d.today ? `2px solid var(--accent-primary)` : undefined,
                  outlineOffset: 2,
                  animationDelay: `${0.2 + i * 0.06}s`,
                }}
                title={`${d.minutes} phút`}
              />
              <span className="text-[11px]" style={{ color: "var(--text-secondary)", fontWeight: d.today ? 700 : 500 }}>{d.label}</span>
            </div>
          );
        })}
      </div>
      <div className="flex flex-wrap gap-x-3.5 gap-y-1 mt-3 text-[11px]" style={{ color: "var(--text-secondary)" }}>
        <Legend color={GOOD}>đạt {plan}p</Legend>
        <Legend color={WARN}>chưa đủ</Legend>
        <Legend color="var(--border)">nghỉ</Legend>
        <span className="ml-auto font-semibold" style={{ color: met > 0 ? ink(GOOD) : "var(--text-secondary)" }}>{met}/7 ngày đạt</span>
      </div>
    </Sheet>
  );
}

function Legend({ color, children }: { color: string; children: React.ReactNode }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className="w-2.5 h-2.5 rounded-[3px]" style={{ background: color }} />
      {children}
    </span>
  );
}
