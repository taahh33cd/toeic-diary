"use client";

/**
 * Màn chiếu của một lần giao ôn (lib/vocab/review-run.ts):
 *   phòng chờ (QR + mã) → đường đua (làn, bảng điểm, từ cả lớp sai) →
 *   bục vinh quang + bảng kết quả. Hỏi server 2 giây một lần.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import type { RunPlayer, RunView } from "@/lib/vocab/review-run";
import type { PackDeckRow } from "@/lib/vocab/hw-pack";
import { loadPackDecks } from "@/components/admin/homework/VocabPackPicker";
import GiaoOnDialog from "./GiaoOnDialog";
import { batNhac, tatNhac, ting } from "./music";

const STUDENT_URL = (process.env.NEXT_PUBLIC_STUDENT_URL ?? "https://toeicdiary.com").replace(/\/$/, "");
const bayGio = () => Date.now();
const fmt = (n: number) => n.toLocaleString("vi-VN");
const MEDAL = ["#FACC15", "#E2E8F0", "#F0A36B"];
const ini = (n: string) =>
  n
    .split(/\s+/)
    .slice(-2)
    .map((w) => w[0] ?? "")
    .join("")
    .toUpperCase();
const mmss = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

export default function RaceScreen({ id }: { id: string }) {
  const [view, setView] = useState<RunView | null>(null);
  const [loi, setLoi] = useState<string | null>(null);
  const [nhac, setNhac] = useState(false);
  const [gioiHan, setGioiHan] = useState<number | null>(null);
  const [toast, setToast] = useState<{ id: number; chu: string; phu: string } | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [now, setNow] = useState(bayGio);
  const [onLai, setOnLai] = useState<PackDeckRow | null>(null);
  const truoc = useRef<Map<string, { rank: number; streak: number; finished: boolean }>>(new Map());
  const toastHen = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const baoToast = useCallback((chu: string, phu: string) => {
    setToast({ id: bayGio(), chu, phu });
    ting();
    clearTimeout(toastHen.current);
    toastHen.current = setTimeout(() => setToast(null), 3500);
  }, []);

  const nhan = useCallback(
    (v: RunView) => {
      // So với lần trước: ai vượt lên, ai chuỗi dài, ai về đích → thông báo kịch tính
      const cu = truoc.current;
      if (v.status === "racing" && cu.size) {
        let tin: [string, string] | null = null;
        v.players.forEach((p, i) => {
          const c = cu.get(p.code);
          if (!c) return;
          if (p.finished && !c.finished) tin = [`🏁 ${p.name} về đích!`, `Hạng ${i + 1} · ${fmt(p.score)} điểm`];
          else if (!tin && i < 3 && c.rank > i) tin = [`⚡ ${p.name} vượt lên hạng ${i + 1}!`, `${fmt(p.score)} điểm`];
          else if (!tin && p.streak >= 5 && p.streak % 5 === 0 && c.streak < p.streak) tin = [`🔥 ${p.name} chuỗi ${p.streak} câu đúng!`, "Không ai cản nổi"];
        });
        if (tin) baoToast(tin[0], tin[1]);
      }
      truoc.current = new Map(v.players.map((p, i) => [p.code, { rank: i, streak: p.streak, finished: p.finished }]));
      setView(v);
    },
    [baoToast],
  );

  const tai = useCallback(async () => {
    try {
      const r = await fetch(`/api/vocab/review-runs/${encodeURIComponent(id)}`, { cache: "no-store" });
      const d = (await r.json()) as RunView & { error?: string };
      if (!r.ok) throw new Error(d.error ?? "Không tải được");
      nhan(d);
      setLoi(null);
    } catch (e) {
      setLoi(e instanceof Error ? e.message : "Không tải được");
    }
  }, [id, nhan]);

  useEffect(() => {
    const dau = setTimeout(() => void tai(), 0);
    const t = setInterval(() => void tai(), 2000);
    const dong = setInterval(() => setNow(bayGio()), 1000);
    return () => {
      clearTimeout(dau);
      clearInterval(t);
      clearInterval(dong);
      tatNhac();
    };
  }, [tai]);

  const ma = view?.code;
  useEffect(() => {
    if (!ma) return;
    QRCode.toDataURL(`${STUDENT_URL}/on/${ma}`, { margin: 1, width: 560, color: { dark: "#2B2118", light: "#FFFFFF" } })
      .then(setQr)
      .catch(() => setQr(null));
  }, [ma]);

  async function lenh(body: object) {
    const r = await fetch(`/api/vocab/review-runs/${encodeURIComponent(id)}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (r.ok) nhan((await r.json()) as RunView);
  }

  function doiNhac() {
    if (nhac) tatNhac();
    else batNhac();
    setNhac(!nhac);
  }

  async function onLaiTuKho() {
    if (!view) return;
    const d = await loadPackDecks().catch(() => null);
    const row = d ? [...d.mine, ...d.library].find((x) => x.id === view.deckId) : undefined;
    setOnLai(row ?? { id: view.deckId, title: view.title.replace(/^Ôn tập:\s*/, ""), slug: "", part: null, cardCount: 0, withImage: 0, withExample: 0 });
  }

  function xuatCsv() {
    if (!view) return;
    const dong = [
      ["Hạng", "Học viên", "Mã", "Điểm", "% đúng", "Thời gian", "Số câu sai", "Từ sai"],
      ...view.players.map((p, i) => [
        String(i + 1),
        p.name,
        p.code,
        String(p.score),
        p.answered ? `${Math.round((p.correct / p.answered) * 100)}%` : "",
        p.seconds !== null ? mmss(p.seconds) : "chưa xong",
        String(p.wrongCount),
        p.wrongWords.join("; "),
      ]),
    ];
    const csv = "\uFEFF" + dong.map((r) => r.map((c) => `"${c.replace(/"/g, '""')}"`).join(",")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    a.download = `${view.title.replace(/[^\p{L}\p{N}]+/gu, "-")}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  const nen: React.CSSProperties = {
    background: "radial-gradient(circle at 20% 0%, #4A3628, #241A13 70%)",
    color: "#FBF4EA",
    fontFamily: "'Be Vietnam Pro', system-ui, sans-serif",
  };

  if (!view) {
    return (
      <div className="fixed inset-0 z-[60] flex items-center justify-center" style={nen}>
        <p className="text-lg">{loi ?? "Đang mở màn đua…"}</p>
      </div>
    );
  }

  const conLai =
    view.status === "racing" && view.timeLimitSec && view.startedAt
      ? Math.max(0, Math.round((new Date(view.startedAt).getTime() + view.timeLimitSec * 1000 - now) / 1000))
      : null;
  const daChay = view.startedAt ? Math.max(0, Math.round(((view.endedAt ? new Date(view.endedAt).getTime() : now) - new Date(view.startedAt).getTime()) / 1000)) : 0;
  const veDich = view.players.filter((p) => p.finished).length;

  const thanhTren = (
    <div className="flex items-center gap-3 flex-wrap">
      <Link href="/admin/vocab" className="text-sm font-semibold opacity-80 hover:opacity-100" style={{ color: "#F0A36B" }}>
        ← Bộ từ vựng
      </Link>
      <p className="flex-1 min-w-0 text-xl md:text-2xl font-extrabold truncate">
        {view.title}
        {view.status === "racing" && (
          <span className="font-semibold text-base" style={{ color: "#C9B49C" }}>
            {" "}
            · {view.players.length} đang đua · {veDich} về đích
          </span>
        )}
      </p>
      {view.status === "racing" && (
        <span className="px-4 py-1.5 rounded-full text-xl font-extrabold tabular-nums" style={{ background: "#3F2F25" }}>
          ⏱ {conLai !== null ? mmss(conLai) : mmss(daChay)}
        </span>
      )}
      <button type="button" onClick={doiNhac} className="h-11 px-4 rounded-full font-bold" style={{ border: "2px solid #6B5442" }} aria-label={nhac ? "Tắt nhạc" : "Bật nhạc"}>
        ♪ {nhac ? "Tắt nhạc" : "Bật nhạc"}
      </button>
      {view.status === "racing" && (
        <button
          type="button"
          onClick={() => window.confirm("Kết thúc cuộc đua? HV vẫn làm tiếp ở nhà được và điểm vẫn được tính.") && void lenh({ action: "end" })}
          className="h-11 px-5 rounded-full font-extrabold text-white"
          style={{ background: "#E5484D" }}
        >
          Kết thúc
        </button>
      )}
    </div>
  );

  return (
    <div className="fixed inset-0 z-[60] overflow-y-auto" style={nen}>
      <div className="min-h-full flex flex-col gap-5 p-5 md:p-8 lg:px-12">
        {thanhTren}
        {loi && <p className="text-sm" style={{ color: "#FCA5A5" }}>Mất kết nối: {loi} — đang thử lại…</p>}

        {view.status === "lobby" && (
          <div className="flex flex-col lg:flex-row gap-8 flex-1">
            <div className="lg:w-[460px] shrink-0 rounded-[32px] p-6 flex flex-col items-center gap-4" style={{ background: "#FBF6EE", color: "#2B2118" }}>
              {qr ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={qr} alt="Mã QR vào phòng" width={280} height={280} className="w-[280px] h-[280px]" />
              ) : (
                <div className="w-[280px] h-[280px] rounded-2xl" style={{ background: "#EEE5DA" }} />
              )}
              <p className="text-xl font-bold">{STUDENT_URL.replace(/^https?:\/\//, "")}/on</p>
              <p className="text-6xl font-extrabold tracking-[.14em]" style={{ color: "#C2602D" }}>
                {view.code}
              </p>
              <p className="text-sm text-center" style={{ color: "#6B5442" }}>
                Quét QR hoặc nhập mã · đăng nhập bằng mã học viên
              </p>
            </div>
            <div className="flex-1 min-w-0 flex flex-col gap-5">
              <p className="text-6xl font-extrabold leading-none">
                {view.players.length}
                <span className="text-3xl" style={{ color: "#C9B49C" }}>
                  /{view.invited}
                </span>{" "}
                <span className="text-xl font-semibold" style={{ color: "#E2D2BE" }}>
                  học viên đã vào phòng
                </span>
              </p>
              <div className="flex flex-wrap gap-3 content-start">
                {view.players.map((p, i) => (
                  <span
                    key={p.code}
                    className="px-5 py-2.5 rounded-full text-xl font-bold"
                    style={i === view.players.length - 1 ? { background: "#F0A36B", color: "#2B2118" } : { background: "#3F2F25" }}
                  >
                    {p.name}
                  </span>
                ))}
                {view.players.length === 0 && <p className="text-lg" style={{ color: "#C9B49C" }}>Chưa ai vào — chờ học viên quét mã…</p>}
              </div>
              <div className="mt-auto flex flex-wrap items-center gap-4 p-5 rounded-[28px]" style={{ background: "rgba(251,244,234,.08)", border: "1px solid #5B4636" }}>
                <div className="flex-1 min-w-[260px]">
                  <p className="text-sm font-bold mb-2" style={{ color: "#E2D2BE" }}>
                    Thời gian đua
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {([null, 300, 600, 900] as const).map((s) => (
                      <button
                        key={String(s)}
                        type="button"
                        onClick={() => setGioiHan(s)}
                        aria-pressed={gioiHan === s}
                        className="px-4 py-2 rounded-full font-bold"
                        style={gioiHan === s ? { background: "#F0A36B", color: "#2B2118" } : { border: "2px solid #6B5442" }}
                      >
                        {s ? `${s / 60} phút` : "Không giới hạn"}
                      </button>
                    ))}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (!nhac) doiNhac();
                    void lenh({ action: "start", timeLimitSec: gioiHan });
                  }}
                  className="h-16 px-10 rounded-full text-2xl font-extrabold text-white"
                  style={{ background: "linear-gradient(135deg,#34C38F,#22A06B)", boxShadow: "0 6px 0 #15784F" }}
                >
                  Bắt đầu ▶
                </button>
              </div>
            </div>
          </div>
        )}

        {view.status === "racing" && (
          <div className="flex flex-col xl:flex-row gap-6 flex-1">
            <div className="flex-1 min-w-0 rounded-[28px] p-4 md:p-5 flex flex-col gap-1.5" style={{ background: "rgba(251,244,234,.05)", border: "1px solid #5B4636" }}>
              {view.players.length === 0 && <p className="text-lg p-4" style={{ color: "#C9B49C" }}>Chưa ai trả lời câu nào…</p>}
              {view.players.map((p, i) => (
                <Lane key={p.code} p={p} i={i} compact={view.players.length > 14} />
              ))}
            </div>
            <div className="xl:w-[380px] shrink-0 flex flex-col gap-4">
              {toast && (
                <div key={toast.id} className="px-5 py-4 rounded-[22px] animate-[pop_.4s_ease-out]" style={{ background: "linear-gradient(135deg,#FACC15,#F97316)", color: "#2B2118" }}>
                  <p className="text-xl font-extrabold">{toast.chu}</p>
                  <p className="text-sm font-semibold">{toast.phu}</p>
                </div>
              )}
              <div className="p-5 rounded-[22px] flex flex-col gap-2.5" style={{ background: "rgba(251,244,234,.07)", border: "1px solid #5B4636" }}>
                <p className="text-sm font-extrabold uppercase tracking-wider" style={{ color: "#F0A36B" }}>
                  Top 3
                </p>
                {view.players.slice(0, 3).map((p, i) => (
                  <div key={p.code} className="flex items-center gap-3">
                    <span className="w-8 h-8 rounded-full flex items-center justify-center font-extrabold" style={{ background: MEDAL[i], color: "#2B2118" }}>
                      {i + 1}
                    </span>
                    <span className="flex-1 text-lg font-bold truncate">{p.name}</span>
                    <span className="text-lg font-extrabold tabular-nums">{fmt(p.score)}</span>
                  </div>
                ))}
              </div>
              <TuKho view={view} />
            </div>
          </div>
        )}

        {view.status === "ended" && (
          <div className="flex flex-col xl:flex-row gap-8 flex-1">
            <div className="xl:w-[560px] shrink-0 flex flex-col gap-4">
              <p className="text-sm font-bold uppercase tracking-wider" style={{ color: "#F0A36B" }}>
                Kết thúc · {mmss(daChay)}
              </p>
              <h1 className="text-5xl font-extrabold">Bục vinh quang 🏆</h1>
              <div className="flex items-end justify-center gap-3 pt-6 flex-1">
                {[1, 0, 2].map((i) => {
                  const p = view.players[i];
                  const cao = [280, 200, 150][i];
                  return (
                    <div key={i} className="flex flex-col items-center gap-2" style={{ width: i === 0 ? 180 : 160 }}>
                      <p className="text-xl font-extrabold text-center leading-tight min-h-[2.5em] flex items-end">{p?.name ?? "—"}</p>
                      <p className="font-bold" style={{ color: MEDAL[i] }}>
                        {p ? `${fmt(p.score)} điểm` : ""}
                      </p>
                      <div
                        className="w-full rounded-t-[20px] flex justify-center pt-3 text-6xl font-extrabold"
                        style={{ height: cao, background: `linear-gradient(180deg, ${MEDAL[i]}, ${["#F59E0B", "#94A3B8", "#C2602D"][i]})`, color: "#2B2118" }}
                      >
                        {i + 1}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
            <div className="flex-1 min-w-0 flex flex-col gap-4">
              <p className="text-xl font-extrabold">
                Kết quả cả lớp{" "}
                <span className="text-base font-semibold" style={{ color: "#C9B49C" }}>
                  · {view.players.length}/{view.invited} HV · HV làm ở nhà sau buổi học vẫn được thêm vào bảng
                </span>
              </p>
              <div className="overflow-x-auto rounded-[20px]" style={{ border: "1px solid #4A3628" }}>
                <table className="w-full text-[15px]" style={{ borderCollapse: "separate", borderSpacing: 0 }}>
                  <thead>
                    <tr style={{ background: "#3F2F25", color: "#F0A36B" }}>
                      {["Hạng", "Học viên", "Điểm", "% đúng", "Thời gian", "Từ sai"].map((h, i) => (
                        <th key={h} scope="col" className="px-3 py-2.5 text-xs font-extrabold uppercase tracking-wider" style={{ textAlign: i >= 2 && i <= 4 ? "right" : "left" }}>
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {view.players.map((p, i) => (
                      <tr key={p.code}>
                        <td className="px-3 py-2 font-extrabold" style={{ borderTop: "1px solid #4A3628", color: MEDAL[i] ?? "#FBF4EA" }}>
                          {i + 1}
                        </td>
                        <th scope="row" className="px-3 py-2 text-left font-bold" style={{ borderTop: "1px solid #4A3628" }}>
                          {p.name}
                        </th>
                        <td className="px-3 py-2 text-right font-extrabold tabular-nums" style={{ borderTop: "1px solid #4A3628" }}>
                          {fmt(p.score)}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums" style={{ borderTop: "1px solid #4A3628" }}>
                          {p.answered ? `${Math.round((p.correct / p.answered) * 100)}%` : "—"}
                        </td>
                        <td className="px-3 py-2 text-right tabular-nums" style={{ borderTop: "1px solid #4A3628" }}>
                          {p.seconds !== null ? mmss(p.seconds) : "chưa xong"}
                        </td>
                        <td className="px-3 py-2" style={{ borderTop: "1px solid #4A3628", color: p.wrongWords.length ? "#FCA5A5" : "#C9B49C" }}>
                          {p.wrongWords.length ? `${p.wrongWords.slice(0, 2).join(", ")}${p.wrongWords.length > 2 ? `, +${p.wrongWords.length - 2}` : ""}` : "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="mt-auto flex flex-wrap gap-3">
                {view.hard.length > 0 && (
                  <button
                    type="button"
                    onClick={() => void onLaiTuKho()}
                    className="flex-1 min-w-[260px] h-14 rounded-full text-lg font-extrabold text-white"
                    style={{ background: "linear-gradient(135deg,#F87171,#E5484D)", boxShadow: "0 5px 0 #B4232A" }}
                  >
                    ↻ Ôn lại {Math.min(5, view.hard.length)} từ cả lớp sai nhiều
                  </button>
                )}
                <button type="button" onClick={xuatCsv} className="h-14 px-6 rounded-full font-bold" style={{ border: "2px solid #6B5442" }}>
                  Xuất kết quả (CSV)
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {onLai && view && (
        <div style={{ color: "#1f1f1f" }}>
          <GiaoOnDialog
            decks={[onLai]}
            onClose={() => setOnLai(null)}
            words={view.hard.slice(0, 5).map((h) => ({ wordKey: h.wordKey, word: h.word }))}
            preset={{ classIds: view.classIds, codes: view.classIds.length ? [] : view.codes, modes: view.modes }}
          />
        </div>
      )}
      <style>{`@keyframes pop{from{transform:scale(.85);opacity:0}to{transform:scale(1);opacity:1}}`}</style>
    </div>
  );
}

function Lane({ p, i, compact }: { p: RunPlayer; i: number; compact: boolean }) {
  const pct = Math.min(p.progress, 96);
  const mau = MEDAL[i] ?? "#F0A36B";
  return (
    <div className="flex items-center gap-3" style={{ height: compact ? 40 : 52 }}>
      <span className="w-8 text-right text-lg font-extrabold" style={{ color: i < 3 ? mau : "#C9B49C" }}>
        {i + 1}
      </span>
      <span className="w-32 md:w-40 text-base md:text-lg font-bold truncate">{p.name}</span>
      <div className="flex-1 relative rounded-full" style={{ height: compact ? 26 : 34, background: "repeating-linear-gradient(90deg,#3A2B21 0 38px,#33261D 38px 76px)", border: "1px solid #4A3628" }}>
        <div className="absolute inset-y-0 left-0 rounded-full transition-[width] duration-700" style={{ width: `${pct}%`, background: `linear-gradient(90deg, transparent, ${mau}55)` }} />
        <span
          className="absolute top-1/2 rounded-full flex items-center justify-center font-extrabold transition-[left] duration-700"
          style={{
            left: `${pct}%`,
            transform: "translate(-50%,-50%)",
            width: compact ? 30 : 40,
            height: compact ? 30 : 40,
            fontSize: compact ? 11 : 13,
            background: mau,
            color: "#2B2118",
            border: "3px solid #FBF4EA",
          }}
        >
          {p.finished ? "✓" : ini(p.name)}
        </span>
        <span className="absolute right-2 top-1/2 -translate-y-1/2" aria-hidden="true">
          🏁
        </span>
      </div>
      <span className="w-20 text-right text-lg font-extrabold tabular-nums">{fmt(p.score)}</span>
      <span className="w-16 text-sm font-bold" style={{ color: "#FCA5A5" }}>
        {p.wrongCount ? `sai ${p.wrongCount}` : ""}
      </span>
    </div>
  );
}

function TuKho({ view }: { view: RunView }) {
  return (
    <div className="p-5 rounded-[22px] flex flex-col gap-2" style={{ background: "rgba(251,244,234,.07)", border: "1px solid #5B4636" }}>
      <p className="text-sm font-extrabold uppercase tracking-wider" style={{ color: "#FCA5A5" }}>
        Cả lớp đang sai nhiều
      </p>
      {view.hard.length === 0 && <p style={{ color: "#C9B49C" }}>Chưa ai sai từ nào 👏</p>}
      {view.hard.slice(0, 6).map((h) => (
        <div key={h.wordKey} className="flex items-center gap-2">
          <span className="flex-1 min-w-0 text-lg font-bold truncate">
            {h.word}
            {h.meaningVi && (
              <span className="font-medium text-sm" style={{ color: "#C9B49C" }}>
                {" "}
                · {h.meaningVi}
              </span>
            )}
          </span>
          <span className="px-2.5 py-0.5 rounded-full text-sm font-extrabold" style={{ background: "rgba(229,72,77,.25)", color: "#FCA5A5" }}>
            {h.n} HV
          </span>
        </div>
      ))}
    </div>
  );
}
