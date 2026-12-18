"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import type { HqDeckRow, HqDeckStatus } from "@/app/api/hq/vocab/route";
import { naturalCompare } from "@/lib/vocab/deck-facets";

type Tab = HqDeckStatus | "review";

const TABS: { id: Tab; label: string }[] = [
  { id: "review", label: "Chờ duyệt" },
  { id: "draft", label: "Nháp" },
  { id: "scheduled", label: "Lên lịch" },
  { id: "published", label: "Đã đăng" },
  { id: "archived", label: "Đã gỡ" },
];

const fmt = (iso: string) =>
  new Date(iso).toLocaleString("vi-VN", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

const inTab = (d: HqDeckRow, t: Tab) => (t === "review" ? d.review === "pending" : d.status === t);

const GREEN = "#0f7a4f";
const MUTED = "#5b6b63";

// ─── Bộ lọc ──────────────────────────────────────────────────────────────────

type Group = "src" | "test" | "skill" | "part" | "tag" | "st";
type Sel = Partial<Record<Group, string[]>>;
type Sort = "updated" | "name" | "clones" | "fewclones";

const ST = { thieuAnh: "Thiếu ảnh", dirty: "Có sửa chưa cập nhật", itHv: "Ít HV thêm (<5)" } as const;
const GROUP_KEYS: Group[] = ["src", "test", "skill", "part", "tag", "st"];
const GROUP_NAME: Record<Group, string> = { src: "Nguồn", test: "Test", skill: "Nghe / Đọc", part: "Part", tag: "Nhãn", st: "Tình trạng" };

function hit(d: HqDeckRow, g: Group, v: string): boolean {
  switch (g) {
    case "src":
      return d.src === v;
    case "test":
      return String(d.test) === v;
    case "skill":
      return d.skill === v;
    case "part":
      return String(d.part) === v;
    case "tag":
      return d.tags.includes(v);
    case "st":
      return v === "thieuAnh" ? d.withImg < d.words : v === "dirty" ? d.dirty : v === "itHv" ? d.clones < 5 : false;
  }
}

/** Bộ có qua được các lọc không (bỏ qua nhóm `skip`, để đếm số trên chip của chính nhóm đó). */
const passes = (d: HqDeckRow, sel: Sel, skip?: Group) =>
  GROUP_KEYS.every((g) => g === skip || !sel[g]?.length || sel[g]!.some((v) => hit(d, g, v)));

/** Khớp ô tìm: null = không khớp; "" = khớp tên; còn lại = các từ trong bộ khớp. */
function khopTim(d: HqDeckRow, q: string): string | null {
  if (!q) return "";
  if (d.title.toLowerCase().includes(q)) return "";
  const ws = d.wordList.filter((w) => w.includes(q));
  return ws.length ? ws.slice(0, 3).join(", ") + (ws.length > 3 ? "…" : "") : null;
}

function docUrl(sp: Pick<URLSearchParams, "get">): { q: string; sel: Sel; sort: Sort; tab: Tab | null } {
  const sel: Sel = {};
  for (const g of GROUP_KEYS) {
    const v = sp.get(g);
    if (v) sel[g] = v.split(",").filter(Boolean);
  }
  const sort = (sp.get("sort") as Sort) || "updated";
  const tab = sp.get("tab") as Tab | null;
  return { q: sp.get("q") ?? "", sel, sort: ["updated", "name", "clones", "fewclones"].includes(sort) ? sort : "updated", tab: tab && TABS.some((t) => t.id === tab) ? tab : null };
}

export function DeckList() {
  const router = useRouter();
  const [decks, setDecks] = useState<HqDeckRow[] | null>(null);
  const params = useSearchParams();
  const [u0] = useState(() => docUrl(params));
  const [tab, setTab] = useState<Tab>(u0.tab ?? "draft");
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);
  const [q, setQ] = useState(u0.q);
  const [sel, setSel] = useState<Sel>(u0.sel);
  const [sort, setSort] = useState<Sort>(u0.sort);

  // Lọc lưu trên đường dẫn: F5 hay gửi link vẫn giữ nguyên
  useEffect(() => {
    if (!decks) return;
    const sp = new URLSearchParams();
    sp.set("tab", tab);
    if (q.trim()) sp.set("q", q.trim());
    for (const g of GROUP_KEYS) if (sel[g]?.length) sp.set(g, sel[g]!.join(","));
    if (sort !== "updated") sp.set("sort", sort);
    window.history.replaceState(null, "", `${window.location.pathname}?${sp.toString()}`);
  }, [decks, tab, q, sel, sort]);

  useEffect(() => {
    fetch("/api/hq/vocab")
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error ?? "Không tải được");
        const ds: HqDeckRow[] = j.decks;
        setDecks(ds);
        // Có bộ chờ duyệt thì mở tab đó; không thì Nháp, Nháp trống thì tab đầu có bộ
        if (u0.tab) return;
        if (ds.some((d) => d.review === "pending")) setTab("review");
        else if (!ds.some((d) => d.status === "draft") && ds.length) setTab(ds[0].status);
      })
      .catch((e) => setError(e.message));
  }, [u0.tab]);

  async function create() {
    setCreating(true);
    const r = await fetch("/api/hq/vocab", { method: "POST" });
    const j = await r.json().catch(() => ({}));
    if (r.ok) router.push(`/hq/vocab/${j.id}`);
    else {
      setError(j.error ?? "Không tạo được bộ");
      setCreating(false);
    }
  }

  const qn = q.trim().toLowerCase();
  const timDuoc = useMemo(() => {
    const m = new Map<string, string>();
    for (const d of decks ?? []) {
      const k = khopTim(d, qn);
      if (k !== null) m.set(d.id, k);
    }
    return m;
  }, [decks, qn]);
  const trongTab = (decks ?? []).filter((d) => inTab(d, tab) && timDuoc.has(d.id));
  const list = trongTab
    .filter((d) => passes(d, sel))
    .sort((a, b) =>
      sort === "name"
        ? naturalCompare(a.title, b.title)
        : sort === "clones"
          ? b.clones - a.clones
          : sort === "fewclones"
            ? a.clones - b.clones
            : b.updatedAt.localeCompare(a.updatedAt)
    );
  const coLoc = !!qn || GROUP_KEYS.some((g) => sel[g]?.length);
  const nhom = useMemo(() => {
    const all = decks ?? [];
    const uniq = <T,>(xs: T[]) => [...new Set(xs)];
    const vals: Record<Group, { v: string; label: string }[]> = {
      src: uniq(all.map((d) => d.src)).sort((a, b) => (a === "Khác" ? 1 : b === "Khác" ? -1 : b.localeCompare(a))).map((v) => ({ v, label: v })),
      test: uniq(all.map((d) => d.test).filter((t): t is number => t !== null)).sort((a, b) => a - b).map((t) => ({ v: String(t), label: `Test ${t}` })),
      skill: [{ v: "LC", label: "LC" }, { v: "RC", label: "RC" }],
      part: [1, 2, 3, 4, 5, 6, 7].map((p) => ({ v: String(p), label: `P${p}` })),
      tag: uniq(all.flatMap((d) => d.tags)).sort(naturalCompare).map((t) => ({ v: t, label: t })),
      st: (Object.keys(ST) as (keyof typeof ST)[]).map((k) => ({ v: k, label: ST[k] })),
    };
    return GROUP_KEYS.filter((g) => vals[g].length > 0).map((g) => ({ g, vals: vals[g] }));
  }, [decks]);
  const bat = (g: Group, v: string) =>
    setSel((s) => {
      const cur = s[g] ?? [];
      return { ...s, [g]: cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v] };
    });
  const when = (d: HqDeckRow) =>
    tab === "scheduled" && d.publishAt ? fmt(d.publishAt) : fmt(d.updatedAt);

  return (
    <div className="p-5 md:p-8 max-w-[1100px] mx-auto">
      <div className="flex items-start gap-4 flex-wrap mb-6">
        <div>
          <h1 className="text-2xl font-bold">Xưởng soạn bộ</h1>
          <p className="text-sm mt-1" style={{ color: "#5b6b63" }}>
            Soạn bộ từ vựng cho thư viện học viên Khoá 0 trở lên.
          </p>
        </div>
        <button
          onClick={create}
          disabled={creating}
          className="ml-auto px-4 py-2.5 rounded-lg text-sm font-semibold text-white disabled:opacity-60"
          style={{ background: "#0f7a4f" }}
        >
          {creating ? "Đang tạo…" : "+ Bộ mới"}
        </button>
      </div>

      <div role="tablist" className="flex gap-1 mb-4 overflow-x-auto" style={{ borderBottom: "1px solid #dfe6e2" }}>
        {TABS.map((t) => {
          const n = (decks ?? []).filter((d) => inTab(d, t.id) && timDuoc.has(d.id) && passes(d, sel)).length;
          const on = tab === t.id;
          return (
            <button
              key={t.id}
              role="tab"
              aria-selected={on}
              onClick={() => setTab(t.id)}
              className="px-4 py-2.5 text-sm font-semibold whitespace-nowrap"
              style={{ color: on ? "#0f7a4f" : "#5b6b63", borderBottom: `2px solid ${on ? "#0f7a4f" : "transparent"}` }}
            >
              {t.label} · {n}
              {t.id === "review" && n > 0 && (
                <span className="ml-1.5 inline-block w-2 h-2 rounded-full align-middle" style={{ background: "#b3261e" }} aria-hidden />
              )}
            </button>
          );
        })}
      </div>

      {decks && decks.length > 0 && (
        <div className="flex flex-col gap-3 mb-4">
          <div className="flex gap-2.5 flex-wrap items-center">
            <label className="flex-[1_1_320px] flex items-center gap-2 px-3 rounded-[10px] bg-white" style={{ height: 42, border: `1.5px solid ${qn ? GREEN : "#dfe6e2"}` }}>
              <span className="material-symbols-outlined text-[18px]" style={{ color: MUTED }} aria-hidden>search</span>
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Tìm tên bộ hoặc từ bên trong (vd: invoice)…"
                aria-label="Tìm bộ theo tên hoặc từ"
                className="flex-1 min-w-0 text-sm bg-transparent"
                style={{ outline: "none", boxShadow: "none" }}
              />
              {q && (
                <button onClick={() => setQ("")} aria-label="Xoá ô tìm" className="material-symbols-outlined text-[18px]" style={{ color: MUTED }}>
                  close
                </button>
              )}
            </label>
            <label className="flex items-center gap-2 text-[13px]" style={{ color: "#3d4642" }}>
              Sắp xếp
              <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} aria-label="Sắp xếp" className="rounded-[10px] px-2.5 text-sm bg-white" style={{ height: 42, border: "1px solid #dfe6e2" }}>
                <option value="updated">Mới sửa</option>
                <option value="name">Tên (Test 1 → 10)</option>
                <option value="clones">Nhiều HV thêm</option>
                <option value="fewclones">Ít HV thêm</option>
              </select>
            </label>
          </div>

          <div className="flex flex-col gap-2.5 rounded-xl px-4 py-3.5 bg-white" style={{ border: "1px solid #dfe6e2" }}>
            {nhom.map(({ g, vals }) => (
              <div key={g} className="flex gap-2 items-center flex-wrap">
                <span className="w-[92px] text-[13px] font-semibold" style={{ color: MUTED }}>{GROUP_NAME[g]}</span>
                {vals.map(({ v, label }) => {
                  const on = !!sel[g]?.includes(v);
                  const n = trongTab.filter((d) => passes(d, sel, g) && hit(d, g, v)).length;
                  return (
                    <button
                      key={v}
                      onClick={() => bat(g, v)}
                      aria-pressed={on}
                      aria-label={`${GROUP_NAME[g]} ${label}, ${n} bộ`}
                      className="rounded-full px-3 text-[13px] font-semibold disabled:opacity-40"
                      disabled={!on && n === 0}
                      style={{ height: 32, border: `1px solid ${on ? GREEN : "#cfd8d4"}`, background: on ? GREEN : "#fff", color: on ? "#fff" : "#16201b" }}
                    >
                      {label}
                      <span className="ml-1.5 font-medium opacity-70">{n}</span>
                    </button>
                  );
                })}
              </div>
            ))}
          </div>

          <div className="flex items-center gap-3 flex-wrap">
            <strong className="text-sm">{list.length} bộ</strong>
            {coLoc && (
              <button
                onClick={() => {
                  setQ("");
                  setSel({});
                }}
                className="text-[13px] font-semibold"
                style={{ color: GREEN }}
              >
                Xoá bộ lọc
              </button>
            )}
          </div>
        </div>
      )}

      {error && <p className="text-sm mb-3" style={{ color: "#a3261c" }}>{error}</p>}
      {!decks && !error && <p className="text-sm" style={{ color: "#5b6b63" }}>Đang tải…</p>}
      {decks && list.length === 0 && (
        <div className="rounded-xl p-10 text-center text-sm" style={{ background: "#fff", border: "1px dashed #cfd8d4", color: "#5b6b63" }}>
          {coLoc
            ? "Không có bộ nào khớp bộ lọc. Thử bỏ bớt lọc."
            : tab === "draft"
            ? "Chưa có bộ nháp. Bấm “+ Bộ mới” để bắt đầu."
            : tab === "review"
              ? "Không có bộ nào chờ duyệt."
              : "Không có bộ nào ở mục này."}
        </div>
      )}

      {list.length > 0 && (
        <div className="rounded-xl overflow-x-auto" style={{ background: "#fff", border: "1px solid #dfe6e2" }}>
          <table className="w-full text-sm min-w-[860px]">
            <thead>
              <tr style={{ color: "#5b6b63", background: "#f3f6f4" }}>
                <th className="text-left font-semibold px-4 py-2.5">Tên bộ</th>
                <th className="text-left font-semibold px-3 py-2.5">Nguồn</th>
                <th className="text-left font-semibold px-3 py-2.5">Part</th>
                <th className="text-right font-semibold px-3 py-2.5">Số từ</th>
                <th className="text-right font-semibold px-3 py-2.5">Ảnh</th>
                <th className="text-right font-semibold px-3 py-2.5">HV đã thêm</th>
                <th className="text-left font-semibold px-3 py-2.5">{tab === "review" ? "Người gửi" : "Người sửa cuối"}</th>
                <th className="text-left font-semibold px-3 py-2.5">{tab === "scheduled" ? "Giờ đăng" : "Lúc"}</th>
              </tr>
            </thead>
            <tbody>
              {list.map((d) => (
                <tr key={d.id} className="hover:bg-[#f6faf8]" style={{ borderTop: "1px solid #eef2f0" }}>
                  <td className="px-4 py-3">
                    <Link href={`/hq/vocab/${d.id}`} className="font-semibold hover:underline" style={{ color: "#16201b" }}>
                      {d.title}
                    </Link>
                    {d.review === "pending" && tab !== "review" && (
                      <Badge bg="#e6effc" fg="#173b74">Chờ duyệt</Badge>
                    )}
                    {d.review === "pending" && tab === "review" && (
                      <Badge bg="#eef2f0" fg="#3d4642">{d.status === "published" ? "Bản sửa của bộ đã đăng" : "Bộ mới"}</Badge>
                    )}
                    {d.review === "returned" && <Badge bg="#fde8e6" fg="#7a1d15">Bị trả lại</Badge>}
                    {d.dirty && d.review !== "pending" && <Badge bg="#fff4d1" fg="#5c4300">Có sửa chưa cập nhật</Badge>}
                    {(d.tags.length > 0 || timDuoc.get(d.id)) && (
                      <span className="flex gap-1.5 flex-wrap items-center mt-1">
                        {d.tags.map((t) => (
                          <span key={t} className="text-[11px] font-semibold px-2 py-0.5 rounded-full" style={{ background: "#e3f3ea", color: "#0b4f33" }}>
                            {t}
                          </span>
                        ))}
                        {timDuoc.get(d.id) && (
                          <span className="text-xs" style={{ color: MUTED }}>
                            có từ: <b style={{ color: GREEN }}>{timDuoc.get(d.id)}</b>
                          </span>
                        )}
                      </span>
                    )}
                    {d.creator && (
                      <span className="block text-xs mt-0.5" style={{ color: "#5b6b63" }}>Tạo bởi {d.creator}</span>
                    )}
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap">
                    {d.src}
                    {d.test ? <span style={{ color: MUTED }}> · T{d.test}</span> : null}
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap">{d.part ? `Part ${d.part}` : "—"}</td>
                  <td className="px-3 py-3 text-right tabular-nums">{d.words}</td>
                  <td className="px-3 py-3 text-right tabular-nums font-semibold" style={{ color: d.withImg < d.words ? "#a14d00" : "#0b4f33" }}>
                    {d.withImg}/{d.words}
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums">{d.clones}</td>
                  <td className="px-3 py-3" style={{ color: "#3d4642" }}>
                    {(tab === "review" ? d.reviewBy : d.editor) ?? "—"}
                  </td>
                  <td className="px-3 py-3" style={{ color: "#5b6b63" }}>{when(d)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function Badge({ bg, fg, children }: { bg: string; fg: string; children: React.ReactNode }) {
  return (
    <span className="ml-2 text-[11px] font-semibold px-1.5 py-0.5 rounded whitespace-nowrap" style={{ background: bg, color: fg }}>
      {children}
    </span>
  );
}
