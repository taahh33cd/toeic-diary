"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveSelfGoal } from "@/app/(student)/journal/_actions/goal";
import {
  START_OPTIONS, TARGET_OPTIONS, MINUTE_OPTIONS, UNKNOWN_START,
  examMonthOptions, feasibility, monthLabel, type SelfGoal,
} from "@/lib/journal/self/goal";

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className="min-h-[44px] px-4 rounded-full text-sm font-semibold transition-colors"
      style={{
        border: `1.5px solid ${on ? "var(--text-primary)" : "var(--border)"}`,
        background: on ? "var(--text-primary)" : "var(--bg-elevated)",
        color: on ? "var(--bg-elevated)" : "var(--text-primary)",
      }}
    >
      {children}
    </button>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="m-0 p-0 border-0">
      <legend className="text-xs mb-2" style={{ color: "var(--text-secondary)" }}>{title}</legend>
      <div className="flex flex-wrap gap-2">{children}</div>
    </fieldset>
  );
}

/**
 * Chọn mục tiêu: điểm hiện tại, điểm mục tiêu, tháng thi, phút mỗi ngày.
 * Báo ngay "vừa sức" hay "hơi gấp" theo nhịp tham chiếu của lộ trình.
 */
export function GoalForm({
  initial, todayKey, saveLabel = "Lưu mục tiêu →", next,
}: {
  initial: Partial<SelfGoal>;
  todayKey: string;
  saveLabel?: string;
  /** Đi đâu sau khi lưu; bỏ trống = ở lại trang, chỉ làm mới dữ liệu */
  next?: string;
}) {
  const months = examMonthOptions(todayKey, 8);
  const [start, setStart] = useState<number | null>(initial.startScore ?? null);
  const [target, setTarget] = useState<number>(initial.target ?? 750);
  const [examMonth, setExamMonth] = useState<string>(
    initial.examMonth && months.includes(initial.examMonth) ? initial.examMonth : months[3],
  );
  const [minutes, setMinutes] = useState<number>(initial.minutesPerDay ?? 30);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const goal: SelfGoal = { target, examMonth, minutesPerDay: minutes, startScore: start };
  const f = feasibility(goal, todayKey);
  const base = start ?? UNKNOWN_START;

  function save() {
    setError("");
    startTransition(async () => {
      const res = await saveSelfGoal(goal);
      if (!res.ok) { setError(res.error); return; }
      setSaved(true);
      if (next) router.push(next); else router.refresh();
    });
  }

  return (
    <div className="flex flex-wrap gap-6">
      <div className="flex-[1_1_440px] min-w-0 flex flex-col gap-5">
        <Group title="Điểm hiện tại">
          {START_OPTIONS.map((o) => (
            <Chip key={o.label} on={start === o.value} onClick={() => setStart(o.value)}>{o.label}</Chip>
          ))}
          {/* Điểm lấy từ bài kiểm tra nhanh / đề đã làm, không nằm trong các mức gợi ý */}
          {initial.startScore != null && !START_OPTIONS.some((o) => o.value === initial.startScore) && (
            <Chip on={start === initial.startScore} onClick={() => setStart(initial.startScore ?? null)}>~{initial.startScore} (đã đo)</Chip>
          )}
        </Group>
        <Group title="Mục tiêu">
          {TARGET_OPTIONS.map((t) => (
            <Chip key={t} on={target === t} onClick={() => setTarget(t)}>{t === 900 ? "900+" : t}</Chip>
          ))}
        </Group>
        <Group title="Thi vào">
          {months.map((m) => (
            <Chip key={m} on={examMonth === m} onClick={() => setExamMonth(m)}>{monthLabel(m)}</Chip>
          ))}
        </Group>
        <Group title="Mỗi ngày học được">
          {MINUTE_OPTIONS.map((m) => (
            <Chip key={m} on={minutes === m} onClick={() => setMinutes(m)}>{m} phút</Chip>
          ))}
        </Group>
      </div>

      <div
        className="flex-[1_1_260px] rounded-2xl p-6 flex flex-col gap-2"
        style={{ background: "#3D2B1F", color: "#FFFDF6" }}
        aria-live="polite"
      >
        <span className="hand text-lg">Kế hoạch của bạn</span>
        <span className="font-display text-5xl font-bold leading-none">{target} điểm</span>
        <span className="text-sm" style={{ color: "#E9DCCB" }}>
          {f.need > 0
            ? `+${f.need} điểm trong ${f.weeks} tuần · ${minutes} phút × 5 ngày/tuần`
            : "Bạn đã ở mức này, thử mục tiêu cao hơn"}
        </span>
        {f.need > 0 && (
          <span className="text-sm" style={{ color: f.ok ? "#8FD3B0" : "#F2C46D" }}>
            {f.ok
              ? "✓ Vừa sức"
              : `Hơi gấp: với ${minutes} phút/ngày dự kiến lên ~${Math.min(990, base + f.canGain)}. Tăng giờ học hoặc lùi kỳ thi.`}
          </span>
        )}
        {start === null && (
          <span className="text-xs" style={{ color: "#E9DCCB" }}>Chưa biết điểm: tạm tính từ ~{UNKNOWN_START}.</span>
        )}
        {error && <span className="text-sm" style={{ color: "#F2A99C" }}>{error}</span>}
        <button
          type="button"
          onClick={save}
          disabled={pending}
          className="mt-auto min-h-[48px] rounded-xl font-bold disabled:opacity-60"
          style={{ background: "#E8885C", color: "#3D2B1F" }}
        >
          {pending ? "Đang lưu…" : saved && !next ? "✓ Đã lưu" : saveLabel}
        </button>
      </div>
    </div>
  );
}
