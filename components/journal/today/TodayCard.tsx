"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Sheet } from "@/components/journal/paper/Sheet";
import { Icon, type IconKey } from "./icons";
import { ACTION, TEACHER, ink, wash } from "./tone";
import s from "./today.module.css";

const GOOD = "#2F7A55";
const BAD = "#B5483A";

export type SubTask = { id: string; label: string; done: boolean };

export type TodayItem = {
  key: string;
  href: string;
  title: string;
  /** Vì sao / khi nào — một dòng ngắn */
  reason?: string;
  /** Phút ước tính; không tính vào tổng với việc của giáo viên (lớp học) */
  minutes?: number;
  /** Chữ thay cho "~N phút" (vd "90 phút", "đã làm 12 câu") */
  meta?: string;
  tone: "bad" | "todo" | "teacher";
  done: boolean;
  icon: IconKey;
  /** Đầu việc tick được ngay tại chỗ (BTVN) */
  tasks?: SubTask[];
  tasksHint?: string;
};

function stripeOf(it: TodayItem) {
  if (it.done) return GOOD;
  return it.tone === "bad" ? BAD : it.tone === "teacher" ? TEACHER : ACTION;
}

/** Thẻ "Hôm nay": lời chào, vòng tiến độ, danh sách việc. */
export function TodayCard({
  name, dateLabel, items, onToggleTask, emptyText = "Hôm nay không có việc nào. Tranh thủ ôn lại từ vựng cũ nhé.",
}: {
  name: string;
  dateLabel: string;
  items: TodayItem[];
  onToggleTask?: (task: SubTask) => Promise<void> | void;
  emptyText?: string;
}) {
  const total = items.length;
  const doneCount = items.filter((i) => i.done).length;
  const left = total - doneCount;
  const allDone = total > 0 && left === 0;
  const mins = items.filter((i) => !i.done && i.tone !== "teacher").reduce((a, i) => a + (i.minutes ?? 0), 0);

  // Pháo giấy chỉ khi vừa tick xong việc cuối trong lần mở này — không bắn mỗi lần tải trang.
  const prev = useRef(allDone);
  const [burst, setBurst] = useState(0);
  useEffect(() => {
    if (allDone && !prev.current) setBurst((b) => b + 1);
    prev.current = allDone;
  }, [allDone]);

  const C = 163.4;
  const offset = total ? C * (1 - doneCount / total) : C;

  return (
    <Sheet stack className={`${s.in} relative overflow-hidden p-5 md:p-6 h-full`} style={{ animationDelay: ".08s" }}>
      <div className="flex items-center gap-4">
        <svg width="64" height="64" viewBox="0 0 64 64" role="img" aria-label={`Đã xong ${doneCount} trên ${total} việc`} className="shrink-0">
          <circle cx="32" cy="32" r="26" fill="none" stroke="var(--bg-secondary, #ECE5DA)" strokeWidth="7" />
          <circle
            className={s.ring}
            cx="32" cy="32" r="26" fill="none"
            stroke={allDone ? GOOD : ACTION}
            strokeWidth="7" strokeLinecap="round"
            strokeDasharray={C} strokeDashoffset={offset}
            transform="rotate(-90 32 32)"
          />
          <text x="32" y="37" textAnchor="middle" style={{ font: "700 15px var(--font-be-vietnam), sans-serif", fill: "var(--text-primary)" }}>
            {doneCount}/{total}
          </text>
        </svg>
        <div className="min-w-0">
          <h1 className="hand m-0 leading-tight" style={{ fontSize: "clamp(1.6rem, 1.2rem + 1.4vw, 2.1rem)", color: "var(--text-primary)" }}>
            Chào {name},
          </h1>
          <div className="text-sm font-semibold mt-0.5" style={{ color: allDone ? ink(GOOD) : ink("#C4622D") }}>
            {total === 0 ? "sổ hôm nay trống" : allDone ? "Xong hết việc hôm nay!" : `còn ${left} việc${mins ? ` · ~${mins} phút` : ""}`}
          </div>
        </div>
        <span className="ml-auto text-xs whitespace-nowrap self-start mt-1" style={{ color: "var(--text-secondary)" }}>{dateLabel}</span>
      </div>

      {total === 0 ? (
        <p className="text-sm mt-5 mb-0" style={{ color: "var(--text-secondary)" }}>{emptyText}</p>
      ) : (
        <ul className="list-none m-0 p-0 mt-4 flex flex-col gap-2">
          {items.map((it) => <Row key={it.key} it={it} onToggleTask={onToggleTask} />)}
        </ul>
      )}

      {burst > 0 && (
        <div key={burst} aria-hidden="true">
          {Array.from({ length: 22 }, (_, i) => (
            <span
              key={i}
              className={s.confetti}
              style={{
                left: `${((i * 37) % 96) + 2}%`,
                background: ["#C4622D", GOOD, "#E0A33A", TEACHER, "#F08A4B", "#8FD3AE"][i % 6],
                animationDelay: `${(i % 7) * 0.08}s`,
              }}
            />
          ))}
        </div>
      )}
      {allDone && (
        <div className={`${s.pop} mt-3.5 px-4 py-3 rounded-2xl font-bold flex items-center gap-2.5`} style={{ background: wash(GOOD), color: ink(GOOD) }}>
          <Icon name="trophy" size={20} stroke={2.2} /> Sổ sạch việc — giỏi lắm!
        </div>
      )}
    </Sheet>
  );
}

function Row({ it, onToggleTask }: { it: TodayItem; onToggleTask?: (t: SubTask) => Promise<void> | void }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const stripe = stripeOf(it);
  const hasTasks = !!it.tasks?.length && !!onToggleTask;
  const meta = it.meta ?? (it.minutes ? `~${it.minutes} phút` : undefined);

  async function toggle(t: SubTask) {
    if (busy || !onToggleTask) return;
    setBusy(t.id);
    try { await onToggleTask(t); } finally { setBusy(null); }
  }

  const box = (
    <span className="w-11 h-11 shrink-0 flex items-center justify-center" aria-hidden="true">
      {it.done ? (
        <span className={`${s.pop} w-[26px] h-[26px] rounded-lg flex items-center justify-center`} style={{ background: GOOD, color: "#fff" }}>
          <Icon name="check" size={16} stroke={3.2} />
        </span>
      ) : (
        <span className="w-[26px] h-[26px] rounded-lg" style={{ border: `2.5px solid ${stripe}`, background: "var(--paper-sheet, #fff)" }} />
      )}
    </span>
  );

  const body = (
    <>
      {box}
      <span className="w-[30px] h-[30px] shrink-0 rounded-[9px] flex items-center justify-center" style={{ background: "var(--paper-sheet, #fff)", color: stripe }}>
        <Icon name={it.icon} size={17} />
      </span>
      <span className="flex-1 min-w-0">
        <span
          className="block text-[15px] font-semibold"
          style={{ color: it.done ? "var(--text-secondary)" : "var(--text-primary)", textDecoration: it.done ? "line-through" : undefined }}
        >
          {it.title}
        </span>
        {(it.reason || meta) && (
          <span className="block text-xs mt-px" style={{ color: it.tone === "bad" && !it.done ? ink(BAD) : "var(--text-secondary)" }}>
            {it.reason}
            {it.reason && meta ? " · " : ""}
            {meta && <strong style={{ color: ink(stripe) }}>{meta}</strong>}
          </span>
        )}
        {it.done && <span className="sr-only"> (đã xong)</span>}
      </span>
    </>
  );

  const rowStyle = { background: wash(stripe, it.done ? 12 : 11), borderLeft: `5px solid ${stripe}` };

  return (
    <li>
      {hasTasks ? (
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className={`${s.task} w-full text-left flex items-center gap-2.5 pr-3 py-1 rounded-2xl`}
          style={{ ...rowStyle, border: "none", borderLeft: rowStyle.borderLeft, font: "inherit", cursor: "pointer" }}
        >
          {body}
          <span className="text-xs shrink-0 transition-transform" style={{ color: "var(--text-secondary)", transform: open ? "rotate(180deg)" : undefined }} aria-hidden="true">▾</span>
        </button>
      ) : (
        <Link href={it.href} className={`${s.task} flex items-center gap-2.5 pr-2 py-1 rounded-2xl no-underline`} style={rowStyle}>
          {body}
          <span
            className="w-10 h-10 shrink-0 rounded-xl flex items-center justify-center font-bold"
            style={{ background: it.done ? wash(GOOD, 30) : stripe, color: it.done ? ink(GOOD) : "#fff" }}
            aria-hidden="true"
          >
            →
          </span>
        </Link>
      )}

      {hasTasks && open && (
        <div className="pl-14 pr-3 pt-1 pb-2">
          {it.tasks!.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => toggle(t)}
              disabled={busy === t.id}
              className="flex items-center gap-2.5 w-full text-left min-h-[40px]"
              style={{ background: "none", border: "none", cursor: "pointer", opacity: busy === t.id ? 0.5 : 1, font: "inherit" }}
            >
              <span
                className={`${t.done ? s.pop : ""} w-[22px] h-[22px] shrink-0 rounded-md flex items-center justify-center`}
                style={t.done ? { background: GOOD, color: "#fff" } : { border: `2px solid ${stripe}` }}
                aria-hidden="true"
              >
                {t.done && <Icon name="check" size={13} stroke={3.2} />}
              </span>
              <span className="text-sm" style={{ color: t.done ? "var(--text-secondary)" : "var(--text-primary)", textDecoration: t.done ? "line-through" : undefined }}>
                {t.label}
              </span>
              <span className="sr-only">{t.done ? "(đã xong — bấm để bỏ)" : "(bấm để đánh dấu xong)"}</span>
            </button>
          ))}
          <Link href={it.href} className="inline-block text-xs mt-1.5 font-semibold" style={{ color: ACTION }}>
            {it.tasksHint ?? "Mở trang Nhiệm vụ để nộp bằng chứng →"}
          </Link>
        </div>
      )}
    </li>
  );
}
