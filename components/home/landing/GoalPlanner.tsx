"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { REFERENCE_MINUTES_PER_WEEK, REFERENCE_POINTS_PER_MONTH } from "@/lib/roadmap/config";
import { writeGuest } from "@/lib/quick-test/guest";

const INK = "#3D2B1F", BORDER = "#D9C9B8", CREAM = "#FFFDF6", TERRA = "#B4531F";

const CUR = [{ label: "Chưa biết", v: null }, { label: "~300", v: 300 }, { label: "~450", v: 450 }, { label: "~600", v: 600 }] as const;
const GOAL = [550, 650, 750, 850] as const;
const MONTHS = [2, 3, 4, 6] as const;

function Chips<T>({ label, items, value, onPick, show }: { label: string; items: readonly T[]; value: T; onPick: (v: T) => void; show: (v: T) => string }) {
  return (
    <fieldset className="m-0 p-0 border-0">
      <legend className="text-[13px] mb-2" style={{ color: "#6B4C2A" }}>{label}</legend>
      <div className="flex flex-wrap gap-2">
        {items.map((it) => {
          const on = it === value;
          return (
            <button key={show(it)} type="button" aria-pressed={on} onClick={() => onPick(it)}
              className="min-h-[44px] px-4 rounded-full text-sm font-semibold"
              style={{ border: `1.5px solid ${on ? INK : BORDER}`, background: on ? INK : CREAM, color: on ? CREAM : INK }}>
              {show(it)}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

/** "YYYY-MM" n tháng sau tháng hiện tại (giờ máy khách — chỉ để điền sẵn). */
function monthsAhead(n: number): string {
  const d = new Date();
  d.setDate(1);
  d.setMonth(d.getMonth() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

/**
 * Đặt mục tiêu ngay trên home: tính số phút/ngày theo nhịp tham chiếu của lộ
 * trình. Bấm "Bắt đầu" thì giữ lựa chọn ở máy để form mục tiêu điền sẵn.
 */
export function GoalPlanner({ isLoggedIn }: { isLoggedIn: boolean }) {
  const [cur, setCur] = useState<(typeof CUR)[number]>(CUR[0]);
  const [goal, setGoal] = useState<(typeof GOAL)[number]>(750);
  const [months, setMonths] = useState<(typeof MONTHS)[number]>(4);
  const router = useRouter();

  const gap = goal - (cur.v ?? 400);
  const perStudyDay = (REFERENCE_MINUTES_PER_WEEK / 5) * ((gap / months) / REFERENCE_POINTS_PER_MONTH);
  const mins = Math.max(15, Math.round(perStudyDay / 5) * 5);
  const main = gap <= 0 ? "Đã gần mục tiêu" : `~${mins} phút/ngày`;
  let sub = gap <= 0 ? "Thử đặt mục tiêu cao hơn" : `5 ngày/tuần · ${Math.round(months * 4.3)} tuần · +${gap} điểm`;
  if (gap > 0 && mins > 90) sub = "Hơi gấp: nên lùi hạn thi hoặc học cả tuần";
  else if (gap > 0 && cur.v === null) sub += " · làm kiểm tra nhanh để chính xác hơn";

  function start() {
    writeGuest({ goal: { target: goal, examMonth: monthsAhead(months), minutesPerDay: Math.min(60, Math.max(15, Math.round(mins / 15) * 15)), startScore: cur.v } });
    router.push(isLoggedIn ? "/journal/account" : "/auth/register");
  }

  return (
    <div className="flex flex-col gap-4 h-full">
      <Chips label="Điểm hiện tại" items={CUR} value={cur} onPick={setCur} show={(c) => c.label} />
      <Chips label="Mục tiêu" items={GOAL} value={goal} onPick={setGoal} show={(g) => (g === 850 ? "850+" : String(g))} />
      <Chips label="Thi sau" items={MONTHS} value={months} onPick={setMonths} show={(m) => `${m} tháng`} />
      <div className="rounded-2xl px-5 py-4 mt-auto" style={{ background: INK, color: CREAM }} aria-live="polite">
        <div className="font-bold text-[28px]" style={{ fontFamily: "var(--font-lora, 'Lora', Georgia, serif)" }}>{main}</div>
        <div className="text-sm mt-1" style={{ color: "#E9DCCB" }}>{sub}</div>
      </div>
      <button type="button" onClick={start} className="rounded-xl py-3.5 font-bold text-white" style={{ background: TERRA, minHeight: 48 }}>
        Bắt đầu với mục tiêu này →
      </button>
    </div>
  );
}
