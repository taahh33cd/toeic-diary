import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/supabase/server";
import { prisma } from "@/lib/db/prisma";
import { isUsageExempt } from "@/lib/access";
import { PageHeading } from "@/components/journal/paper/PageHeading";
import { Sheet } from "@/components/journal/paper/Sheet";
import { EmptyNote } from "@/components/journal/paper/EmptyNote";
import { BAD, Delta, GOOD, Locked } from "@/components/journal/self/parts";
import { loadErrorLog, rateChange, type ErrorLog, type ErrorRow } from "@/lib/journal/self/data";

export const metadata = { title: "Nhật ký lỗi" };

const PERIODS = [7, 30, 90] as const;
const TABS = [
  { id: "nghe", label: "Nghe" },
  { id: "ngu-phap", label: "Ngữ pháp" },
  { id: "doc", label: "Đọc" },
  { id: "tu-vung", label: "Từ vựng" },
] as const;
type TabId = (typeof TABS)[number]["id"];

/** Bản mẫu cho tài khoản dùng thử — không bao giờ là dữ liệu thật. */
const SAMPLE: ErrorRow[] = [
  ["Sót đuôi -s, -ed", 32, 53, [90, 80, 60, 45]], ["Từ nhỏ bị nuốt", 27, 31, [80, 75, 70, 62]],
  ["Số, ngày, giờ", 18, 16, [40, 45, 50, 58]], ["Nghe nhầm âm", 14, 15, [50, 48, 46, 42]],
].map(([label, count, prev, weeks]) => ({ key: String(label), label: String(label), count: count as number, prev: prev as number, weeks: weeks as number[], fixLabel: "Luyện IPA", fixHref: "#", items: 200, prevItems: 200 }));

function rowsOf(log: ErrorLog, tab: TabId): ErrorRow[] {
  return tab === "nghe" ? log.listening : tab === "ngu-phap" ? log.grammar : tab === "doc" ? log.reading : [];
}

function Table({ rows }: { rows: ErrorRow[] }) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  const wmax = Math.max(1, ...rows.flatMap((r) => r.weeks));
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm border-collapse min-w-[620px]">
        <thead>
          <tr className="text-xs text-left" style={{ color: "var(--text-muted)", borderBottom: "1px solid var(--border)" }}>
            <th scope="col" className="font-normal py-2 pr-3">Loại lỗi</th>
            <th scope="col" className="font-normal py-2 pr-3">Số lần</th>
            <th scope="col" className="font-normal py-2 pr-3">Tỉ lệ lỗi so kỳ trước</th>
            <th scope="col" className="font-normal py-2 pr-3">4 tuần</th>
            <th scope="col" className="font-normal py-2">Bài sửa</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const change = rateChange(r);
            return (
              <tr key={r.key} style={{ borderBottom: "1px dashed var(--border)" }}>
                <th scope="row" className="text-left font-semibold py-3 pr-3">{r.label}</th>
                <td className="py-3 pr-3 w-[30%]">
                  <span className="flex items-center gap-2">
                    <span className="flex-1 h-2.5 rounded-full overflow-hidden" style={{ background: "var(--bg-secondary)" }}>
                      <span className="block h-full rounded-full" style={{ width: `${(r.count / max) * 100}%`, background: "var(--accent-primary)" }} />
                    </span>
                    <strong className="tabular-nums w-8 text-right">{r.count}</strong>
                  </span>
                </td>
                <td className="py-3 pr-3 whitespace-nowrap">{change === null ? <span style={{ color: "var(--text-muted)" }}>–</span> : <Delta v={change} unit="%" invert />}</td>
                <td className="py-3 pr-3">
                  <span className="flex items-end gap-[3px] h-6 w-20" role="img" aria-label={`4 tuần: ${r.weeks.join(", ")} lỗi`}>
                    {r.weeks.map((w, i) => (
                      <span key={i} className="flex-1 rounded-sm" style={{ height: `${Math.max(8, (w / wmax) * 100)}%`, background: i === 3 ? "var(--accent-primary)" : "var(--border)" }} />
                    ))}
                  </span>
                </td>
                <td className="py-3"><Link href={r.fixHref} className="font-semibold" style={{ color: "var(--accent-primary)" }}>{r.fixLabel} →</Link></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Nhật ký lỗi tự ghi: lấy từ mọi bài đã làm (chép chính tả, ngữ pháp, đọc,
 * từ vựng), không cần nhập tay. Học viên có mã vẫn giữ nhật ký nhập tay ở
 * Kết quả › Nhật ký lỗi; trang này là bản tự động bổ sung.
 */
export default async function ErrorsPage({ searchParams }: { searchParams: Promise<{ [k: string]: string | string[] | undefined }> }) {
  const user = await getCurrentUser();
  if (!user) redirect("/auth/login?next=/journal/errors");
  const sp = await searchParams;
  const days = PERIODS.find((p) => String(p) === sp.days) ?? 30;
  const tab: TabId = TABS.find((t) => t.id === sp.tab)?.id ?? "nghe";

  const profile = await prisma.profile.findUnique({
    where: { id: user.id },
    select: { role: true, studentCode: true, enrolledCourses: true, premiumUntil: true },
  });
  const locked = !isUsageExempt(profile);
  const log = locked ? null : await loadErrorLog(user.id, days);

  const all = log ? [...log.listening, ...log.grammar, ...log.reading] : [];
  const withChange = all.map((r) => ({ r, c: rateChange(r) })).filter((x): x is { r: ErrorRow; c: number } => x.c !== null);
  const bestX = withChange.filter((x) => x.c < 0).sort((a, b) => a.c - b.c)[0];
  const worstX = withChange.filter((x) => x.c > 0 && x.r.count >= 3).sort((a, b) => b.c - a.c)[0];
  const best = bestX?.r, worst = worstX?.r;
  // Tỉ lệ lỗi chung (lỗi ÷ câu đã làm); kỳ trước làm quá ít thì không so.
  const totalChange = log && log.totals.items >= 20 && log.totals.prevItems >= 20 && log.totals.prev >= 10
    ? Math.round(((log.totals.now / log.totals.items) / (log.totals.prev / log.totals.prevItems) - 1) * 100) : null;
  const href = (p: { days?: number; tab?: TabId }) => `/journal/errors?days=${p.days ?? days}&tab=${p.tab ?? tab}`;

  return (
    <div className="space-y-4">
      <PageHeading
        title="Nhật ký lỗi"
        note="Tự ghi từ mọi bài bạn làm"
        actions={
          <nav aria-label="Khoảng thời gian" className="flex rounded-xl p-1 text-xs" style={{ background: "var(--bg-secondary)" }}>
            {PERIODS.map((p) => (
              <Link key={p} href={href({ days: p })} aria-current={p === days ? "page" : undefined}
                className="px-3 py-2 rounded-lg no-underline"
                style={{ background: p === days ? "var(--bg-elevated)" : "transparent", color: "var(--text-primary)", fontWeight: p === days ? 700 : 400 }}>
                {p} ngày
              </Link>
            ))}
          </nav>
        }
      />

      <Locked locked={locked}>
        <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
          <Sheet className="p-4">
            <div className="text-xs" style={{ color: "var(--text-muted)" }}>Tổng lỗi {days} ngày</div>
            <div className="font-display text-3xl font-bold">{log ? log.totals.now : 186} <span className="text-sm font-sans"><Delta v={log ? totalChange : -12} unit="%" invert /></span></div>
            <div className="text-xs" style={{ color: "var(--text-muted)" }}>trên {log ? log.totals.items.toLocaleString("vi-VN") : "1.420"} câu/chỗ đã làm</div>
          </Sheet>
          <Sheet className="p-4">
            <div className="text-xs" style={{ color: "var(--text-muted)" }}>Giảm nhiều nhất</div>
            <div className="hand text-xl mt-1">{log ? best?.label ?? "Chưa có loại nào giảm" : "Sót đuôi -s, -ed"}</div>
            {(best || !log) && <div className="text-sm font-semibold" style={{ color: GOOD }}>tỉ lệ lỗi ▼{log && bestX ? -bestX.c : 40}% so với kỳ trước</div>}
          </Sheet>
          <Sheet className="p-4">
            <div className="text-xs" style={{ color: "var(--text-muted)" }}>Cần để ý</div>
            <div className="hand text-xl mt-1">{log ? worst?.label ?? "Chưa có loại nào tăng" : "Số, ngày, giờ"}</div>
            {(worst || !log) && <div className="text-sm font-semibold" style={{ color: BAD }}>tỉ lệ lỗi ▲{log && worstX ? worstX.c : 8}% · <Link href={log && worst ? worst.fixHref : "#"} style={{ color: "var(--accent-primary)" }}>{log && worst ? worst.fixLabel : "Luyện"} →</Link></div>}
          </Sheet>
        </div>
      </Locked>

      <div className="flex flex-wrap gap-4 items-start">
        <Sheet className="p-5 flex-[999_1_560px] min-w-0">
          <nav aria-label="Kỹ năng" className="flex flex-wrap gap-2 mb-4">
            {TABS.map((t) => (
              <Link key={t.id} href={href({ tab: t.id })} aria-current={t.id === tab ? "page" : undefined}
                className="no-underline min-h-[40px] px-4 inline-flex items-center rounded-full text-sm font-semibold"
                style={{ border: `1.5px solid ${t.id === tab ? "var(--text-primary)" : "var(--border)"}`, background: t.id === tab ? "var(--text-primary)" : "var(--bg-elevated)", color: t.id === tab ? "var(--bg-elevated)" : "var(--text-primary)" }}>
                {t.label}
              </Link>
            ))}
          </nav>
          <Locked locked={locked}>
            {locked ? <Table rows={SAMPLE} /> : tab === "tu-vung" ? (
              log!.vocab.length ? (
                <ul className="list-none m-0 p-0 text-sm">
                  {log!.vocab.map((v) => (
                    <li key={v.word} className="flex justify-between gap-3 py-3" style={{ borderBottom: "1px dashed var(--border)" }}>
                      <strong>{v.word}</strong>
                      <span style={{ color: "var(--text-secondary)" }}>quên {v.lapses} lần · sai {v.wrong} lần</span>
                    </li>
                  ))}
                  <li className="pt-3"><Link href="/journal/vocab" className="font-semibold" style={{ color: "var(--accent-primary)" }}>Ôn trong Sổ từ →</Link></li>
                </ul>
              ) : <EmptyNote icon="📚" title="Chưa có từ nào hay quên" hint="Ôn từ trong Sổ từ, từ nào bạn hay sai sẽ hiện ở đây." actionLabel="Mở Sổ từ" actionHref="/journal/vocab" />
            ) : rowsOf(log!, tab).length ? <Table rows={rowsOf(log!, tab)} /> : (
              <EmptyNote icon="✏️" title={`Chưa có lỗi ${TABS.find((t) => t.id === tab)!.label.toLowerCase()} trong ${days * 2} ngày qua`} hint="Làm bài ở mục này, nhật ký sẽ tự ghi lỗi và gợi ý bài sửa." />
            )}
          </Locked>
        </Sheet>

        {!locked && log!.recent.length > 0 && (
          <Sheet className="p-5 flex-[1_1_300px] min-w-0">
            <h2 className="hand text-xl m-0 mb-3">Chỗ nghe sai gần đây</h2>
            <ul className="list-none m-0 p-0 flex flex-col gap-3">
              {log!.recent.map((m, i) => (
                <li key={i} className="rounded-xl p-3" style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)" }}>
                  <div className="text-xs" style={{ color: "var(--text-muted)" }}>{m.source}</div>
                  <div className="my-1 text-[15px]">
                    {m.given ? <span className="line-through mr-1.5" style={{ color: BAD }}>{m.given}</span> : <span className="mr-1.5" style={{ color: BAD }}>(bỏ trống)</span>}
                    <strong style={{ color: GOOD }}>{m.expected}</strong>
                  </div>
                  <div className="text-xs" style={{ color: BAD }}>{m.tag}</div>
                </li>
              ))}
            </ul>
          </Sheet>
        )}
      </div>
    </div>
  );
}
