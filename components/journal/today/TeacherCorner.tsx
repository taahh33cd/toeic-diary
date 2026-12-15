import Link from "next/link";
import { Icon } from "./icons";
import { TEACHER, ink, wash } from "./tone";
import s from "./today.module.css";

export type TeacherNote = { text: string; ts: number; hwLabel?: string };
export type NextClass = { date: string; time?: string; title: string };

function stripHtml(html: string) {
  return html.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
}

function daysBetween(fromKey: string, toKey: string) {
  return Math.round((Date.parse(`${toKey}T00:00:00Z`) - Date.parse(`${fromKey}T00:00:00Z`)) / 86_400_000);
}

/** Mọi thứ đến từ giáo viên — một tông xanh dương: nhận xét, bài chờ chấm, buổi học tới. */
export function TeacherCorner({ note, swPending, swGraded, nextClass, todayKey }: {
  note: TeacherNote | null;
  swPending: number;
  swGraded: number;
  nextClass: NextClass | null;
  todayKey: string;
}) {
  const title = ink(TEACHER);
  const soft = `color-mix(in srgb, ${TEACHER} 55%, var(--text-primary))`;
  const card = { background: wash(TEACHER, 13), border: `1px solid ${wash(TEACHER, 22)}` };
  const days = nextClass ? daysBetween(todayKey, nextClass.date) : null;
  const [, m, d] = nextClass?.date.split("-") ?? [];

  return (
    <div className={`${s.in} flex flex-wrap gap-4`} style={{ animationDelay: ".16s" }}>
      <section className="flex-[2_1_440px] min-w-0 rounded-[20px] p-5" style={card}>
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <h2 className="hand text-lg m-0" style={{ color: title }}>Thầy nhận xét</h2>
          {(swPending > 0 || swGraded > 0) && (
            <span className="flex gap-1.5 text-xs font-semibold">
              {swPending > 0 && (
                <Link href="/journal/submissions" className="px-2.5 py-1.5 rounded-full no-underline" style={{ background: wash("#E0A33A", 22), color: ink("#E0A33A") }}>
                  {swPending} bài chờ chấm
                </Link>
              )}
              {swGraded > 0 && (
                <Link href="/journal/submissions" className="px-2.5 py-1.5 rounded-full no-underline" style={{ background: wash("#2F7A55", 16), color: ink("#2F7A55") }}>
                  {swGraded} đã chấm
                </Link>
              )}
            </span>
          )}
        </div>
        {note ? (
          <div className="flex gap-3 mt-3.5 items-start">
            <span className="w-10 h-10 shrink-0 rounded-full flex items-center justify-center text-white" style={{ background: TEACHER }}>
              <Icon name="chat" size={18} />
            </span>
            <div className="flex-1 min-w-0 rounded-[4px_16px_16px_16px] px-3.5 py-3 text-sm leading-relaxed" style={{ background: "var(--paper-sheet, #fff)", color: "var(--text-primary)" }}>
              <p className="m-0 line-clamp-4">{stripHtml(note.text)}</p>
              <div className="text-xs mt-1.5" style={{ color: soft }}>
                {new Date(note.ts).toLocaleDateString("vi-VN", { day: "numeric", month: "numeric" })}
                {note.hwLabel ? ` · bài nộp ${note.hwLabel} · ` : " · "}
                <Link href={note.hwLabel ? "/journal/vocab" : "/journal/submissions"} style={{ color: title }}>Xem →</Link>
              </div>
            </div>
          </div>
        ) : (
          <p className="text-sm mt-3 mb-0" style={{ color: soft }}>
            Chưa có nhận xét. Nộp ảnh hoặc video bài làm ở mục <Link href="/journal/vocab" style={{ color: title }}>Nhiệm vụ</Link>, thầy xem xong sẽ ghi vào đây.
          </p>
        )}
      </section>

      <section className="flex-[1_1_260px] min-w-0 rounded-[20px] p-5 flex flex-col gap-3" style={card}>
        <h2 className="hand text-lg m-0" style={{ color: title }}>Buổi học tới</h2>
        {nextClass && days !== null ? (
          <div className="flex items-center gap-3.5">
            <span className="w-[60px] h-16 shrink-0 rounded-2xl flex flex-col items-center justify-center text-white" style={{ background: TEACHER }}>
              <span className="text-[11px] font-semibold">TH {Number(m)}</span>
              <span style={{ font: "700 26px/1 var(--font-lora), Georgia, serif" }}>{Number(d)}</span>
            </span>
            <div className="min-w-0">
              <div className="font-bold truncate" style={{ color: "var(--text-primary)" }}>{nextClass.title.replace(/^📚\s*/, "")}</div>
              <div className="text-[13px]" style={{ color: soft }}>
                {days === 0 ? "Hôm nay" : days === 1 ? "Ngày mai" : `Còn ${days} ngày`}
                {nextClass.time ? ` · ${nextClass.time}` : ""}
              </div>
            </div>
          </div>
        ) : (
          <p className="text-sm m-0" style={{ color: soft }}>Chưa có buổi nào được xếp.</p>
        )}
        <Link
          href="/journal/schedule?tab=booking"
          className="mt-auto min-h-[44px] flex items-center justify-center rounded-xl text-sm font-semibold no-underline"
          style={{ border: `1.5px solid ${TEACHER}`, color: title }}
        >
          Đặt lịch học bù
        </Link>
      </section>
    </div>
  );
}
