import Link from "next/link";
import { Sheet } from "@/components/journal/paper/Sheet";
import { pointsPerDay, trackPct } from "@/lib/journal/today/view";
import { CountUp } from "./CountUp";
import { Icon } from "./icons";
import { ACTION, NUM, ink, wash, toneInk } from "./tone";
import s from "./today.module.css";

export type HeroScore = { score: number; l?: number; r?: number; lDelta?: number | null; rDelta?: number | null; delta: number | null };

/**
 * Khối "Đích đến" trên cùng trang Hôm nay: điểm hiện tại, dải bắt đầu → mục
 * tiêu, số ngày tới kỳ thi. Dùng chung cho bản có mã và tự học.
 */
export function DestinationHero({
  label, current, locked = false, start, target, daysLeft, examLabel, sourceLabel, editHref, empty, children,
}: {
  /** "ĐIỂM GẦN NHẤT" / "ĐIỂM ƯỚC TÍNH" */
  label: string;
  current: HeroScore | null;
  locked?: boolean;
  start: number;
  target: number;
  daysLeft: number | null;
  /** "Thi 06/2027" — hiện khi đã qua hạn */
  examLabel?: string;
  sourceLabel?: string;
  editHref: string;
  /** Chưa có điểm: lời mời + nút */
  empty?: { text: string; cta: string; href: string };
  children?: React.ReactNode;
}) {
  const cur = locked ? null : current?.score ?? null;
  const pct = trackPct(cur, start, target);
  const reached = cur !== null && cur >= target;
  const perDay = pointsPerDay(cur, target, daysLeft);
  const overdue = daysLeft !== null && daysLeft < 0;

  return (
    <Sheet className={`${s.in} p-5 md:p-6`} style={{ borderTop: `5px solid ${ACTION}` }}>
      <div className="flex flex-wrap items-center gap-x-8 gap-y-5">
        <div className="shrink-0">
          <div className="text-xs font-bold tracking-wider" style={{ color: "var(--text-secondary)" }}>{label}</div>
          {locked ? (
            <div className="flex items-center gap-2.5 mt-1.5">
              <span style={{ ...NUM, fontSize: 60, lineHeight: 1, color: "var(--border)" }}>???</span>
              <Link href="/course/khoa-0" className="text-sm font-semibold max-w-[130px]" style={{ color: ACTION }}>
                Mở Gói Tự luyện để xem điểm ước tính
              </Link>
            </div>
          ) : current ? (
            <>
              <div className="flex items-baseline gap-2 mt-1">
                <span style={{ ...NUM, fontSize: "clamp(56px, 9vw, 72px)", lineHeight: 1, color: "var(--text-primary)" }}>
                  <CountUp value={current.score} />
                </span>
                <span style={{ ...NUM, fontSize: 22, color: "var(--text-secondary)" }}>/ {target}</span>
                <Delta v={current.delta} />
              </div>
              {(current.l !== undefined || current.r !== undefined) && (
                <div className="flex gap-4 mt-2 text-sm" style={{ color: "var(--text-secondary)" }}>
                  {current.l !== undefined && <span>Nghe <strong style={{ color: "var(--text-primary)" }}>{current.l}</strong> <Delta v={current.lDelta ?? null} small /></span>}
                  {current.r !== undefined && <span>Đọc <strong style={{ color: "var(--text-primary)" }}>{current.r}</strong> <Delta v={current.rDelta ?? null} small /></span>}
                </div>
              )}
            </>
          ) : empty ? (
            <div className="mt-1.5 max-w-[260px]">
              <div style={{ ...NUM, fontSize: 44, lineHeight: 1, color: "var(--border)" }}>— <span style={{ fontSize: 20 }}>/ {target}</span></div>
              <p className="text-sm mt-2 mb-2" style={{ color: "var(--text-secondary)" }}>{empty.text}</p>
              <Link href={empty.href} className="paper-btn paper-btn--primary" style={{ borderRadius: 10, minHeight: 40 }}>{empty.cta}</Link>
            </div>
          ) : null}
        </div>

        <div className="flex-[1_1_320px] min-w-0">
          <div className="relative h-3.5 rounded-full mt-8 mb-2" style={{ background: "var(--bg-secondary, #ECE5DA)" }}>
            <span
              className={`${s.bar} absolute inset-y-0 left-0 rounded-full`}
              style={{ width: `${pct}%`, background: reached ? "#2F7A55" : `linear-gradient(90deg, ${wash("#C4622D", 55)}, ${ACTION})` }}
            />
            <span className="absolute -top-6 left-0 text-xs" style={{ color: "var(--text-secondary)" }}>Bắt đầu {start}</span>
            {cur !== null && (
              <span
                className={`${s.pulse} absolute top-1/2 w-[22px] h-[22px] -mt-[11px] -ml-[11px] rounded-full`}
                style={{ left: `${pct}%`, background: reached ? "#2F7A55" : ACTION, border: "3px solid var(--paper-sheet, #fff)" }}
                aria-hidden="true"
              />
            )}
            <span className="absolute -right-1 -top-7 flex items-center gap-1 text-[13px] font-bold" style={{ color: ink("#C4622D") }}>
              <Icon name="flag" size={16} stroke={2.2} />{target}
            </span>
          </div>
          <span className="sr-only">{cur !== null ? `Đã đi được ${pct}% quãng đường tới mục tiêu ${target}` : ""}</span>

          <div className="flex flex-wrap gap-2 mt-4 text-[13px]">
            {reached && (
              <Chip color="#2F7A55"><Icon name="check" size={15} stroke={2.6} /> <strong>Đã đạt mục tiêu</strong></Chip>
            )}
            {daysLeft !== null && !overdue && (
              <Chip color="#C4622D"><Icon name="clock" size={15} stroke={2.2} /> <strong>{daysLeft} ngày</strong> tới kỳ thi</Chip>
            )}
            {overdue && (
              <Link href={editHref} className="no-underline"><Chip color="#B5483A"><Icon name="alert" size={15} stroke={2.2} /> {examLabel ? `${examLabel} đã qua` : "Đã qua hạn"} · <strong>đặt hạn mới</strong></Chip></Link>
            )}
            {!reached && cur !== null && (
              <Chip color="#C4622D">còn <strong>{target - cur} điểm</strong>{perDay ? ` · ~${perDay} điểm/ngày` : ""}</Chip>
            )}
            {sourceLabel && <span className="px-1 py-1.5 text-xs" style={{ color: "var(--text-secondary)" }}>{sourceLabel}</span>}
          </div>
        </div>

        <Link href={editHref} className="self-start text-sm font-semibold py-2 no-underline" style={{ color: ACTION }}>Sửa →</Link>
      </div>
      {children}
    </Sheet>
  );
}

function Chip({ color, children }: { color: string; children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full" style={{ background: wash(color), color: ink(color) }}>
      {children}
    </span>
  );
}

export function Delta({ v, small = false }: { v: number | null; small?: boolean }) {
  if (v === null || v === 0) return null;
  const tone = v > 0 ? "good" : "bad";
  return (
    <span className={`font-bold tabular-nums ${small ? "text-xs" : "text-sm"}`} style={{ color: toneInk(tone) }}>
      {v > 0 ? "▲" : "▼"}{Math.abs(v)}
    </span>
  );
}
