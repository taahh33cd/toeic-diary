"use client";

/**
 * Bảng "Giao ôn tập" (2 cột): trái chọn lớp / HV (tìm theo tên, bỏ tick em
 * vắng), phải chọn hoạt động (mẫu Nhanh / Chuẩn / Kỹ hoặc tự chọn). Hai nút:
 * chỉ giao (làm ở nhà) hoặc giao rồi mở màn đua. Nhớ lựa chọn hoạt động của
 * lần trước trên máy này.
 */

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { packMinutes, type PackDeckRow } from "@/lib/vocab/hw-pack";
import { GAME_LABEL, GAME_MODES } from "@/lib/vocab/review-run";
import { LABEL } from "@/components/vocab/kit/ui";

type Member = { code: string; name: string };
type Targets = {
  classes: { id: string; name: string; members: Member[] }[];
  students: { code: string; name: string; classes: string[] }[];
};
export type DeckLite = Pick<PackDeckRow, "id" | "title" | "cardCount" | "withImage" | "withExample">;

const NHOM: { ten: string; modes: string[] }[] = [
  { ten: "Nhìn & chọn", modes: ["word-to-meaning", "meaning-to-word", "word-to-image", "image-to-word"] },
  { ten: "Nghe", modes: ["listen-to-word", "listen-to-meaning", "listen-to-image"] },
  { ten: "Trong câu", modes: ["cloze-to-word", "wordform-to-word"] },
  { ten: "Gõ từ", modes: ["meaning-to-typing", "image-to-typing", "cloze-to-typing", "listen-to-typing"] },
  { ten: "Game · chơi hết 1 lượt", modes: [...GAME_MODES] },
];
const MAU: { id: string; ten: string; modes: string[] }[] = [
  { id: "nhanh", ten: "Nhanh", modes: ["word-to-meaning", "game-match"] },
  { id: "chuan", ten: "Chuẩn", modes: ["word-to-meaning", "listen-to-word", "meaning-to-typing", "game-match"] },
  { id: "ky", ten: "Kỹ", modes: ["word-to-meaning", "meaning-to-word", "listen-to-word", "meaning-to-typing", "cloze-to-typing", "listen-to-typing"] },
];
const NHO = "vocab:giaoOn:last";
const nhanCua = (m: string) => (m.startsWith("game-") ? GAME_LABEL[m as keyof typeof GAME_LABEL] : LABEL[m] ?? m);

function docNho(): { modes: string[]; learn: boolean } | null {
  try {
    const v = JSON.parse(localStorage.getItem(NHO) ?? "null") as { modes?: unknown; learn?: unknown } | null;
    return v && Array.isArray(v.modes) ? { modes: v.modes.filter((x): x is string => typeof x === "string"), learn: v.learn === true } : null;
  } catch {
    return null;
  }
}

export default function GiaoOnDialog({
  decks,
  onClose,
  onDone,
  words,
  preset,
  recentClassIds = [],
}: {
  decks: DeckLite[];
  onClose: () => void;
  /** "Chỉ giao": giao xong báo lại trang để hiện thông báo */
  onDone?: (msg: string) => void;
  /** Ôn lại một số từ (từ khó của lần trước) */
  words?: { wordKey: string; word: string }[];
  /** Mở sẵn lớp/HV/hoạt động của lần trước */
  preset?: { classIds: string[]; codes: string[]; modes: string[] };
  /** Lớp giao gần đây — nút chọn nhanh */
  recentClassIds?: string[];
}) {
  const router = useRouter();
  const [nho] = useState(() => (preset ? null : docNho()));
  const [targets, setTargets] = useState<Targets | null>(null);
  const [lop, setLop] = useState<string[]>(preset?.classIds ?? []);
  const [vang, setVang] = useState<Set<string>>(new Set());
  const [hv, setHv] = useState<string[]>(preset && !preset.classIds.length ? preset.codes : []);
  const [tim, setTim] = useState("");
  const [modes, setModes] = useState<Set<string>>(new Set(preset?.modes ?? nho?.modes ?? MAU[1].modes));
  const [learn, setLearn] = useState(nho?.learn ?? false);
  const [dang, setDang] = useState<null | "nha" | "dua">(null);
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

  const coAnh = decks.some((d) => d.withImage > 0);
  const coViDu = decks.some((d) => d.withExample > 0);
  const tat = (m: string) => (m.includes("image") && !coAnh) || (m.startsWith("cloze-") && !coViDu);
  const soAn = NHOM.flatMap((g) => g.modes).filter(tat).length;
  const chon = [...modes].filter((m) => !tat(m));
  const mauDangChon = MAU.find((p) => {
    const a = p.modes.filter((m) => !tat(m));
    return a.length === chon.length && a.every((m) => modes.has(m));
  })?.id;

  const ketQua = useMemo(() => {
    const q = tim.trim().toLowerCase();
    if (!q || !targets) return { lop: [], hv: [] };
    return {
      lop: targets.classes.filter((c) => !lop.includes(c.id) && c.name.toLowerCase().includes(q)).slice(0, 4),
      hv: targets.students
        .filter((s) => !hv.includes(s.code) && (s.name.toLowerCase().includes(q) || s.code.toLowerCase().includes(q)))
        .slice(0, 8),
    };
  }, [tim, targets, lop, hv]);

  const lopChon = (targets?.classes ?? []).filter((c) => lop.includes(c.id));
  const tatCaMa = new Set([...lopChon.flatMap((c) => c.members.map((m) => m.code)).filter((c) => !vang.has(c)), ...hv]);
  const soHv = tatCaMa.size;
  const soThe = words?.length || decks.reduce((a, d) => a + d.cardCount, 0);
  const phut = packMinutes(soThe, Math.max(1, chon.length));

  function bat(m: string) {
    setModes((s) => {
      const n = new Set(s);
      if (n.has(m)) n.delete(m);
      else n.add(m);
      return n;
    });
  }

  async function giao(moDua: boolean) {
    setDang(moDua ? "dua" : "nha");
    setLoi(null);
    try {
      const r = await fetch("/api/vocab/review-runs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          deckIds: decks.map((d) => d.id),
          classIds: lop,
          codes: hv,
          exclude: [...vang],
          modes: chon,
          learn,
          words: words?.map((w) => w.wordKey) ?? [],
        }),
      });
      const d = (await r.json().catch(() => ({}))) as { id?: string; invited?: number; error?: string };
      if (!r.ok || !d.id) throw new Error(d.error ?? "Không giao được");
      try {
        localStorage.setItem(NHO, JSON.stringify({ modes: chon, learn }));
      } catch {
        /* không nhớ được cũng không sao */
      }
      if (moDua) router.push(`/admin/vocab/dua/${d.id}`);
      else {
        onDone?.(`Đã giao ôn tập cho ${d.invited ?? soHv} học viên — HV thấy ngay trong Nhiệm vụ.`);
        onClose();
      }
    } catch (e) {
      setLoi(e instanceof Error ? e.message : "Không giao được");
      setDang(null);
    }
  }

  const pill = (on: boolean): React.CSSProperties => ({
    background: on ? "#4441c4" : "#fff",
    color: on ? "#fff" : "inherit",
    border: `1.5px solid ${on ? "#4441c4" : "#DCDAE8"}`,
  });
  const nhanNho = "text-xs font-extrabold uppercase tracking-wider";

  return (
    <div className="fixed inset-0 z-[70] flex items-start justify-center p-2 sm:p-6 overflow-y-auto" style={{ background: "rgba(30,27,46,.55)" }} onClick={onClose}>
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Giao ôn tập"
        onClick={(e) => e.stopPropagation()}
        className="w-full bg-white rounded-3xl flex flex-col overflow-hidden shadow-2xl"
        style={{ maxWidth: 1100, color: "#1F1D2B" }}
      >
        <div className="flex items-start gap-3 px-5 sm:px-7 py-4" style={{ borderBottom: "1px solid #ECEAF4" }}>
          <div className="flex-1 min-w-0">
            <h2 className="text-xl font-extrabold">Giao ôn tập</h2>
            <p className="text-sm truncate" style={{ color: "#6F6B88" }}>
              {decks.map((d) => d.title).join(" + ")} · {words?.length ? `${words.length} từ khó` : `${soThe} từ`} · không hạn nộp
            </p>
            {words?.length ? (
              <p className="text-xs mt-0.5" style={{ color: "#6F6B88" }}>
                {words.map((w) => w.word).join(", ")}
              </p>
            ) : null}
          </div>
          <button type="button" onClick={onClose} aria-label="Đóng" className="w-10 h-10 rounded-full text-lg shrink-0" style={{ background: "#F1F0F6" }}>
            ×
          </button>
        </div>

        <div className="flex flex-col md:flex-row">
          {/* ── 1 · Giao cho ── */}
          <div className="md:w-1/2 px-5 sm:px-7 py-5 flex flex-col gap-3" style={{ borderRight: "1px solid #ECEAF4" }}>
            <p className={nhanNho} style={{ color: "#6F6B88" }}>
              1 · Giao cho
            </p>
            <div className="relative">
              <label htmlFor="tim-giao" className="sr-only">
                Tìm lớp hoặc học viên
              </label>
              <input
                id="tim-giao"
                value={tim}
                onChange={(e) => setTim(e.target.value)}
                placeholder={targets ? "Tìm lớp hoặc học viên (gõ tên / mã)…" : "Đang tải lớp và học viên…"}
                autoComplete="off"
                className="w-full h-12 px-4 rounded-xl text-[15px] outline-none"
                style={{ border: `2px solid ${tim ? "#4441c4" : "#DCDAE8"}` }}
              />
              {(ketQua.lop.length > 0 || ketQua.hv.length > 0) && (
                <div className="absolute left-0 right-0 top-full mt-1 bg-white rounded-2xl z-10 p-1.5 flex flex-col max-h-80 overflow-y-auto" style={{ border: "1px solid #E6E4F0", boxShadow: "0 14px 30px -12px rgba(30,27,46,.35)" }}>
                  {ketQua.lop.length > 0 && <p className="text-[11px] font-extrabold uppercase px-2.5 pt-1" style={{ color: "#8A86A3" }}>Lớp</p>}
                  {ketQua.lop.map((c) => (
                    <button key={c.id} type="button" onClick={() => (setLop((l) => [...l, c.id]), setTim(""))} className="flex items-center gap-2 px-2.5 py-2 rounded-xl text-left hover:bg-[#F1F0FF]">
                      <span className="flex-1 text-sm font-bold">{c.name}</span>
                      <span className="text-xs" style={{ color: "#6F6B88" }}>{c.members.length} HV</span>
                      <span className="text-xs font-bold" style={{ color: "#4441c4" }}>＋ Thêm</span>
                    </button>
                  ))}
                  {ketQua.hv.length > 0 && <p className="text-[11px] font-extrabold uppercase px-2.5 pt-1" style={{ color: "#8A86A3" }}>Học viên</p>}
                  {ketQua.hv.map((s) => (
                    <button key={s.code} type="button" onClick={() => (setHv((l) => [...l, s.code]), setTim(""))} className="flex items-center gap-2 px-2.5 py-2 rounded-xl text-left hover:bg-[#F1F0FF]">
                      <span className="flex-1 min-w-0">
                        <span className="block text-sm font-bold truncate">{s.name}</span>
                        <span className="block text-xs truncate" style={{ color: "#6F6B88" }}>
                          {s.classes.length ? s.classes.join(", ") : "Chưa vào lớp"} · mã {s.code}
                        </span>
                      </span>
                      <span className="text-xs font-bold" style={{ color: "#4441c4" }}>＋ Thêm</span>
                    </button>
                  ))}
                </div>
              )}
              {tim.trim() && targets && ketQua.lop.length === 0 && ketQua.hv.length === 0 && (
                <p className="text-xs mt-1" style={{ color: "#6F6B88" }}>Không thấy lớp hay học viên nào khớp “{tim}”.</p>
              )}
            </div>

            {lopChon.map((c) => {
              const co = c.members.filter((m) => !vang.has(m.code)).length;
              return (
                <div key={c.id} className="rounded-2xl p-3 flex flex-col gap-2" style={{ border: "1.5px solid #4441c4" }}>
                  <div className="flex items-center gap-2">
                    <span className="flex-1 text-[15px] font-extrabold">
                      {c.name}{" "}
                      <span className="font-semibold" style={{ color: "#6F6B88" }}>
                        · {co}/{c.members.length} HV
                      </span>
                    </span>
                    <button type="button" onClick={() => setLop((l) => l.filter((x) => x !== c.id))} className="text-sm font-bold" style={{ color: "#B3261E" }}>
                      Bỏ lớp
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {c.members.map((m) => {
                      const off = vang.has(m.code);
                      return (
                        <button
                          key={m.code}
                          type="button"
                          aria-pressed={!off}
                          title={off ? "Bấm để giao lại cho em này" : "Bấm để bỏ (vắng)"}
                          onClick={() =>
                            setVang((v) => {
                              const n = new Set(v);
                              if (n.has(m.code)) n.delete(m.code);
                              else n.add(m.code);
                              return n;
                            })
                          }
                          className="px-2.5 py-1.5 rounded-full text-[13px] font-semibold"
                          style={off ? { background: "#F7F6FB", color: "#8A86A3", textDecoration: "line-through" } : { background: "#F1F0FF" }}
                        >
                          {off ? "☐" : "☑"} {m.name}
                          {off ? " (vắng)" : ""}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            {hv.length > 0 && (
              <div className="flex flex-wrap gap-1.5 items-center">
                <span className="text-[13px] font-bold" style={{ color: "#6F6B88" }}>
                  Học viên lẻ:
                </span>
                {hv.map((code) => (
                  <button key={code} type="button" onClick={() => setHv((l) => l.filter((x) => x !== code))} className="px-2.5 py-1.5 rounded-full text-[13px] font-bold text-white" style={{ background: "#4441c4" }} aria-label={`Bỏ ${code}`}>
                    {targets?.students.find((s) => s.code === code)?.name ?? code} ×
                  </button>
                ))}
              </div>
            )}

            {lop.length === 0 && hv.length === 0 && targets && (
              <div className="flex flex-col gap-2">
                <p className="text-[13px]" style={{ color: "#6F6B88" }}>Hoặc chọn nhanh một lớp:</p>
                <div className="flex flex-wrap gap-1.5">
                  {[...targets.classes]
                    .sort((a, b) => Number(recentClassIds.includes(b.id)) - Number(recentClassIds.includes(a.id)))
                    .map((c) => (
                      <button key={c.id} type="button" onClick={() => setLop([c.id])} className="px-3 py-1.5 rounded-full text-[13px] font-semibold" style={{ border: `1.5px ${recentClassIds.includes(c.id) ? "solid" : "dashed"} #B9B6CC` }}>
                        {recentClassIds.includes(c.id) ? "↺ " : ""}
                        {c.name} ({c.members.length})
                      </button>
                    ))}
                </div>
              </div>
            )}
          </div>

          {/* ── 2 · Làm gì ── */}
          <div className="md:w-1/2 px-5 sm:px-7 py-5 flex flex-col gap-3">
            <p className={nhanNho} style={{ color: "#6F6B88" }}>
              2 · Làm gì
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {MAU.map((p) => {
                const ms = p.modes.filter((m) => !tat(m));
                const on = mauDangChon === p.id;
                return (
                  <button key={p.id} type="button" onClick={() => setModes(new Set(ms))} className="px-3 py-2.5 rounded-2xl text-left" style={{ border: `2px solid ${on ? "#4441c4" : "#E6E4F0"}`, background: on ? "#F1F0FF" : "#fff" }}>
                    <b className="block text-sm">{p.ten}</b>
                    <span className="text-xs" style={{ color: "#6F6B88" }}>
                      ≈{packMinutes(soThe, ms.length)} phút · {ms.length} dạng
                    </span>
                  </button>
                );
              })}
              <div className="px-3 py-2.5 rounded-2xl" style={{ border: `2px solid ${!mauDangChon ? "#4441c4" : "#E6E4F0"}`, background: !mauDangChon ? "#F1F0FF" : "#fff" }}>
                <b className="block text-sm">Tuỳ chỉnh</b>
                <span className="text-xs" style={{ color: "#6F6B88" }}>tự chọn bên dưới</span>
              </div>
            </div>
            {NHOM.map((g) => {
              const ds = g.modes.filter((m) => !tat(m));
              if (!ds.length) return null;
              return (
                <div key={g.ten} className="flex flex-col gap-1.5">
                  <p className="text-xs font-bold" style={{ color: "#6F6B88" }}>{g.ten}</p>
                  <div className="flex flex-wrap gap-1.5">
                    {ds.map((m) => (
                      <button key={m} type="button" aria-pressed={modes.has(m)} onClick={() => bat(m)} className="px-3 py-1.5 rounded-full text-[13px] font-bold" style={pill(modes.has(m))}>
                        {nhanCua(m)}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
            {soAn > 0 && (
              <p className="text-xs" style={{ color: "#8A86A3" }}>
                Ẩn {soAn} dạng cần {!coAnh ? "ảnh" : ""}
                {!coAnh && !coViDu ? " / " : ""}
                {!coViDu ? "câu ví dụ" : ""} vì bộ này chưa có
              </p>
            )}
            <label className="flex items-center gap-3 px-4 py-2.5 rounded-2xl cursor-pointer" style={{ border: "1.5px solid #E6E4F0" }}>
              <span className="flex-1">
                <span className="block text-sm font-bold">Lật thẻ trước (Học)</span>
                <span className="block text-xs" style={{ color: "#6F6B88" }}>Bật khi ôn bộ đã lâu không học</span>
              </span>
              <input type="checkbox" checked={learn} onChange={(e) => setLearn(e.target.checked)} className="w-5 h-5" />
            </label>
          </div>
        </div>

        {loi && (
          <p className="mx-5 sm:mx-7 mb-2 text-sm px-3 py-2 rounded-lg" style={{ background: "rgba(179,38,30,.1)", color: "#b3261e" }}>
            {loi}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-3 px-5 sm:px-7 py-4" style={{ borderTop: "1px solid #ECEAF4", background: "#FAFAFD" }}>
          <p className="flex-1 text-sm" style={{ minWidth: 220 }}>
            <b>{soHv} học viên</b> · {chon.length} hoạt động · ≈ {phut} phút · HV thấy ngay trong Nhiệm vụ + nhận thông báo
          </p>
          <button
            type="button"
            disabled={!!dang || soHv === 0 || chon.length === 0}
            onClick={() => void giao(false)}
            className="h-12 px-5 rounded-full font-extrabold disabled:opacity-50"
            style={{ border: "2px solid #4441c4", color: "#4441c4", background: "#fff" }}
          >
            {dang === "nha" ? "Đang giao…" : "Chỉ giao (làm ở nhà)"}
          </button>
          <button
            type="button"
            disabled={!!dang || soHv === 0 || chon.length === 0}
            onClick={() => void giao(true)}
            className="h-12 px-6 rounded-full font-extrabold text-white disabled:opacity-50"
            style={{ background: "#4441c4" }}
          >
            {dang === "dua" ? "Đang giao…" : "Giao & mở màn đua →"}
          </button>
        </div>
      </section>
    </div>
  );
}
