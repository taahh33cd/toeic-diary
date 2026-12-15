"use client";

/**
 * Bộ từ vựng của giáo viên: thư viện + bộ của mình. Mỗi bộ có nút "Giao ôn
 * tập" (lib/vocab/review-run.ts); bên dưới là các lần giao ôn gần đây để mở
 * lại màn đua / kết quả.
 */

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { loadPackDecks } from "@/components/admin/homework/VocabPackPicker";
import GiaoOnDialog from "@/components/admin/vocab/GiaoOnDialog";
import type { PackDeckRow } from "@/lib/vocab/hw-pack";

type RunRow = { id: string; code: string; title: string; status: string; createdAt: string; codes: string[] };

const TRANG_THAI: Record<string, { chu: string; mau: string }> = {
  lobby: { chu: "Phòng chờ", mau: "#c77700" },
  racing: { chu: "Đang đua", mau: "#2e7d32" },
  ended: { chu: "Đã xong", mau: "#666" },
};

export default function AdminVocabPage() {
  const [decks, setDecks] = useState<{ library: PackDeckRow[]; mine: PackDeckRow[] } | null>(null);
  const [runs, setRuns] = useState<RunRow[]>([]);
  const [loi, setLoi] = useState<string | null>(null);
  const [tim, setTim] = useState("");
  const [giao, setGiao] = useState<PackDeckRow | null>(null);

  useEffect(() => {
    loadPackDecks()
      .then(setDecks)
      .catch((e: Error) => setLoi(e.message));
    fetch("/api/vocab/review-runs", { cache: "no-store" })
      .then((r) => r.json())
      .then((d: { runs?: RunRow[] }) => setRuns(d.runs ?? []))
      .catch(() => undefined);
  }, []);

  const ds = useMemo(() => {
    const q = tim.trim().toLowerCase();
    const all = [...(decks?.mine ?? []).map((d) => ({ ...d, nguon: "Bộ của thầy" })), ...(decks?.library ?? []).map((d) => ({ ...d, nguon: "Thư viện" }))];
    return q ? all.filter((d) => d.title.toLowerCase().includes(q)) : all;
  }, [decks, tim]);

  return (
    <div className="p-4 md:p-6 max-w-4xl mx-auto">
      <h1 className="text-xl font-bold mb-1">Bộ từ vựng</h1>
      <p className="text-sm opacity-70 mb-4">
        Bấm <b>Giao ôn tập</b> để giao cho lớp / học viên (không hạn nộp) và mở màn đua chiếu lên lớp.
      </p>

      {runs.length > 0 && (
        <section className="mb-6">
          <h2 className="text-sm font-extrabold uppercase tracking-wider opacity-60 mb-2">Lần giao ôn gần đây</h2>
          <div className="flex flex-col gap-1.5">
            {runs.slice(0, 8).map((r) => {
              const t = TRANG_THAI[r.status] ?? TRANG_THAI.ended;
              return (
                <Link key={r.id} href={`/admin/vocab/dua/${r.id}`} className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-black/5" style={{ border: "1px solid rgba(0,0,0,.08)" }}>
                  <span className="flex-1 min-w-0 truncate text-sm font-semibold">{r.title}</span>
                  <span className="text-xs opacity-60">{new Date(r.createdAt).toLocaleString("vi-VN", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</span>
                  <span className="text-xs opacity-60">{r.codes.length} HV</span>
                  <span className="text-xs font-bold px-2 py-0.5 rounded-full" style={{ color: t.mau, background: "rgba(0,0,0,.05)" }}>
                    {t.chu}
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      )}

      <label htmlFor="tim-bo" className="sr-only">
        Tìm bộ từ
      </label>
      <input
        id="tim-bo"
        value={tim}
        onChange={(e) => setTim(e.target.value)}
        placeholder="Tìm bộ từ…"
        className="w-full px-3 py-2 rounded-xl text-sm mb-3 outline-none"
        style={{ border: "1.5px solid rgba(0,0,0,.12)" }}
      />
      {loi && <p className="text-sm" style={{ color: "#b3261e" }}>{loi}</p>}
      {!decks && !loi && <p className="text-sm opacity-60">Đang tải…</p>}
      <div className="flex flex-col gap-1.5">
        {ds.map((d) => (
          <div key={`${d.nguon}-${d.id}`} className="flex items-center gap-3 px-3 py-2.5 rounded-xl" style={{ border: "1px solid rgba(0,0,0,.08)" }}>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold truncate">{d.title}</p>
              <p className="text-xs opacity-60">
                {d.nguon} · {d.cardCount} thẻ{d.part ? ` · Part ${d.part}` : ""}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setGiao(d)}
              disabled={d.cardCount < 2}
              className="px-3.5 py-2 rounded-full text-sm font-bold text-white disabled:opacity-40"
              style={{ background: "#4441c4" }}
            >
              Giao ôn tập
            </button>
          </div>
        ))}
      </div>

      {giao && <GiaoOnDialog deck={giao} onClose={() => setGiao(null)} />}
    </div>
  );
}
