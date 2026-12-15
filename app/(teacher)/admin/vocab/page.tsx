"use client";

/**
 * Bộ từ vựng của giáo viên: thư viện + bộ của mình, tự nhóm theo tên bộ
 * (bộ đề ETS → lưới Test 1…10 × phần, Part 5/6/7, bộ của thầy theo Part).
 * Chọn một hoặc nhiều bộ → "Giao ôn tập" (lib/vocab/review-run.ts).
 */

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { loadPackDecks } from "@/components/admin/homework/VocabPackPicker";
import GiaoOnDialog from "@/components/admin/vocab/GiaoOnDialog";
import type { PackDeckRow } from "@/lib/vocab/hw-pack";

type RunRow = { id: string; code: string; title: string; status: string; createdAt: string; codes: string[]; classIds: string[] };
type DeckRunInfo = { at: string; label: string; done: number; invited: number; status: string; times: number };
type Deck = PackDeckRow & { nguon: "lib" | "mine"; nhom: string; test?: number; phan?: number };

const TRANG_THAI: Record<string, { chu: string; mau: string }> = {
  lobby: { chu: "Phòng chờ", mau: "#B26A00" },
  racing: { chu: "Đang đua", mau: "#2E7D32" },
  ended: { chu: "Đã xong", mau: "#6F6B88" },
};
const so = (a: string, b: string) => a.localeCompare(b, "vi", { numeric: true, sensitivity: "base" });

/** Nhóm theo tên: "TEST 3 - ETS 2026 (RC) - P1" → nhóm "ETS 2026 (RC)", đề 3, phần 1. */
function phanLoai(d: PackDeckRow, nguon: "lib" | "mine"): Deck {
  const ets = d.title.match(/^\s*TEST\s+(\d+)\s*-\s*(ETS\s*\d{4}\s*\((?:RC|LC)\))\s*-\s*P(\d)/i);
  if (ets) return { ...d, nguon, nhom: ets[2].replace(/\s+/g, " ").toUpperCase(), test: Number(ets[1]), phan: Number(ets[3]) };
  const part = d.part ?? Number(d.title.match(/PART\s*(\d)/i)?.[1] ?? 0);
  if (nguon === "mine") return { ...d, nguon, nhom: "Bộ của thầy" + (part ? ` · Part ${part}` : "") };
  return { ...d, nguon, nhom: part ? `Part ${part}` : "Thư viện khác" };
}

export default function AdminVocabPage() {
  const [decks, setDecks] = useState<Deck[] | null>(null);
  const [runs, setRuns] = useState<RunRow[]>([]);
  const [daGiao, setDaGiao] = useState<Record<string, DeckRunInfo>>({});
  const [chu, setChu] = useState<Record<string, string>>({});
  const [loi, setLoi] = useState<string | null>(null);
  const [tim, setTim] = useState("");
  const [tab, setTab] = useState("all");
  const [chon, setChon] = useState<string[]>([]);
  const [mo, setMo] = useState<Record<string, boolean>>({});
  const [giao, setGiao] = useState<Deck[] | null>(null);
  const [bao, setBao] = useState<string | null>(null);
  const [lan, setLan] = useState(0);

  useEffect(() => {
    loadPackDecks()
      .then((d) => setDecks([...d.library.map((x) => phanLoai(x, "lib")), ...d.mine.map((x) => phanLoai(x, "mine"))]))
      .catch((e: Error) => setLoi(e.message));
  }, []);

  const ids = decks?.map((d) => d.id).join(",") ?? "";
  useEffect(() => {
    if (!ids) return;
    let huy = false;
    fetch(`/api/vocab/review-runs?overview=1&deckIds=${encodeURIComponent(ids)}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d: { runs?: RunRow[]; overview?: { byDeck: Record<string, DeckRunInfo>; words: Record<string, string> } }) => {
        if (huy) return;
        setRuns(d.runs ?? []);
        setDaGiao(d.overview?.byDeck ?? {});
        setChu(d.overview?.words ?? {});
      })
      .catch(() => undefined);
    return () => {
      huy = true;
    };
  }, [ids, lan]);

  const q = tim.trim().toLowerCase();
  const loc = useMemo(() => {
    if (!decks) return [];
    return decks
      .filter((d) => {
        if (tab === "ets" && d.test === undefined) return false;
        if (tab === "mine" && d.nguon !== "mine") return false;
        if (tab.startsWith("part") && !(d.nguon === "lib" && d.nhom === `Part ${tab.slice(4)}`)) return false;
        if (tab === "chua" && daGiao[d.id]) return false;
        if (tab === "da" && !daGiao[d.id]) return false;
        if (q && !d.title.toLowerCase().includes(q) && !(chu[d.id] ?? "").includes(q)) return false;
        return true;
      })
      .sort((a, b) => so(a.title, b.title));
  }, [decks, tab, q, daGiao, chu]);

  const nhom = useMemo(() => {
    const m = new Map<string, Deck[]>();
    for (const d of loc) m.set(d.nhom, [...(m.get(d.nhom) ?? []), d]);
    const thuTu = (k: string) => (k.startsWith("ETS") ? 0 : k.startsWith("Part") ? 1 : k === "Thư viện khác" ? 2 : 3);
    return [...m.entries()].sort((a, b) => thuTu(a[0]) - thuTu(b[0]) || so(a[0], b[0]));
  }, [loc]);

  const dem = useMemo(() => {
    const ds = decks ?? [];
    const parts = [...new Set(ds.filter((d) => d.nguon === "lib" && d.nhom.startsWith("Part ")).map((d) => d.nhom))].sort(so);
    return {
      tabs: [
        ["all", "Tất cả", ds.length],
        ["ets", "Bộ đề ETS", ds.filter((d) => d.test !== undefined).length],
        ...parts.map((p) => [`part${p.slice(5)}`, p, ds.filter((d) => d.nguon === "lib" && d.nhom === p).length]),
        ["mine", "Bộ của thầy", ds.filter((d) => d.nguon === "mine").length],
        ["chua", "Chưa giao", ds.filter((d) => !daGiao[d.id]).length],
        ["da", "Đã giao", ds.filter((d) => daGiao[d.id]).length],
      ] as [string, string, number][],
    };
  }, [decks, daGiao]);

  const bat = (id: string) => setChon((c) => (c.includes(id) ? c.filter((x) => x !== id) : [...c, id]));
  const dangChon = (decks ?? []).filter((d) => chon.includes(d.id));
  const moNhom = (k: string) => mo[k] ?? (tab !== "all" || !!q || !k.startsWith("Bộ của thầy"));
  const recentClassIds = [...new Set(runs.flatMap((r) => r.classIds))].slice(0, 4);

  const nhan = (d: Deck) => {
    const g = daGiao[d.id];
    if (!g) return <span style={{ color: "#8A86A3" }}>Chưa giao</span>;
    return (
      <span style={{ color: "#2E7D32" }}>
        Đã giao{g.times > 1 ? ` ${g.times} lần` : ""} · {g.label} · {g.done}/{g.invited} xong
      </span>
    );
  };

  return (
    <div className="p-4 md:p-6 max-w-7xl mx-auto" style={{ color: "#1F1D2B" }}>
      <div className="flex flex-wrap gap-6">
        <div className="flex-1 min-w-0 flex flex-col gap-4" style={{ flexBasis: 560 }}>
          <div>
            <h1 className="text-2xl font-extrabold">Bộ từ vựng</h1>
            <p className="text-sm mt-0.5" style={{ color: "#6F6B88" }}>
              Tick một hoặc nhiều bộ rồi bấm <b>Giao ôn tập</b> — giao cho lớp / học viên, không hạn nộp, mở màn đua khi cần.
            </p>
          </div>

          {bao && (
            <div className="flex items-center gap-3 px-4 py-3 rounded-2xl text-sm font-semibold" style={{ background: "#E7F5EA", color: "#1E5E25" }}>
              <span className="flex-1">✓ {bao}</span>
              <button type="button" onClick={() => setBao(null)} aria-label="Đóng thông báo">
                ×
              </button>
            </div>
          )}

          <div className="flex items-center gap-2.5 h-12 px-4 rounded-2xl bg-white" style={{ border: "1.5px solid #DCDAE8" }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#8A86A3" strokeWidth="2" aria-hidden="true">
              <circle cx="11" cy="11" r="7" />
              <path d="M20 20l-3.5-3.5" />
            </svg>
            <label htmlFor="tim-bo" className="sr-only">
              Tìm bộ từ
            </label>
            <input id="tim-bo" value={tim} onChange={(e) => setTim(e.target.value)} placeholder="Tìm bộ hoặc từ trong bộ… (vd: Test 3, quảng cáo, invoice)" className="flex-1 bg-transparent outline-none text-[15px]" />
            {tim && (
              <button type="button" onClick={() => setTim("")} aria-label="Xoá tìm kiếm" className="text-lg" style={{ color: "#8A86A3" }}>
                ×
              </button>
            )}
          </div>

          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Phân loại">
            {dem.tabs.map(([k, ten, n]) => (
              <button
                key={k}
                type="button"
                role="tab"
                aria-selected={tab === k}
                onClick={() => setTab(k)}
                className="h-9 px-3.5 rounded-full text-sm font-bold"
                style={tab === k ? { background: "#4441c4", color: "#fff", border: "1.5px solid #4441c4" } : { background: "#fff", border: "1.5px solid #DCDAE8" }}
              >
                {ten} <span className="font-semibold opacity-70">{n}</span>
              </button>
            ))}
          </div>

          {loi && <p className="text-sm" style={{ color: "#b3261e" }}>{loi}</p>}
          {!decks && !loi && <p className="text-sm" style={{ color: "#6F6B88" }}>Đang tải…</p>}
          {decks && nhom.length === 0 && <p className="text-sm py-6 text-center" style={{ color: "#6F6B88" }}>Không có bộ nào khớp.</p>}

          {nhom.map(([k, ds]) => {
            const open = moNhom(k);
            const laEts = ds.every((d) => d.test !== undefined);
            return (
              <section key={k} className="bg-white rounded-2xl p-4 md:p-5 flex flex-col gap-3" style={{ border: "1px solid #E6E4F0" }}>
                <div className="flex items-center gap-2">
                  <h2 className="flex-1 text-[17px] font-extrabold">
                    {k}{" "}
                    <span className="text-sm font-semibold" style={{ color: "#6F6B88" }}>
                      · {ds.length} bộ
                    </span>
                  </h2>
                  <button type="button" aria-expanded={open} onClick={() => setMo((m) => ({ ...m, [k]: !open }))} className="text-sm font-bold" style={{ color: "#4441c4" }}>
                    {open ? "Thu gọn ▴" : "Mở ▾"}
                  </button>
                </div>
                {open && laEts && (
                  <div className="grid gap-2.5 grid-cols-2 sm:grid-cols-3 lg:grid-cols-5">
                    {[...new Set(ds.map((d) => d.test!))]
                      .sort((a, b) => a - b)
                      .map((t) => {
                        const phan = ds.filter((d) => d.test === t).sort((a, b) => (a.phan ?? 0) - (b.phan ?? 0));
                        const on = phan.some((d) => chon.includes(d.id));
                        return (
                          <div key={t} className="rounded-2xl p-3 flex flex-col gap-2" style={{ border: `1.5px solid ${on ? "#4441c4" : "#ECEAF4"}`, background: on ? "#F1F0FF" : "#fff" }}>
                            <p className="text-[15px] font-extrabold">Test {t}</p>
                            {phan.map((d) => (
                              <label key={d.id} className="flex items-center gap-2 text-[13px] font-semibold cursor-pointer">
                                <input type="checkbox" checked={chon.includes(d.id)} onChange={() => bat(d.id)} className="w-4 h-4" />
                                Phần {d.phan} · {d.cardCount} từ
                              </label>
                            ))}
                            <span className="text-xs font-semibold">{nhan(phan[0])}</span>
                          </div>
                        );
                      })}
                  </div>
                )}
                {open &&
                  !laEts &&
                  ds.map((d) => (
                    <div key={d.id} className="flex items-center gap-3 px-3 py-2.5 rounded-xl" style={{ border: `1px solid ${chon.includes(d.id) ? "#4441c4" : "#ECEAF4"}`, background: chon.includes(d.id) ? "#F1F0FF" : "#fff" }}>
                      <input type="checkbox" aria-label={`Chọn ${d.title}`} checked={chon.includes(d.id)} onChange={() => bat(d.id)} className="w-[18px] h-[18px]" />
                      <div className="flex-1 min-w-0">
                        <p className="text-[15px] font-bold truncate">{d.title}</p>
                        <p className="text-xs" style={{ color: "#6F6B88" }}>
                          {d.nguon === "lib" ? "Thư viện" : "Bộ của thầy"} · {d.cardCount} thẻ · {nhan(d)}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setGiao([d])}
                        disabled={d.cardCount < 2}
                        className="h-9 px-3.5 rounded-full text-[13px] font-bold text-white disabled:opacity-40 shrink-0"
                        style={{ background: "#4441c4" }}
                      >
                        Giao ôn tập
                      </button>
                    </div>
                  ))}
              </section>
            );
          })}
        </div>

        <aside className="w-full lg:w-[300px] shrink-0 flex flex-col gap-4 lg:sticky lg:top-4 self-start">
          <div className="bg-white rounded-2xl p-4 flex flex-col gap-2.5" style={{ border: "1px solid #E6E4F0" }}>
            <p className="text-xs font-extrabold uppercase tracking-wider" style={{ color: "#6F6B88" }}>
              Đang chọn {dangChon.length} bộ
            </p>
            {dangChon.length === 0 ? (
              <p className="text-sm" style={{ color: "#6F6B88" }}>
                Tick các bộ muốn ôn. Chọn nhiều bộ sẽ gộp thành một bài ôn.
              </p>
            ) : (
              <>
                <ul className="text-sm font-semibold flex flex-col gap-1">
                  {dangChon.map((d) => (
                    <li key={d.id} className="flex items-center gap-2">
                      <span className="flex-1 truncate">{d.test !== undefined ? `Test ${d.test} · Phần ${d.phan}` : d.title}</span>
                      <button type="button" onClick={() => bat(d.id)} aria-label={`Bỏ ${d.title}`} style={{ color: "#8A86A3" }}>
                        ×
                      </button>
                    </li>
                  ))}
                </ul>
                <p className="text-xs" style={{ color: "#6F6B88" }}>
                  {dangChon.reduce((a, d) => a + d.cardCount, 0)} từ{dangChon.length > 1 ? " · gộp thành 1 bài ôn" : ""}
                </p>
              </>
            )}
            <button
              type="button"
              disabled={dangChon.length === 0}
              onClick={() => setGiao(dangChon)}
              className="h-11 rounded-full text-[15px] font-extrabold text-white disabled:opacity-40"
              style={{ background: "#4441c4" }}
            >
              Giao ôn tập {dangChon.length > 1 ? `${dangChon.length} bộ ` : ""}→
            </button>
          </div>

          {runs.length > 0 && (
            <div className="bg-white rounded-2xl p-4 flex flex-col gap-2" style={{ border: "1px solid #E6E4F0" }}>
              <p className="text-xs font-extrabold uppercase tracking-wider" style={{ color: "#6F6B88" }}>
                Lần giao gần đây
              </p>
              {runs.slice(0, 8).map((r) => {
                const t = TRANG_THAI[r.status] ?? TRANG_THAI.ended;
                return (
                  <Link key={r.id} href={`/admin/vocab/dua/${r.id}`} className="flex flex-col gap-0.5 px-3 py-2 rounded-xl hover:bg-[#F1F0FF]" style={{ background: "#F7F6FB" }}>
                    <span className="text-[13px] font-bold truncate">{r.title}</span>
                    <span className="text-xs" style={{ color: "#6F6B88" }}>
                      {r.codes.length} HV · {new Date(r.createdAt).toLocaleString("vi-VN", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })} ·{" "}
                      <b style={{ color: t.mau }}>{t.chu}</b>
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </aside>
      </div>

      {giao && (
        <GiaoOnDialog
          decks={giao}
          recentClassIds={recentClassIds}
          onClose={() => setGiao(null)}
          onDone={(msg) => {
            setBao(msg);
            setChon([]);
            setLan((n) => n + 1);
          }}
        />
      )}
    </div>
  );
}
