import Link from "next/link";
import { relativeDay, type Milestone } from "@/lib/journal/self/milestones";

const DOT: Record<Milestone["kind"], string> = {
  start: "var(--text-muted)", test: "#B4531F", part: "#2F7A55", streak: "#E8885C",
  estimate: "#B4531F", mistake: "#2F7A55", count: "#8A6A3C",
};

/**
 * Dòng thời gian cột mốc. Tài khoản dùng thử không thấy mốc lộ phân tích sâu
 * (điểm ước tính, lỗi giảm) — chỉ thấy một dòng nhắc có mốc đang khoá.
 */
export function MilestoneList({ items, locked, limit, now }: { items: Milestone[]; locked: boolean; limit?: number; now: Date }) {
  const visible = items.filter((m) => !locked || !m.deep);
  const hidden = items.length - visible.length;
  const shown = limit ? visible.slice(0, limit) : visible;
  if (!shown.length && !hidden) {
    return <p className="text-sm m-0" style={{ color: "var(--text-secondary)" }}>Cột mốc đầu tiên sẽ hiện khi bạn hoàn thành bài, đạt 80% một Part hoặc giữ chuỗi 7 ngày.</p>;
  }
  return (
    <ol className="list-none m-0 p-0 pl-5 flex flex-col gap-3" style={{ borderLeft: "2px dashed var(--border)" }}>
      {shown.map((m) => (
        <li key={m.key} className="relative text-sm">
          <span aria-hidden="true" className="absolute -left-[27px] top-1 w-3.5 h-3.5 rounded-full" style={{ background: DOT[m.kind] }} />
          <span className="block text-xs" style={{ color: "var(--text-muted)" }}>{relativeDay(m.at, now)}</span>
          <strong style={{ color: "var(--text-primary)" }}>{m.title}</strong>
          {m.detail && <span style={{ color: "var(--text-secondary)" }}> · {m.detail}</span>}
        </li>
      ))}
      {locked && hidden > 0 && (
        <li className="relative text-sm">
          <span aria-hidden="true" className="absolute -left-[27px] top-1 w-3.5 h-3.5 rounded-full" style={{ background: "var(--border)" }} />
          <span style={{ color: "var(--text-secondary)" }}>🔒 {hidden} cột mốc về điểm ước tính và lỗi giảm · </span>
          <Link href="/course/khoa-0" className="font-semibold" style={{ color: "var(--accent-primary)" }}>Mở bằng Gói Tự luyện</Link>
        </li>
      )}
    </ol>
  );
}
