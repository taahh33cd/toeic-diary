import Link from "next/link";
import type { AbilityRow, ErrorRow, Estimate } from "@/lib/journal/self/data";

export const GOOD = "#2F7A55";
export const BAD = "#B5483A";

/** Tiêu đề nhỏ của một tờ, chữ viết tay. */
export function SheetTitle({ children, aside }: { children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 flex-wrap mb-3">
      <h2 className="hand text-xl m-0" style={{ color: "var(--text-primary)" }}>{children}</h2>
      {aside}
    </div>
  );
}

export function Delta({ v, unit = "", invert = false }: { v: number | null; unit?: string; invert?: boolean }) {
  if (v === null || v === 0) return <span style={{ color: "var(--text-muted)" }}>{v === 0 ? "–" : ""}</span>;
  const up = v > 0;
  const good = invert ? !up : up;
  return (
    <span className="font-semibold tabular-nums" style={{ color: good ? GOOD : BAD }}>
      {up ? "▲" : "▼"}{Math.abs(v)}{unit}
    </span>
  );
}

/**
 * Phần phân tích sâu của tài khoản dùng thử: hiện bản mẫu làm mờ + nút mở.
 * Không bao giờ nhận dữ liệu thật của người dùng (làm mờ bằng CSS vẫn đọc
 * được trong mã trang).
 */
export function Locked({ locked, children, label = "Phân tích chi tiết của Gói Tự luyện" }: { locked: boolean; children: React.ReactNode; label?: string }) {
  if (!locked) return <>{children}</>;
  return (
    <div className="relative">
      <div aria-hidden="true" style={{ filter: "blur(6px)", pointerEvents: "none", userSelect: "none" }}>{children}</div>
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 text-center px-4">
        <strong className="text-sm" style={{ color: "var(--text-primary)" }}>🔒 {label}</strong>
        <Link href="/course/khoa-0" className="paper-btn paper-btn--primary" style={{ borderRadius: 10, minHeight: 40 }}>
          Mở bằng Gói Tự luyện
        </Link>
      </div>
    </div>
  );
}

export function AbilityBars({ rows }: { rows: AbilityRow[] }) {
  return (
    <div className="grid gap-x-10 gap-y-2.5" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))" }}>
      {rows.map((r) => {
        const color = r.value === null ? "var(--border)" : r.value >= 75 ? GOOD : r.value >= 60 ? "var(--accent-primary)" : BAD;
        return (
          <div key={r.key} className="grid items-center gap-2.5 text-sm" style={{ gridTemplateColumns: "76px minmax(0,1fr) 44px 40px" }}>
            <span className="font-semibold">{r.label}</span>
            <span className="h-3 rounded-full overflow-hidden" style={{ background: "var(--bg-secondary)" }}>
              <span className="block h-full rounded-full" style={{ width: `${r.value ?? 0}%`, background: color }} />
            </span>
            <span className="text-right font-bold tabular-nums">{r.value === null ? "—" : `${r.value}%`}</span>
            <span className="text-xs"><Delta v={r.delta} /></span>
          </div>
        );
      })}
    </div>
  );
}

export function EstimateBlock({ e }: { e: Estimate }) {
  return (
    <div>
      <div className="flex items-end gap-3 flex-wrap">
        <span className="font-display font-bold leading-none" style={{ fontSize: 48, color: "var(--text-primary)" }}>{e.total}</span>
        <span className="text-sm pb-1"><Delta v={e.delta} /> <span style={{ color: "var(--text-muted)" }}>so với tuần trước</span></span>
      </div>
      <div className="text-sm mt-1.5" style={{ color: "var(--text-secondary)" }}>Nghe {e.listening} · Đọc {e.reading}</div>
      <div className="text-xs mt-2" style={{ color: "var(--text-muted)" }}>Tính từ {e.questions} câu trong 30 ngày qua · làm đề full để chính xác hơn</div>
    </div>
  );
}

export function ErrorList({ rows }: { rows: (ErrorRow & { group?: string })[] }) {
  return (
    <ul className="list-none m-0 p-0 flex flex-col gap-2.5 text-sm">
      {rows.map((r) => {
        const change = r.prev >= 3 ? Math.round(((r.count - r.prev) / r.prev) * 100) : null;
        return (
          <li key={`${r.group ?? ""}-${r.key}`} className="flex justify-between gap-3">
            <span>{r.group ? <span style={{ color: "var(--text-muted)" }}>{r.group} · </span> : null}{r.label}</span>
            <span className="whitespace-nowrap"><strong className="tabular-nums">{r.count}</strong>{change !== null && <> · <Delta v={change} unit="%" invert /></>}</span>
          </li>
        );
      })}
    </ul>
  );
}

// ── Bản mẫu cho tài khoản dùng thử (không phải dữ liệu thật) ──
export const SAMPLE_ROWS: AbilityRow[] = [
  ["Part 1", 92, 2], ["Part 2", 56, 6], ["Part 3", 80, 12], ["Part 4", 68, 3], ["Part 5", 74, -2],
  ["Part 6", 70, 1], ["Part 7", 58, 4], ["Speaking", 64, null], ["Writing", 60, 5],
].map(([label, value, delta]) => ({ key: String(label), label: String(label), value: value as number, delta: delta as number | null, questions: 0 }));
export const SAMPLE_ESTIMATE: Estimate = { total: 640, listening: 330, reading: 310, delta: 15, questions: 214 };
export const SAMPLE_ERRORS: (ErrorRow & { group: string })[] = [
  ["Sót đuôi -s, -ed", 9, 15, "Nghe"], ["Từ nhỏ bị nuốt", 7, 8, "Nghe"], ["Số, ngày, giờ", 5, 4, "Nghe"], ["12 Thì", 4, 4, "Ngữ pháp"],
].map(([label, count, prev, group]) => ({ key: String(label), label: String(label), count: count as number, prev: prev as number, weeks: [0, 0, 0, 0], fixLabel: "", fixHref: "#", group: String(group) }));
