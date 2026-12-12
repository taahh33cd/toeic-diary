"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getLeaderboard, type Leaderboard } from "@/lib/vocab/client";

const MEDAL = ["#E7B84A", "#C9CED6", "#D39B6A"];

/** Bảng xếp hạng XP từ vựng toàn trung tâm — tuần (làm mới thứ Hai) và tháng. */
export default function XepHangPage() {
  const [period, setPeriod] = useState<"week" | "month">("week");
  const [data, setData] = useState<Record<string, Leaderboard>>({});
  const [loi, setLoi] = useState<string | null>(null);

  useEffect(() => {
    if (data[period]) return;
    getLeaderboard(period)
      .then((d) => setData((m) => ({ ...m, [period]: d })))
      .catch((e) => setLoi(e instanceof Error ? e.message : "Không tải được bảng xếp hạng"));
  }, [period, data]);

  const b = data[period];
  const top = b?.rows.slice(0, 3) ?? [];
  const rest = b?.rows.slice(3) ?? [];
  const podium = [top[1], top[0], top[2]].filter(Boolean);
  const heights: Record<number, number> = { 1: 118, 2: 92, 3: 74 };
  const tab = (on: boolean): React.CSSProperties =>
    on ? { background: "var(--bg-elevated)", color: "var(--accent-primary)", boxShadow: "0 1px 2px rgba(0,0,0,.08)" } : { color: "var(--text-muted)" };

  return (
    <div className="max-w-xl flex flex-col gap-4 pb-36 md:pb-8" style={{ color: "var(--text-primary)" }}>
      <Link href="/journal/vocab/on-tap" className="text-sm font-semibold" style={{ color: "var(--text-muted)" }}>
        ← Ôn tập
      </Link>
      <h1 className="hand leading-none" style={{ fontSize: "clamp(1.75rem, 1.2rem + 1.8vw, 2.35rem)" }}>Bảng xếp hạng</h1>

      <div role="tablist" aria-label="Khoảng thời gian" className="flex rounded-xl p-1 gap-1" style={{ background: "var(--bg-secondary)" }}>
        {(["week", "month"] as const).map((p) => (
          <button key={p} type="button" role="tab" aria-selected={period === p} onClick={() => setPeriod(p)} className="flex-1 rounded-lg font-extrabold text-sm" style={{ minHeight: 44, ...tab(period === p) }}>
            {p === "week" ? "Tuần này" : "Tháng này"}
          </button>
        ))}
      </div>
      <p className="text-sm -mt-2" style={{ color: "var(--text-muted)" }}>
        Toàn trung tâm · {b?.reset ?? "…"} · XP từ ôn từ và mọi game
      </p>

      {loi && <p className="text-sm" style={{ color: "var(--accent-red, #B94040)" }}>{loi}</p>}
      {!b && !loi && <div className="h-64 rounded-2xl animate-pulse" style={{ background: "var(--border)" }} />}

      {b && b.rows.length === 0 && (
        <p className="rounded-2xl p-6 text-center" style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)" }}>
          Chưa ai có XP {period === "week" ? "tuần" : "tháng"} này. Ôn ngay để đứng đầu bảng!
        </p>
      )}

      {podium.length > 0 && (
        <div className="grid grid-cols-3 gap-2 items-end">
          {podium.map((r) => (
            <div key={r.rank} className="flex flex-col items-center gap-1.5">
              <span className="w-12 h-12 rounded-full flex items-center justify-center font-extrabold text-lg" style={{ border: `3px solid ${MEDAL[r.rank - 1]}`, background: "var(--bg-elevated)" }}>
                {(r.isMe ? "B" : r.name[0]) ?? "?"}
              </span>
              <span className="font-extrabold text-sm text-center">{r.isMe ? "Bạn" : r.name}</span>
              <div className="w-full flex flex-col items-center justify-center gap-0.5 rounded-t-2xl rounded-b-md" style={{ height: heights[r.rank], background: MEDAL[r.rank - 1], color: "#2B2118" }}>
                <span className="text-2xl font-extrabold">{r.rank}</span>
                <span className="text-xs font-bold">{r.xp} XP</span>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-col gap-1.5">
        {rest.map((r) => (
          <div
            key={r.rank}
            className="flex items-center gap-2.5 rounded-xl px-3"
            style={{ minHeight: 52, ...(r.isMe ? { background: "rgba(217,119,63,.14)", border: "1.5px solid #D9773F" } : { background: "var(--bg-elevated)", border: "1px solid var(--border)" }) }}
          >
            <span className="w-7 text-center font-extrabold" style={{ color: "var(--text-muted)" }}>{r.rank}</span>
            <span className="w-8 h-8 rounded-full flex items-center justify-center font-extrabold text-sm" style={{ background: "var(--bg-secondary)" }}>{r.isMe ? "B" : r.name[0]}</span>
            <span className="flex-1 font-bold">{r.isMe ? "Bạn" : r.name}</span>
            <span className="text-xs font-extrabold w-8 text-right" style={{ color: r.move === null || r.move === 0 ? "var(--text-muted)" : r.move > 0 ? "var(--accent-green)" : "#9A3B12" }}>
              {r.move === null ? "mới" : r.move > 0 ? `▲${r.move}` : r.move < 0 ? `▼${-r.move}` : "–"}
            </span>
            <span className="font-extrabold w-20 text-right">{r.xp} XP</span>
          </div>
        ))}
      </div>

      {b && (
        <div className="fixed left-0 right-0 bottom-0 z-30 px-4 pt-3 pb-[calc(env(safe-area-inset-bottom)+76px)] md:static md:p-4 md:rounded-2xl" style={{ background: "var(--bg-elevated)", borderTop: "1px solid var(--border)" }}>
          <div className="max-w-xl mx-auto flex flex-col gap-2">
            {b.me ? (
              <>
                <p className="flex items-center gap-2.5">
                  <span className="font-extrabold" style={{ color: "#8E3F14" }}>#{b.me.rank}</span>
                  <span className="flex-1 font-extrabold">Bạn · {b.me.xp} XP</span>
                </p>
                <p className="text-sm">
                  {b.above ? (
                    <>Còn <b>{b.above.gap} XP</b> để vượt {b.above.name}.</>
                  ) : (
                    "Bạn đang dẫn đầu — giữ vững nhé!"
                  )}
                </p>
              </>
            ) : (
              <p className="text-sm">Bạn chưa có XP {period === "week" ? "tuần" : "tháng"} này.</p>
            )}
            <Link href="/journal/vocab/on-tap" className="rounded-xl font-extrabold flex items-center justify-center" style={{ minHeight: 48, background: "var(--accent-primary)", color: "#fff" }}>
              Ôn ngay để leo hạng
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
