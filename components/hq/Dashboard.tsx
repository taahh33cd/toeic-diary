"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import type { Overview, OverviewView, RangeDays, Segment } from "@/lib/hq/metrics";

/* Màu: một sắc xanh thương hiệu cho mọi chuỗi (đều là chuỗi đơn, không cần legend).
   Chữ luôn dùng mực chữ, không dùng màu dữ liệu. */
const C = {
  mark: "#0f7a4f",
  markHover: "#139660",
  text: "#191919",
  text2: "#666666",
  grid: "#e7e7e7",
  axis: "#c2c2c2",
  surface: "#ffffff",
  border: "rgba(11,11,11,0.10)",
  good: "#006c10",
  bad: "#b3261e",
};

const RANGE_LABEL: Record<RangeDays, string> = { 7: "7 ngày", 30: "30 ngày", 90: "90 ngày" };
const SEG_LABEL: Record<Segment, string> = { class: "HV lớp", khoa0: "Khoá 0", free: "Miễn phí" };

const vnd = (v: number) =>
  v >= 1e6 ? `${(v / 1e6).toLocaleString("vi-VN", { maximumFractionDigits: 1 })} tr đ` : `${v.toLocaleString("vi-VN")} đ`;
const dm = (day: string) => `${day.slice(8, 10)}/${day.slice(5, 7)}`;
const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : "—");

export function Dashboard() {
  const [range, setRange] = useState<RangeDays>(30);
  const [data, setData] = useState<OverviewView | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let huy = false;
    fetch(`/api/hq/metrics?range=${range}`)
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error ?? "Không tải được số liệu");
        if (!huy) {
          setData(j);
          setError("");
        }
      })
      .catch((e) => !huy && setError(e.message))
      .finally(() => !huy && setLoading(false));
    return () => {
      huy = true;
    };
  }, [range]);

  const prevLabel = `${RANGE_LABEL[range]} trước`;

  return (
    <div
      className="p-5 md:p-8 max-w-[1200px] mx-auto"
      style={{ color: C.text }}
    >
      <div className="flex items-end gap-3 flex-wrap mb-6">
        <div>
          <h1 className="text-2xl font-bold">Tổng quan</h1>
          <p className="text-sm mt-1" style={{ color: C.text2 }}>
            Chỉ tính học viên thật (bỏ tài khoản TEST, admin, giáo viên, sub-admin). Ngày theo giờ Việt Nam.
          </p>
        </div>
      </div>

      {error && <p className="text-sm mb-4" style={{ color: C.bad }}>{error}</p>}
      {!data && !error && <p className="text-sm" style={{ color: C.text2 }}>Đang tải…</p>}

      {data && (
        <>
          {/* ── Hiện trạng: không theo bộ lọc ── */}
          {(data.atRisk || data.subs || data.library) && (
            <>
              <h2 className="text-sm font-semibold mb-2" style={{ color: C.text2 }}>Cần chú ý · tính đến hôm nay</h2>
              <div className={`grid gap-4 mb-8 ${data.atRisk ? "lg:grid-cols-[1fr_300px]" : "sm:grid-cols-2 lg:grid-cols-3"}`}>
                {data.atRisk && <AtRisk rows={data.atRisk} />}
                <div className={data.atRisk ? "grid gap-3 content-start" : "contents"}>
                  {data.pendingOrders !== null && (
                    <StateCard
                      label="Đơn Khoá 0 chờ duyệt"
                      value={data.pendingOrders}
                      note={
                        data.pendingOrders
                          ? data.isOwner ? "Duyệt ở web giáo viên › Mở khoá" : "Admin tổng duyệt ở web giáo viên"
                          : "Không có đơn chờ"
                      }
                      href={data.pendingOrders && data.isOwner ? "/admin/purchases" : undefined}
                    />
                  )}
                  {data.subs && (
                    <StateCard
                      label="Thuê bao Gói Tự luyện còn hạn"
                      value={data.subs.active}
                      note={`${data.subs.expiring7} hết hạn trong 7 ngày · ${data.subs.lifetime} Khoá 0 trọn đời`}
                    />
                  )}
                  {data.library && (
                    <StateCard
                      label="Thư viện từ vựng"
                      value={data.library.published}
                      unit="bộ đang đăng"
                      note={data.library.drafts ? `${data.library.drafts} bộ nháp đang dở` : "Không có bộ nháp"}
                      href="/hq/vocab"
                    />
                  )}
                </div>
              </div>
            </>
          )}

          {/* ── Bộ lọc thời gian: áp cho mọi thứ bên dưới ── */}
          {(data.active || data.revenue) && (
            <div className="flex items-center gap-3 flex-wrap mb-4">
              <div role="radiogroup" aria-label="Khoảng thời gian" className="inline-flex rounded-lg p-0.5" style={{ background: "#e9eeeb" }}>
                {([7, 30, 90] as RangeDays[]).map((r) => (
                  <button
                    key={r}
                    role="radio"
                    aria-checked={range === r}
                    onClick={() => {
                      if (r === range) return;
                      setLoading(true); // giữ khung cũ, làm mờ trong lúc tải lại
                      setRange(r);
                    }}
                    className="px-3.5 py-1.5 rounded-md text-sm font-semibold"
                    style={range === r ? { background: C.surface, boxShadow: "0 1px 2px rgba(0,0,0,.08)" } : { color: C.text2 }}
                  >
                    {RANGE_LABEL[r]}
                  </button>
                ))}
              </div>
              <span className="text-xs" style={{ color: C.text2 }}>
                {dm(data.from)} – {dm(data.to)} · so với {dm(data.prevFrom)} – {dm(data.prevTo)}
              </span>
            </div>
          )}

          <div style={{ opacity: loading ? 0.55 : 1, transition: "opacity .15s" }}>
            {(data.active || data.revenue) && (
              <div className="grid gap-3 grid-cols-2 lg:grid-cols-4 mb-4">
                {data.active && (
                  <StatTile label="HV hoạt động" value={data.active.now} prev={data.active.prev} prevLabel={prevLabel} note={`Hôm nay: ${data.active.today}`} />
                )}
                {data.signups && <StatTile label="Đăng ký mới" value={data.signups.now} prev={data.signups.prev} prevLabel={prevLabel} />}
                {data.revenue && (
                  <StatTile
                    label="Doanh thu"
                    value={data.revenue.now}
                    prev={data.revenue.prev}
                    prevLabel={prevLabel}
                    format={vnd}
                    note={`${data.revenue.orders} đơn đã trả`}
                  />
                )}
                {data.library && (
                  <StatTile label="Lượt thêm bộ thư viện" value={data.library.addsNow} prev={data.library.addsPrev} prevLabel={prevLabel} />
                )}
              </div>
            )}

            {data.daily && (
              <Card
                title="HV hoạt động theo ngày"
                subtitle="Số học viên có ít nhất một lượt làm bài hoặc ôn từ trong ngày"
                table={
                  <SimpleTable head={["Ngày", "HV hoạt động"]} rows={[...data.daily].reverse().map((d) => [dm(d.day), d.users])} />
                }
              >
                <DailyColumns data={data.daily} />
              </Card>
            )}

            {(data.features || data.funnel) && (
              <div className={`grid gap-4 mt-4 ${data.features && data.funnel ? "lg:grid-cols-2" : ""}`}>
                {data.features && (
                  <Card
                    title="Tính năng được dùng"
                    subtitle="Số học viên dùng từng tính năng trong kỳ"
                    table={
                      <SimpleTable head={["Tính năng", "Học viên", "Lượt"]} rows={data.features.map((f) => [f.label, f.users, f.events])} />
                    }
                  >
                    <BarList
                      rows={data.features.map((f) => ({ label: f.label, value: f.users, tip: `${f.users} HV · ${f.events.toLocaleString("vi-VN")} lượt` }))}
                    />
                  </Card>
                )}

                {data.funnel && (
                  <Card
                    title="Phễu Khoá 0"
                    subtitle="Tài khoản tự đăng ký (không có mã HV lớp) trong kỳ"
                    table={
                      <SimpleTable
                        head={["Bước", "Tài khoản", "So với bước trước"]}
                        rows={funnelRows(data.funnel).map((r, i, a) => [r.label, r.value, i ? pct(r.value, a[i - 1].value) : "—"])}
                      />
                    }
                  >
                    {data.funnel.signups === 0 ? (
                      <p className="text-sm py-6" style={{ color: C.text2 }}>Chưa có tài khoản tự đăng ký nào trong kỳ.</p>
                    ) : (
                      <BarList
                        rows={funnelRows(data.funnel).map((r, i, a) => ({
                          label: r.label,
                          value: r.value,
                          tip: i ? `${r.value} · ${pct(r.value, a[i - 1].value)} của bước trước` : `${r.value} tài khoản`,
                        }))}
                        fixedMax={data.funnel.signups}
                      />
                    )}
                  </Card>
                )}
              </div>
            )}

            {data.library && (
              <Card title="Bộ thư viện được thêm nhiều nhất" subtitle="Số học viên thêm bộ vào sổ trong kỳ" className="mt-4">
                {data.library.top.length === 0 ? (
                  <p className="text-sm py-2" style={{ color: C.text2 }}>Chưa có lượt thêm bộ nào trong kỳ.</p>
                ) : (
                  <BarList rows={data.library.top.map((t) => ({ label: t.title, value: t.adds, tip: `${t.adds} lượt thêm`, href: `/hq/vocab/${t.id}` }))} />
                )}
              </Card>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function funnelRows(f: Overview["funnel"]) {
  return [
    { label: "Đăng ký", value: f.signups },
    { label: "Đã dùng thử", value: f.tried },
    { label: "Tạo đơn Khoá 0", value: f.ordered },
    { label: "Đã trả tiền", value: f.paid },
  ];
}

/* ── Khối giao diện ─────────────────────────────────────────────────────────── */

function Card({
  title,
  subtitle,
  table,
  children,
  className = "",
}: {
  title: string;
  subtitle?: string;
  table?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  const [asTable, setAsTable] = useState(false);
  return (
    <section className={`rounded-xl p-4 md:p-5 ${className}`} style={{ background: C.surface, border: `1px solid ${C.border}` }}>
      <div className="flex items-start gap-3 mb-3">
        <div className="flex-1">
          <h3 className="font-semibold text-[15px]">{title}</h3>
          {subtitle && <p className="text-xs mt-0.5" style={{ color: C.text2 }}>{subtitle}</p>}
        </div>
        {table && (
          <button onClick={() => setAsTable((v) => !v)} className="text-xs font-semibold underline" style={{ color: C.text2 }}>
            {asTable ? "Xem biểu đồ" : "Xem bảng"}
          </button>
        )}
      </div>
      {asTable && table ? table : children}
    </section>
  );
}

function StatTile({
  label,
  value,
  prev,
  prevLabel,
  format = (v: number) => v.toLocaleString("vi-VN"),
  note,
}: {
  label: string;
  value: number;
  prev: number;
  prevLabel: string;
  format?: (v: number) => string;
  note?: string;
}) {
  const diff = value - prev;
  const up = diff > 0;
  return (
    <div className="rounded-xl p-4" style={{ background: C.surface, border: `1px solid ${C.border}` }}>
      <p className="text-[13px]" style={{ color: C.text2 }}>{label}</p>
      <p className="text-[28px] font-semibold leading-tight mt-1">{format(value)}</p>
      <p className="text-xs mt-1 font-semibold" style={{ color: diff === 0 ? C.text2 : up ? C.good : C.bad }}>
        {diff === 0 ? "= " : up ? "▲ +" : "▼ −"}
        {diff === 0 ? "bằng" : format(Math.abs(diff))} <span className="font-normal" style={{ color: C.text2 }}>so với {prevLabel}</span>
      </p>
      {note && <p className="text-xs mt-0.5" style={{ color: C.text2 }}>{note}</p>}
    </div>
  );
}

function StateCard({ label, value, unit, note, href }: { label: string; value: number; unit?: string; note: string; href?: string }) {
  const inner = (
    <>
      <p className="text-[13px]" style={{ color: C.text2 }}>{label}</p>
      <p className="mt-0.5">
        <span className="text-2xl font-semibold">{value.toLocaleString("vi-VN")}</span>
        {unit && <span className="text-sm ml-1.5" style={{ color: C.text2 }}>{unit}</span>}
      </p>
      <p className="text-xs mt-0.5" style={{ color: C.text2 }}>{note}{href && " →"}</p>
    </>
  );
  const style = { background: C.surface, border: `1px solid ${C.border}` };
  return href ? (
    <Link href={href} className="block rounded-xl p-4 hover:bg-[#f6faf8]" style={style}>{inner}</Link>
  ) : (
    <div className="rounded-xl p-4" style={style}>{inner}</div>
  );
}

function AtRisk({ rows }: { rows: Overview["atRisk"] }) {
  const [all, setAll] = useState(false);
  const shown = all ? rows : rows.slice(0, 8);
  return (
    <section className="rounded-xl p-4 md:p-5" style={{ background: C.surface, border: `1px solid ${C.border}` }}>
      <h3 className="font-semibold text-[15px]">HV sắp bỏ cuộc · {rows.length}</h3>
      <p className="text-xs mt-0.5 mb-3" style={{ color: C.text2 }}>Lần hoạt động cuối cách đây 3–30 ngày, gần nhất xếp trước</p>
      {rows.length === 0 ? (
        <p className="text-sm py-2" style={{ color: C.text2 }}>Không có ai. Mọi HV hoạt động gần đây đều vào trong 3 ngày qua.</p>
      ) : (
        <>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs" style={{ color: C.text2 }}>
                <th className="font-semibold py-1.5">Học viên</th>
                <th className="font-semibold py-1.5">Nhóm</th>
                <th className="font-semibold py-1.5">Lần cuối</th>
                <th className="font-semibold py-1.5 text-right">Đã nghỉ</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((r, i) => (
                <tr key={i} style={{ borderTop: `1px solid ${C.grid}` }}>
                  <td className="py-2 pr-2">{r.name}</td>
                  <td className="py-2 pr-2" style={{ color: C.text2 }}>{SEG_LABEL[r.segment]}</td>
                  <td className="py-2 pr-2 tabular-nums" style={{ color: C.text2 }}>{dm(r.lastDay)}</td>
                  <td className="py-2 text-right tabular-nums font-semibold">{r.daysAgo} ngày</td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length > 8 && (
            <button onClick={() => setAll((v) => !v)} className="text-xs font-semibold underline mt-2" style={{ color: C.text2 }}>
              {all ? "Thu gọn" : `Xem tất cả ${rows.length}`}
            </button>
          )}
        </>
      )}
    </section>
  );
}

function SimpleTable({ head, rows }: { head: string[]; rows: (string | number)[][] }) {
  return (
    <div className="max-h-[300px] overflow-y-auto">
      <table className="w-full text-sm">
        <thead className="sticky top-0" style={{ background: C.surface }}>
          <tr className="text-left text-xs" style={{ color: C.text2 }}>
            {head.map((h, i) => (
              <th key={h} className={`font-semibold py-1.5 ${i ? "text-right" : ""}`}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i} style={{ borderTop: `1px solid ${C.grid}` }}>
              {r.map((c, j) => (
                <td key={j} className={`py-1.5 ${j ? "text-right tabular-nums" : ""}`}>
                  {typeof c === "number" ? c.toLocaleString("vi-VN") : c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Mốc trục y tròn: bước 1/2/5 × 10^k, tối thiểu 1. */
function niceTicks(max: number) {
  const raw = Math.max(1, max) / 4;
  const p = Math.pow(10, Math.floor(Math.log10(raw)));
  const step = Math.max(1, [1, 2, 5, 10].map((m) => m * p).find((s) => s >= raw) ?? p * 10);
  // Chừa một bước trống phía trên khi cột cao nhất chạm đỉnh, để nhãn đỉnh không đè khung.
  let top = Math.max(step, Math.ceil(Math.max(1, max) / step) * step);
  if (top === max) top += step;
  const ticks: number[] = [];
  for (let v = 0; v <= top; v += step) ticks.push(v);
  return { top, ticks };
}

function DailyColumns({ data }: { data: { day: string; users: number }[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const max = Math.max(0, ...data.map((d) => d.users));
  const { top, ticks } = niceTicks(max);
  const H = 180;
  const peak = data.findIndex((d) => d.users === max && max > 0);
  const labelIdx = new Set([0, Math.floor((data.length - 1) / 2), data.length - 1]);
  const active = hover ?? null;

  function onKey(e: React.KeyboardEvent) {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const cur = hover ?? data.length - 1;
    setHover(Math.min(data.length - 1, Math.max(0, cur + (e.key === "ArrowRight" ? 1 : -1))));
  }

  return (
    <div
      ref={boxRef}
      tabIndex={0}
      onKeyDown={onKey}
      onBlur={() => setHover(null)}
      aria-label="Biểu đồ cột HV hoạt động theo ngày. Dùng phím mũi tên để xem từng ngày, hoặc bấm Xem bảng."
      className="relative outline-none focus-visible:ring-2 focus-visible:ring-[#0f7a4f] rounded"
    >
      <div className="flex">
        {/* Trục y */}
        <div className="relative shrink-0 w-7 text-[11px] tabular-nums" style={{ height: H, color: C.text2 }}>
          {ticks.map((t) => (
            <span key={t} className="absolute right-1.5 -translate-y-1/2" style={{ top: H - (t / top) * H }}>{t}</span>
          ))}
        </div>
        {/* Vùng vẽ */}
        <div className="relative flex-1" style={{ height: H }} onPointerLeave={() => setHover(null)}>
          {ticks.map((t) => (
            <div key={t} className="absolute inset-x-0" style={{ top: H - (t / top) * H, height: 1, background: t === 0 ? C.axis : C.grid }} />
          ))}
          <div className="absolute inset-0 flex items-end" style={{ gap: 2 }}>
            {data.map((d, i) => (
              <div
                key={d.day}
                className="relative flex-1 h-full flex items-end justify-center"
                onPointerEnter={() => setHover(i)}
              >
                {i === peak && (
                  <span className="absolute text-[11px] font-semibold tabular-nums" style={{ bottom: (d.users / top) * H + 3, color: C.text }}>
                    {d.users}
                  </span>
                )}
                <div
                  style={{
                    width: "100%",
                    maxWidth: 24,
                    height: d.users ? Math.max(2, (d.users / top) * H) : 0,
                    background: active === i ? C.markHover : C.mark,
                    borderRadius: "4px 4px 0 0",
                  }}
                />
              </div>
            ))}
          </div>
          {active !== null && (
            <div
              className="absolute z-10 pointer-events-none rounded-lg px-2.5 py-1.5 text-xs whitespace-nowrap"
              style={{
                left: `${((active + 0.5) / data.length) * 100}%`,
                top: 0,
                transform: `translateX(${active > data.length * 0.7 ? "-100%" : active < data.length * 0.3 ? "0" : "-50%"})`,
                background: C.surface,
                border: `1px solid ${C.border}`,
                boxShadow: "0 4px 14px rgba(0,0,0,.10)",
              }}
            >
              <span className="font-semibold text-sm" style={{ color: C.text }}>{data[active].users} HV</span>
              <span className="ml-1.5" style={{ color: C.text2 }}>{dm(data[active].day)}</span>
            </div>
          )}
        </div>
      </div>
      {/* Trục x */}
      <div className="relative ml-7 h-5 text-[11px]" style={{ color: C.text2 }}>
        {data.map((d, i) =>
          labelIdx.has(i) ? (
            <span
              key={d.day}
              className="absolute top-1 tabular-nums"
              style={{
                left: `${((i + 0.5) / data.length) * 100}%`,
                transform: i === 0 ? "translateX(-25%)" : i === data.length - 1 ? "translateX(-75%)" : "translateX(-50%)",
              }}
            >
              {dm(d.day)}
            </span>
          ) : null
        )}
      </div>
    </div>
  );
}

function BarList({
  rows,
  fixedMax,
}: {
  rows: { label: string; value: number; tip: string; href?: string }[];
  fixedMax?: number;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const max = fixedMax ?? Math.max(1, ...rows.map((r) => r.value));
  return (
    <div className="space-y-1">
      {rows.map((r, i) => {
        const label = r.href ? (
          <Link href={r.href} className="hover:underline truncate block">{r.label}</Link>
        ) : (
          <span className="truncate block">{r.label}</span>
        );
        return (
          <div
            key={r.label + i}
            tabIndex={0}
            onPointerEnter={() => setHover(i)}
            onPointerLeave={() => setHover(null)}
            onFocus={() => setHover(i)}
            onBlur={() => setHover(null)}
            className="relative grid items-center gap-3 py-1 rounded outline-none focus-visible:ring-2 focus-visible:ring-[#0f7a4f]"
            style={{ gridTemplateColumns: "minmax(90px, 34%) 1fr" }}
            aria-label={`${r.label}: ${r.tip}`}
          >
            <div className="text-sm min-w-0" style={{ color: C.text }}>{label}</div>
            <div className="flex items-center gap-2 min-w-0">
              <div
                style={{
                  width: r.value ? `${Math.max(1.5, (r.value / max) * 85)}%` : 0,
                  height: 18,
                  background: hover === i ? C.markHover : C.mark,
                  borderRadius: "0 4px 4px 0",
                }}
              />
              <span className="text-sm font-semibold tabular-nums shrink-0">{r.value.toLocaleString("vi-VN")}</span>
            </div>
            {hover === i && (
              <div
                className="absolute z-10 right-0 -top-7 pointer-events-none rounded-lg px-2.5 py-1 text-xs whitespace-nowrap"
                style={{ background: C.surface, border: `1px solid ${C.border}`, boxShadow: "0 4px 14px rgba(0,0,0,.10)", color: C.text }}
              >
                {r.tip}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
