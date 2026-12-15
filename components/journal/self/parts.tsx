import Link from "next/link";
import { type AbilityRow, type ErrorRow } from "@/lib/journal/self/data";

export const GOOD = "#2F7A55";
export const BAD = "#B5483A";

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

// ── Bản mẫu cho tài khoản dùng thử (không phải dữ liệu thật) ──
export const SAMPLE_ROWS: AbilityRow[] = [
  ["Part 1", 92, 2], ["Part 2", 56, 6], ["Part 3", 80, 12], ["Part 4", 68, 3], ["Part 5", 74, -2],
  ["Part 6", 70, 1], ["Part 7", 58, 4], ["Speaking", 64, null], ["Writing", 60, 5],
].map(([label, value, delta]) => ({ key: String(label), label: String(label), value: value as number, delta: delta as number | null, questions: 0 }));
export const SAMPLE_ERRORS: (ErrorRow & { group: string })[] = [
  ["Sót đuôi -s, -ed", 9, 15, "Nghe"], ["Từ nhỏ bị nuốt", 7, 8, "Nghe"], ["Số, ngày, giờ", 5, 4, "Nghe"], ["12 Thì", 4, 4, "Ngữ pháp"],
].map(([label, count, prev, group]) => ({ key: String(label), label: String(label), count: count as number, prev: prev as number, weeks: [0, 0, 0, 0], fixLabel: "", fixHref: "#", group: String(group), items: 100, prevItems: 100 }));
