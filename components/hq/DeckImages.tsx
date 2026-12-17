"use client";

/**
 * Ảnh minh hoạ trong xưởng soạn bộ: thanh "Gợi ý ảnh", ô ảnh mỗi dòng của
 * bảng soát, và khung đổi ảnh cho một từ.
 */

import { useCallback, useEffect, useState } from "react";

const GREEN = "#0f7a4f";
const GREEN_DARK = "#0b5a3a";
const MUTED = "#5b6b63";

export interface Img {
  url: string;
  thumb: string;
  src: "Pixabay" | "Openverse";
}

const nguonCua = (url: string) =>
  /pixabay\.com/.test(url) ? "Pixabay" : /res\.cloudinary\.com/.test(url) ? "Đã lưu" : /^https:\/\//.test(url) ? "Openverse" : "";

/** Ô ảnh nhỏ ở mỗi dòng bảng soát: ảnh / đang tìm / chưa có (+). */
export function RowImage({ url, loading, word, onOpen }: { url?: string; loading: boolean; word: string; onOpen: () => void }) {
  const [hong, setHong] = useState(false);
  if (loading) return <div className="hq-shim" style={{ width: 64, height: 48, borderRadius: 10 }} aria-label="Đang tìm ảnh" />;
  if (!url || hong) {
    return (
      <button
        onClick={onOpen}
        aria-label={`Thêm ảnh cho ${word}`}
        className="flex items-center justify-center text-xl"
        style={{ width: 64, height: 48, borderRadius: 10, border: "1.5px dashed #b9c6c0", background: "#fafcfb", color: MUTED }}
      >
        +
      </button>
    );
  }
  return (
    <button onClick={onOpen} aria-label={`Đổi ảnh cho ${word}`} className="relative block overflow-hidden" style={{ width: 64, height: 48, borderRadius: 10, border: "1px solid #dfe5e2" }}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={url} alt="" loading="lazy" onError={() => setHong(true)} className="w-full h-full" style={{ objectFit: "cover" }} />
      <span className="absolute left-0 bottom-0 text-[9px] font-bold px-1 rounded-tr" style={{ background: "rgba(0,0,0,.45)", color: "#fff" }}>
        {nguonCua(url)}
      </span>
    </button>
  );
}

/** Thanh trên bảng soát: đếm từ có ảnh, nút gợi ý ảnh cho cả bộ. */
export function ImageBar({ total, withImg, busy, onRun }: { total: number; withImg: number; busy: number; onRun: (ghiDe: boolean) => void }) {
  const [ghiDe, setGhiDe] = useState(false);
  const thieu = total - withImg;
  const pct = total ? Math.round((withImg / total) * 100) : 0;
  return (
    <section aria-label="Ảnh minh hoạ" className="hq-card flex items-center gap-4 flex-wrap">
      <style>{`.hq-shim{background:linear-gradient(90deg,#e7ecea 0,#f4f7f6 50%,#e7ecea 100%);background-size:240px 100%;animation:hq-shim 1.2s linear infinite}
@keyframes hq-shim{0%{background-position:-120px 0}100%{background-position:120px 0}}
@media (prefers-reduced-motion: reduce){.hq-shim{animation:none}}`}</style>
      <div className="flex items-center justify-center shrink-0" style={{ width: 44, height: 44, borderRadius: 12, background: "#e3f3ea", color: GREEN }}>
        <span className="material-symbols-outlined">image</span>
      </div>
      <div className="flex-1 min-w-[220px]">
        <strong className="text-[15px]">
          Ảnh minh hoạ · {withImg}/{total} từ
        </strong>
        <div className="mt-1.5 h-2 rounded-full overflow-hidden max-w-[420px]" style={{ background: "#e7ecea" }}>
          <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: GREEN }} />
        </div>
        <p className="text-xs mt-1.5" style={{ color: MUTED }}>
          {busy > 0
            ? `Đang tìm ảnh cho ${busy} từ… AI đổi từ khó thành từ khoá dễ minh hoạ`
            : "Đủ 4 từ có ảnh là mở được các dạng câu hỏi bằng ảnh. Bấm vào ảnh trong bảng để đổi."}
        </p>
      </div>
      <label className="flex items-center gap-2 text-[13px]" style={{ color: "#3d4642" }}>
        <input type="checkbox" checked={ghiDe} onChange={(e) => setGhiDe(e.target.checked)} style={{ width: 16, height: 16, accentColor: GREEN }} />
        Ghi đè ảnh đã có
      </label>
      <button
        onClick={() => onRun(ghiDe)}
        disabled={busy > 0 || total === 0 || (!ghiDe && thieu === 0)}
        className="flex items-center gap-2 font-bold text-sm text-white rounded-full px-[18px] disabled:opacity-50"
        style={{ height: 44, background: GREEN, boxShadow: `0 3px 0 ${GREEN_DARK}` }}
      >
        <span className="material-symbols-outlined text-[18px]">auto_awesome</span>
        {busy > 0 ? `Đang tìm ${busy} từ…` : ghiDe ? `Gợi ý lại ảnh cho ${total} từ` : thieu > 0 ? `Gợi ý ảnh cho ${thieu} từ còn thiếu` : "Đủ ảnh rồi"}
      </button>
    </section>
  );
}

/** Khung đổi ảnh cho một từ: tìm theo từ khoá (AI gợi ý), chọn, dán link, bỏ ảnh. */
export function ImagePickerDialog({
  word,
  meaning,
  current,
  kws: kws0,
  onPick,
  onClose,
}: {
  word: string;
  meaning: string;
  current: string | null;
  kws: string[] | null;
  onPick: (url: string | null) => void;
  onClose: () => void;
}) {
  const [kws, setKws] = useState<string[] | null>(kws0);
  const [q, setQ] = useState(kws0?.[0] ?? word);
  const [ds, setDs] = useState<Img[] | null>(null);
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [link, setLink] = useState("");

  const tim = useCallback(async (tu: string, p = 1) => {
    if (!tu.trim()) return;
    setBusy(true);
    setErr("");
    try {
      const r = await fetch(`/api/hq/vocab/images?q=${encodeURIComponent(tu.trim())}&page=${p}`);
      const j = (await r.json().catch(() => ({}))) as { anh?: Img[]; error?: string };
      if (!r.ok) throw new Error(j.error ?? "Không tìm được ảnh");
      setDs((cu) => (p === 1 ? (j.anh ?? []) : [...(cu ?? []), ...(j.anh ?? [])]));
      setPage(p);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Không tìm được ảnh");
      if (p === 1) setDs([]);
    } finally {
      setBusy(false);
    }
  }, []);

  // Mở lần đầu: chưa có từ khoá AI thì xin, rồi tìm theo từ khoá đầu
  useEffect(() => {
    let huy = false;
    (async () => {
      let ks = kws0;
      if (!ks) {
        try {
          const r = await fetch("/api/hq/vocab/images", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ items: [{ word, meaning }] }),
          });
          const j = (await r.json().catch(() => ({}))) as { items?: { kws: string[] }[] };
          ks = j.items?.[0]?.kws ?? [word];
        } catch {
          ks = [word];
        }
        if (huy) return;
        setKws(ks);
        setQ(ks[0] ?? word);
      }
      if (!huy) void tim(ks?.[0] ?? word);
    })();
    return () => {
      huy = true;
    };
  }, [kws0, word, meaning, tim]);

  useEffect(() => {
    const f = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [onClose]);

  const [luu, setLuu] = useState(false);
  const chon = async (url: string | null) => {
    // Link Pixabay hết hạn sau ~24 giờ: tải ảnh lên kho của web trước khi gắn
    if (url && /pixabay\.com/.test(url)) {
      setLuu(true);
      try {
        const r = await fetch("/api/hq/vocab/images", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ rehost: url }),
        });
        const j = (await r.json().catch(() => ({}))) as { url?: string };
        if (j.url) url = j.url;
      } catch {
        /* giữ link gốc */
      }
      setLuu(false);
    }
    onPick(url);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-4 overflow-y-auto" style={{ background: "rgba(20,30,26,.55)" }} onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Đổi ảnh cho ${word}`}
        className="w-full max-w-[560px] bg-white flex flex-col gap-3.5"
        style={{ borderRadius: 20, padding: 20, boxShadow: "0 20px 50px rgba(0,0,0,.25)" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5">
          <div className="flex-1 min-w-0">
            <strong className="text-lg">{word}</strong>
            {meaning && <span className="text-[13px]" style={{ color: MUTED }}> · {meaning}</span>}
          </div>
          <button onClick={onClose} aria-label="Đóng" className="flex items-center justify-center rounded-full" style={{ width: 36, height: 36, border: "1px solid #dfe5e2" }}>
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>

        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            void tim(q);
          }}
        >
          <label className="flex-1 flex items-center gap-2 px-3 rounded-xl" style={{ height: 44, border: `1.5px solid ${GREEN}` }}>
            <span className="material-symbols-outlined text-[18px]" style={{ color: MUTED }}>search</span>
            <input value={q} onChange={(e) => setQ(e.target.value)} aria-label="Từ khoá tìm ảnh" className="flex-1 outline-none text-sm bg-transparent" />
          </label>
          <button type="submit" className="px-4 rounded-xl font-bold text-white" style={{ height: 44, background: GREEN }}>
            Tìm
          </button>
        </form>

        {kws && kws.length > 0 && (
          <div className="flex gap-1.5 flex-wrap items-center">
            <span className="text-xs" style={{ color: MUTED }}>AI gợi ý:</span>
            {kws.map((k) => (
              <button
                key={k}
                onClick={() => {
                  setQ(k);
                  void tim(k);
                }}
                className="text-xs px-2.5 py-1 rounded-full"
                style={{ border: `1px solid ${q === k ? GREEN : "#dfe5e2"}`, background: q === k ? "#e3f3ea" : "#fff" }}
              >
                {k}
              </button>
            ))}
          </div>
        )}

        {err && <p className="text-sm" style={{ color: "#9b2c22" }}>{err}</p>}
        {luu && <p className="text-sm" style={{ color: MUTED }}>Đang lưu ảnh…</p>}

        <div className="grid grid-cols-3 gap-2.5" style={{ minHeight: 120 }}>
          {ds === null &&
            Array.from({ length: 6 }, (_, i) => <div key={i} className="hq-shim" style={{ aspectRatio: "4 / 3", borderRadius: 12 }} />)}
          {ds?.map((m, i) => {
            const sel = current === m.url;
            return (
              <button
                key={`${m.url}-${i}`}
                onClick={() => void chon(m.url)}
                disabled={luu}
                aria-label={`Chọn ảnh ${i + 1}`}
                className="relative overflow-hidden"
                style={{ aspectRatio: "4 / 3", borderRadius: 12, border: `3px solid ${sel ? GREEN : "transparent"}`, background: "#eef2f0" }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={m.thumb}
                  alt=""
                  loading="lazy"
                  className="w-full h-full"
                  style={{ objectFit: "cover" }}
                  onError={(e) => {
                    const b = e.currentTarget.closest("button");
                    if (b) b.style.display = "none";
                  }}
                />
                <span className="absolute left-1.5 bottom-1.5 text-[10px] font-bold px-1.5 rounded" style={{ background: "rgba(0,0,0,.45)", color: "#fff" }}>
                  {m.src}
                </span>
              </button>
            );
          })}
          {ds?.length === 0 && !busy && (
            <p className="col-span-3 text-sm text-center py-6" style={{ color: MUTED }}>
              Không thấy ảnh hợp. Thử từ khoá khác hoặc dán link ảnh.
            </p>
          )}
        </div>
        {ds && ds.length >= 12 && page < 5 && (
          <button onClick={() => void tim(q, page + 1)} disabled={busy} className="self-center text-[13px] font-semibold disabled:opacity-50" style={{ color: GREEN }}>
            {busy ? "Đang tải…" : "Xem thêm ảnh"}
          </button>
        )}

        <div className="flex gap-2 items-center pt-3.5" style={{ borderTop: "1px solid #edf1ef" }}>
          <form
            className="flex-1 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (/^https:\/\/\S+$/.test(link.trim())) void chon(link.trim());
              else setErr("Link ảnh phải bắt đầu bằng https://");
            }}
          >
            <input
              value={link}
              onChange={(e) => setLink(e.target.value)}
              placeholder="Hoặc dán link ảnh…"
              aria-label="Dán link ảnh"
              className="flex-1 min-w-0 px-3 rounded-[10px] text-[13px] outline-none"
              style={{ height: 40, border: "1px solid #dfe5e2" }}
            />
            {link.trim() && (
              <button type="submit" className="px-3 rounded-[10px] text-[13px] font-semibold text-white" style={{ height: 40, background: GREEN }}>
                Dùng
              </button>
            )}
          </form>
          {current && (
            <button onClick={() => void chon(null)} className="px-3.5 rounded-[10px] text-[13px] font-semibold" style={{ height: 40, border: "1px solid #f0c9c4", color: "#9b2c22" }}>
              Bỏ ảnh
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
