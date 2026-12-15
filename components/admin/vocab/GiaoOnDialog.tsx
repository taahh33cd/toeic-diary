"use client";

/**
 * Bảng "Giao ôn tập" một bộ từ: chọn lớp / HV có mã, hoạt động Luyện nhớ và
 * game, có lật thẻ trước hay không → tạo BTVN (không hạn nộp) + mở phòng đua.
 */

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { MODE_ORDER, type PackDeckRow } from "@/lib/vocab/hw-pack";
import { GAME_LABEL, GAME_MODES } from "@/lib/vocab/review-run";
import { LABEL } from "@/components/vocab/kit/ui";

type Targets = { classes: { id: string; name: string; size: number }[]; students: { code: string; name: string }[] };

const MAC_DINH = new Set<string>(["word-to-meaning", "listen-to-word", "meaning-to-typing", "game-match"]);
const CAN_ANH = (m: string) => m.includes("image");
const CAN_VI_DU = (m: string) => m.startsWith("cloze-");

export default function GiaoOnDialog({
  deck,
  onClose,
  words,
  preset,
}: {
  deck: Pick<PackDeckRow, "id" | "title" | "cardCount" | "withImage" | "withExample">;
  onClose: () => void;
  /** Ôn lại một số từ (từ khó của lần trước) */
  words?: { wordKey: string; word: string }[];
  /** Mở sẵn lớp/HV/hoạt động của lần trước */
  preset?: { classIds: string[]; codes: string[]; modes: string[] };
}) {
  const router = useRouter();
  const [targets, setTargets] = useState<Targets | null>(null);
  const [lop, setLop] = useState<string[]>(preset?.classIds ?? []);
  const [hv, setHv] = useState<string[]>(preset?.codes.filter(() => !preset.classIds.length) ?? []);
  const [tim, setTim] = useState("");
  const [modes, setModes] = useState<Set<string>>(new Set(preset?.modes ?? MAC_DINH));
  const [learn, setLearn] = useState(false);
  const [dang, setDang] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);

  useEffect(() => {
    let huy = false;
    fetch("/api/vocab/review-runs?targets=1", { cache: "no-store" })
      .then((r) => r.json())
      .then((d: { targets?: Targets; error?: string }) => {
        if (huy) return;
        if (d.targets) setTargets(d.targets);
        else setLoi(d.error ?? "Không tải được danh sách lớp");
      })
      .catch(() => !huy && setLoi("Không tải được danh sách lớp"));
    return () => {
      huy = true;
    };
  }, []);

  const goiY = useMemo(() => {
    const q = tim.trim().toLowerCase();
    if (!q || !targets) return [];
    return targets.students.filter((s) => !hv.includes(s.code) && (s.code.toLowerCase().includes(q) || s.name.toLowerCase().includes(q))).slice(0, 8);
  }, [tim, targets, hv]);

  const tat = (m: string) => (CAN_ANH(m) && deck.withImage === 0) || (CAN_VI_DU(m) && deck.withExample === 0);
  const bat = (m: string) =>
    setModes((s) => {
      const n = new Set(s);
      if (n.has(m)) n.delete(m);
      else n.add(m);
      return n;
    });

  const soHv = lop.reduce((a, id) => a + (targets?.classes.find((c) => c.id === id)?.size ?? 0), 0) + hv.length;
  const chon = [...modes].filter((m) => !tat(m));

  async function giao() {
    setDang(true);
    setLoi(null);
    try {
      const r = await fetch("/api/vocab/review-runs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ deckId: deck.id, classIds: lop, codes: hv, modes: chon, learn, words: words?.map((w) => w.wordKey) ?? [] }),
      });
      const d = (await r.json().catch(() => ({}))) as { id?: string; error?: string };
      if (!r.ok || !d.id) throw new Error(d.error ?? "Không giao được");
      router.push(`/admin/vocab/dua/${d.id}`);
    } catch (e) {
      setLoi(e instanceof Error ? e.message : "Không giao được");
      setDang(false);
    }
  }

  const chip = (on: boolean): React.CSSProperties => ({
    background: on ? "#4441c4" : "#fff",
    color: on ? "#fff" : "inherit",
    border: `1.5px solid ${on ? "#4441c4" : "rgba(0,0,0,.12)"}`,
  });

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-3 sm:p-8 overflow-y-auto" style={{ background: "rgba(20,20,40,.45)" }} onClick={onClose}>
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Giao ôn tập"
        onClick={(e) => e.stopPropagation()}
        className="w-full bg-white rounded-2xl p-5 sm:p-6 flex flex-col gap-5 shadow-2xl"
        style={{ maxWidth: 640 }}
      >
        <div className="flex items-start gap-3">
          <div className="flex-1 min-w-0">
            <h2 className="text-xl font-extrabold">Giao ôn tập</h2>
            <p className="text-sm opacity-70 truncate">
              {deck.title} · {words?.length ? `${words.length} từ khó` : `${deck.cardCount} từ`} · không hạn nộp
            </p>
            {words?.length ? <p className="text-xs opacity-60 mt-1">{words.map((w) => w.word).join(", ")}</p> : null}
          </div>
          <button type="button" onClick={onClose} aria-label="Đóng" className="w-9 h-9 rounded-full text-lg" style={{ background: "rgba(0,0,0,.05)" }}>
            ×
          </button>
        </div>

        <div className="flex flex-col gap-2">
          <p className="text-xs font-extrabold uppercase tracking-wider opacity-60">Giao cho</p>
          {!targets && !loi && <p className="text-sm opacity-60">Đang tải lớp…</p>}
          <div className="flex flex-wrap gap-2">
            {targets?.classes.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setLop((l) => (l.includes(c.id) ? l.filter((x) => x !== c.id) : [...l, c.id]))}
                className="px-3 py-1.5 rounded-full text-sm font-semibold"
                style={chip(lop.includes(c.id))}
                aria-pressed={lop.includes(c.id)}
              >
                {c.name} ({c.size})
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-2">
            {hv.map((code) => (
              <span key={code} className="px-3 py-1.5 rounded-full text-sm font-semibold" style={chip(true)}>
                {targets?.students.find((s) => s.code === code)?.name ?? code}{" "}
                <button type="button" aria-label={`Bỏ ${code}`} onClick={() => setHv((l) => l.filter((x) => x !== code))}>
                  ×
                </button>
              </span>
            ))}
          </div>
          <div className="relative">
            <label htmlFor="tim-hv" className="sr-only">
              Thêm học viên
            </label>
            <input
              id="tim-hv"
              value={tim}
              onChange={(e) => setTim(e.target.value)}
              placeholder="＋ Thêm học viên (gõ tên hoặc mã)"
              className="w-full px-3 py-2 rounded-xl text-sm outline-none"
              style={{ border: "1.5px solid rgba(0,0,0,.12)" }}
            />
            {goiY.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-1 bg-white rounded-xl shadow-lg z-10 overflow-hidden" style={{ border: "1px solid rgba(0,0,0,.1)" }}>
                {goiY.map((s) => (
                  <button
                    key={s.code}
                    type="button"
                    onClick={() => {
                      setHv((l) => [...l, s.code]);
                      setTim("");
                    }}
                    className="w-full text-left px-3 py-2 text-sm hover:bg-black/5"
                  >
                    <b>{s.name}</b> <span className="opacity-60">· {s.code}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <p className="text-xs font-extrabold uppercase tracking-wider opacity-60">Luyện nhớ</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {MODE_ORDER.map((m) => (
              <label key={m} className={`flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-semibold ${tat(m) ? "opacity-40" : "cursor-pointer"}`} style={chip(false)}>
                <input type="checkbox" disabled={tat(m)} checked={modes.has(m) && !tat(m)} onChange={() => bat(m)} />
                <span className="min-w-0">{LABEL[m] ?? m}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <p className="text-xs font-extrabold uppercase tracking-wider opacity-60">Game · chơi hết 1 lượt là xong</p>
          <div className="grid grid-cols-2 gap-2">
            {GAME_MODES.map((g) => (
              <label key={g} className="flex items-center gap-2 px-3 py-2 rounded-xl text-sm font-semibold cursor-pointer" style={chip(false)}>
                <input type="checkbox" checked={modes.has(g)} onChange={() => bat(g)} />
                {GAME_LABEL[g]}
              </label>
            ))}
          </div>
        </div>

        <label className="flex items-center gap-3 px-4 py-3 rounded-xl cursor-pointer" style={{ border: "1.5px solid rgba(0,0,0,.12)" }}>
          <span className="flex-1">
            <span className="block text-sm font-bold">Lật thẻ trước (Học)</span>
            <span className="block text-xs opacity-60">Bật khi ôn bộ đã lâu không học</span>
          </span>
          <input type="checkbox" checked={learn} onChange={(e) => setLearn(e.target.checked)} className="w-5 h-5" />
        </label>

        {loi && (
          <p className="text-sm px-3 py-2 rounded-lg" style={{ background: "rgba(179,38,30,.1)", color: "#b3261e" }}>
            {loi}
          </p>
        )}

        <div className="flex items-center gap-3 flex-wrap">
          <p className="flex-1 text-xs opacity-70" style={{ minWidth: 200 }}>
            {soHv} HV · {chon.length} hoạt động · HV thấy ngay trong Nhiệm vụ + nhận thông báo
          </p>
          <button
            type="button"
            disabled={dang || soHv === 0 || chon.length === 0}
            onClick={giao}
            className="px-6 py-3 rounded-full text-white font-extrabold disabled:opacity-50"
            style={{ background: "#4441c4" }}
          >
            {dang ? "Đang giao…" : "Giao & mở màn đua →"}
          </button>
        </div>
      </section>
    </div>
  );
}
