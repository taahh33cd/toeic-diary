import Link from "next/link";
import { Sheet } from "@/components/journal/paper/Sheet";
import type { AbilityRow, ErrorRow } from "@/lib/journal/self/data";
import type { WeeklyRecap } from "@/lib/journal/self/recap";
import { abilityTone, fmtMinutes, partPracticeHref, rateChange, weakestRow } from "@/lib/journal/today/view";
import { Icon } from "./icons";
import { ACTION, NUM, ink, toneFill, toneInk, wash } from "./tone";
import s from "./today.module.css";

function Title({ children, aside }: { children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 flex-wrap">
      <h2 className="hand text-xl m-0" style={{ color: "var(--text-primary)" }}>{children}</h2>
      {aside}
    </div>
  );
}

function LockOverlay({ label }: { label: string }) {
  return (
    <div className="absolute inset-x-0 bottom-0 top-14 flex flex-col items-center justify-center gap-2.5 text-center px-4">
      <strong className="text-[15px] flex items-center gap-1.5" style={{ color: "var(--text-primary)" }}>
        <Icon name="lock" size={16} stroke={2.2} /> {label}
      </strong>
      <Link href="/course/khoa-0" className="paper-btn paper-btn--primary" style={{ borderRadius: 12, minHeight: 44 }}>Mở Gói Tự luyện</Link>
    </div>
  );
}

/**
 * % đúng từng Part trong 30 ngày, tô màu theo mức và làm nổi dòng yếu nhất.
 * Dùng thử: `rows` là bản mẫu, bị làm mờ (không bao giờ truyền dữ liệu thật).
 */
export function AbilityMap({ rows, locked, hasData, weakHref, weakReason }: {
  rows: AbilityRow[];
  locked: boolean;
  hasData: boolean;
  /** Link luyện điểm yếu cụ thể (từ việc gợi ý), nếu có */
  weakHref?: string;
  weakReason?: string;
}) {
  const shown = rows.filter((r) => r.key.startsWith("p") || r.value !== null);
  const weak = weakestRow(shown);
  return (
    <Sheet className={`${s.in} relative p-5 md:p-6`} style={{ animationDelay: ".24s" }}>
      <Title aside={<span className="text-xs" style={{ color: "var(--text-secondary)" }}>% đúng 30 ngày · so tuần trước</span>}>Bản đồ năng lực</Title>
      {!locked && !hasData ? (
        <div className="flex flex-wrap items-center gap-3 mt-3">
          <p className="text-sm m-0 flex-1" style={{ color: "var(--text-secondary)" }}>Luyện vài bài, mỗi Part bạn làm sẽ được tô lên bản đồ.</p>
          <Link href="/skills" className="paper-btn paper-btn--primary" style={{ borderRadius: 12, minHeight: 44 }}>Luyện đề Part 1–7</Link>
        </div>
      ) : (
        <>
          <div className={`${locked ? s.locked : ""} mt-3.5 grid gap-x-9 gap-y-1.5`} style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(300px, 100%), 1fr))" }} aria-hidden={locked || undefined}>
            {shown.map((r, i) => {
              const tone = abilityTone(r.value);
              const isWeak = !locked && weak?.key === r.key;
              return (
                <div
                  key={r.key}
                  className="grid items-center gap-2.5 px-2 py-1.5 rounded-xl"
                  style={{ gridTemplateColumns: "72px minmax(0,1fr) 44px 40px", background: isWeak ? wash("#B5483A", 12) : undefined }}
                >
                  <span className="text-sm font-bold" style={{ color: "var(--text-primary)" }}>{r.label}</span>
                  <span className="h-3 rounded-full overflow-hidden" style={{ background: "var(--bg-secondary, #ECE5DA)" }}>
                    <span className={`${s.bar} block h-full rounded-full`} style={{ width: `${r.value ?? 0}%`, background: toneFill(tone), animationDelay: `${0.3 + i * 0.07}s` }} />
                  </span>
                  <span className="text-right text-sm font-bold tabular-nums" style={{ color: toneInk(tone) }}>{r.value === null ? "—" : `${r.value}%`}</span>
                  <span className="text-xs font-bold tabular-nums" style={{ color: r.delta ? toneInk(r.delta > 0 ? "good" : "bad") : "var(--text-secondary)" }}>
                    {r.delta ? `${r.delta > 0 ? "▲" : "▼"}${Math.abs(r.delta)}` : r.value === null ? "" : "–"}
                  </span>
                </div>
              );
            })}
          </div>
          {!locked && weak && (weak.value ?? 100) < 75 && (
            <div className="flex flex-wrap items-center gap-3 mt-4 px-4 py-3 rounded-2xl" style={{ background: wash("#B5483A", 12) }}>
              <span className="text-sm" style={{ color: ink("#B5483A") }}>
                <strong>{weak.label} yếu nhất</strong>{weakReason ? ` · ${weakReason}` : ` · ${weak.value}% đúng`}
              </span>
              <Link
                href={weakHref ?? partPracticeHref(weak.key)}
                className="ml-auto min-h-[44px] px-5 inline-flex items-center rounded-xl font-bold text-sm no-underline"
                style={{ background: ACTION, color: "#fff" }}
              >
                Luyện ngay 10 phút
              </Link>
            </div>
          )}
          {locked && <LockOverlay label="Bản đồ năng lực của bạn" />}
        </>
      )}
    </Sheet>
  );
}

/** Lỗi gặp nhiều nhất tuần này; tỉ lệ lỗi giảm = xanh lá (tốt). */
export function ErrorsCard({ rows, locked }: { rows: (ErrorRow & { group?: string })[]; locked: boolean }) {
  return (
    <Sheet className="relative p-5 flex-[3_1_380px] min-w-0">
      <Title aside={<Link href="/journal/errors" className="text-[13px] font-semibold no-underline" style={{ color: ACTION }}>Nhật ký lỗi →</Link>}>Lỗi hay gặp tuần này</Title>
      {!locked && rows.length === 0 ? (
        <p className="text-sm mt-3 mb-0" style={{ color: "var(--text-secondary)" }}>Tuần này chưa ghi lỗi nào. Làm vài bài chép chính tả hoặc ngữ pháp, sổ sẽ tự ghi lại.</p>
      ) : (
        <ul className={`${locked ? s.locked : ""} list-none m-0 p-0 mt-3 flex flex-col gap-2`} aria-hidden={locked || undefined}>
          {rows.map((r) => {
            const ch = rateChange(r);
            return (
              <li key={`${r.group ?? ""}-${r.key}`}>
                <Link href={r.fixHref} className="flex items-center gap-2.5 px-3 py-2 rounded-xl no-underline" style={{ background: "var(--bg-secondary, #F5EFE6)", color: "var(--text-primary)" }}>
                  {r.group && <span className="text-[11px] font-bold px-2 py-0.5 rounded-full" style={{ background: "var(--paper-sheet, #fff)", color: "var(--text-secondary)" }}>{r.group}</span>}
                  <span className="flex-1 min-w-0 text-sm font-semibold truncate">{r.label}</span>
                  <span style={{ ...NUM, fontSize: 18 }}>{r.count}</span>
                  <span className="w-12 text-right text-xs font-bold" style={{ color: ch ? toneInk(ch < 0 ? "good" : "bad") : "var(--text-secondary)" }}>
                    {ch ? `${ch < 0 ? "▼" : "▲"}${Math.abs(ch)}%` : "–"}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      {locked && <LockOverlay label="Lỗi bạn hay mắc" />}
    </Sheet>
  );
}

/** Tổng kết tuần — thẻ nền sẫm, có nút chia sẻ. */
export function RecapCard({ recap, locked, startHref }: { recap: WeeklyRecap; locked: boolean; startHref: string }) {
  const est = !locked && recap.estimate?.delta ? recap.estimate.delta : null;
  return (
    <section className="rounded-[20px] p-5 flex flex-col gap-2 flex-[2_1_280px] min-w-0" style={{ background: "var(--journal-header-bg, #3D2B1F)", color: "#FFFDF6" }}>
      <span className="hand text-lg">Tuần {recap.weekNo}{recap.ongoing ? " · đang diễn ra" : ""}</span>
      {recap.minutes === 0 ? (
        <>
          <span className="text-sm" style={{ color: "#E9DCCB" }}>Chưa có buổi học nào. Học vài bài, tối Chủ nhật sổ gửi bạn trang tổng kết để chia sẻ.</span>
          <Link href={startHref} className="mt-auto self-start min-h-[44px] px-5 inline-flex items-center rounded-xl font-bold no-underline" style={{ background: "#F08A4B", color: "#3D2B1F" }}>
            Học bài đầu tiên
          </Link>
        </>
      ) : (
        <>
          <span style={{ ...NUM, fontSize: 32, lineHeight: 1.1 }}>
            {fmtMinutes(recap.minutes)}
            {est ? <span style={{ fontSize: 20, color: est > 0 ? "#8FD3AE" : "#F2A79B" }}> {est > 0 ? "+" : ""}{est} điểm</span> : null}
          </span>
          <span className="text-[13px]" style={{ color: "#E9DCCB" }}>
            {recap.daysStudied}/7 ngày · {recap.questions.toLocaleString("vi-VN")} câu
            {!locked && recap.bestPart ? ` · tiến bộ nhất ${recap.bestPart.label} +${recap.bestPart.delta}%` : ""}
          </span>
          <Link href={`/journal/recap?week=${recap.monday}`} className="mt-auto self-start min-h-[44px] px-5 inline-flex items-center rounded-xl font-bold no-underline" style={{ background: "#F08A4B", color: "#3D2B1F" }}>
            Xem &amp; chia sẻ
          </Link>
        </>
      )}
    </section>
  );
}
