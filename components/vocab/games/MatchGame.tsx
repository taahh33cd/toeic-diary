"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { WordLookupOff } from "@/components/shared/WordLookupProvider";
import type { SessionWord } from "@/components/vocab/session/SessionRunner";
import { recordVocabReview } from "@/lib/vocab/review-client";
import { finishGame, type GameFinishResult } from "@/lib/vocab/client";
import { sfx } from "@/lib/vocab/sfx";

const PAIRS = 6;
const PENALTY_MS = 1000;

function tron<T>(a: T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

/** Đọc đồng hồ ngoài component — chỉ dùng trong handler/interval, không trong render. */
const bayGio = () => Date.now();

const giay = (ms: number) => (ms / 1000).toFixed(1).replace(".", ",") + "s";

interface Tile {
  k: number;
  pair: number;
  side: 0 | 1;
  text: string;
}

/**
 * Ghép cặp tốc độ: 6 cặp từ – nghĩa, chạm hai ô để ghép, sai bị cộng 1 giây.
 * Từ lấy trong sổ (ưu tiên đến hạn); kết quả ghi vào tiến độ từng từ — từ nào
 * bị ghép sai tính là trả lời sai.
 */
export default function MatchGame({
  words,
  bestMs,
  onExit,
}: {
  /** Đã sắp xếp: đến hạn trước. Cần ít nhất 6 từ có nghĩa. */
  words: SessionWord[];
  bestMs: number | null;
  onExit: () => void;
}) {
  const nguon = useMemo(() => words.filter((w) => w.meaningVi), [words]);
  const [phase, setPhase] = useState<"intro" | "play" | "done">("intro");
  const [chon, setChon] = useState<SessionWord[]>([]);
  const [tiles, setTiles] = useState<Tile[]>([]);
  const [sel, setSel] = useState<number | null>(null);
  const [matched, setMatched] = useState<number[]>([]);
  const [wrong, setWrong] = useState<number[] | null>(null);
  const [misses, setMisses] = useState(0);
  const [missed, setMissed] = useState<Set<number>>(new Set());
  const [t0, setT0] = useState(0);
  const [endMs, setEndMs] = useState(0);
  const [now, setNow] = useState(0);
  const [kq, setKq] = useState<GameFinishResult | null>(null);
  const [loi, setLoi] = useState(false);
  const wrongTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    if (phase !== "play") return;
    const t = setInterval(() => setNow(bayGio()), 100);
    return () => clearInterval(t);
  }, [phase]);
  useEffect(() => () => clearTimeout(wrongTimer.current), []);

  function batDau() {
    // 12 từ đầu (đến hạn trước) rồi bốc ngẫu nhiên 6 — lượt nào cũng hơi khác
    const ds = tron(nguon.slice(0, 12)).slice(0, PAIRS);
    setChon(ds);
    setTiles(
      tron(
        ds.flatMap((w, i) => [
          { pair: i, side: 0 as const, text: w.word },
          { pair: i, side: 1 as const, text: w.meaningVi! },
        ])
      ).map((t, k) => ({ ...t, k }))
    );
    setSel(null);
    setMatched([]);
    setWrong(null);
    setMisses(0);
    setMissed(new Set());
    setKq(null);
    setLoi(false);
    const t = bayGio();
    setT0(t);
    setNow(t);
    setPhase("play");
  }

  function xong(m: number, ms: number) {
    setEndMs(ms);
    setPhase("done");
    sfx.finish();
    chon.forEach((w, i) =>
      void recordVocabReview({ outcome: { kind: "quiz", word: w.word, correct: !missed.has(i), quizType: "match" } })
    );
    finishGame({ kind: "match", timeMs: Math.max(4000, Math.round(ms)), pairs: PAIRS, misses: m })
      .then(setKq)
      .catch(() => setLoi(true));
  }

  function tap(t: Tile) {
    if (phase !== "play" || matched.includes(t.pair)) return;
    sfx.tap();
    if (sel === null || sel === t.k) {
      setSel(sel === t.k ? null : t.k);
      setWrong(null);
      return;
    }
    const a = tiles[sel];
    if (a.pair === t.pair && a.side !== t.side) {
      const m = [...matched, t.pair];
      setMatched(m);
      setSel(null);
      sfx.correct();
      if (m.length === PAIRS) xong(misses, bayGio() - t0 + misses * PENALTY_MS);
      return;
    }
    sfx.wrong();
    setMisses((n) => n + 1);
    setMissed((s) => new Set(s).add(a.pair).add(t.pair));
    setWrong([sel, t.k]);
    setSel(null);
    clearTimeout(wrongTimer.current);
    wrongTimer.current = setTimeout(() => setWrong(null), 600);
  }

  const elapsed = phase === "play" ? Math.max(0, now - t0) + misses * PENALTY_MS : endMs;
  const truocDo = kq?.previousBest ?? bestMs;

  if (nguon.length < PAIRS) {
    return (
      <Khung onExit={onExit} bestMs={bestMs}>
        <p className="rounded-2xl p-5 text-sm" style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)" }}>
          Cần ít nhất {PAIRS} từ có nghĩa trong sổ để chơi. Bạn đang có {nguon.length} — tra và lưu thêm vài từ nhé.
        </p>
      </Khung>
    );
  }

  return (
    <Khung onExit={onExit} bestMs={bestMs}>
      {phase === "intro" && (
        <div className="flex flex-col gap-4">
          <div className="rounded-2xl p-5 flex flex-col gap-2" style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)" }}>
            <p className="hand text-2xl">Ghép càng nhanh càng tốt</p>
            <p className="text-sm leading-relaxed">Chạm một từ tiếng Anh rồi chạm nghĩa của nó. Ghép sai bị cộng 1 giây. Phá kỷ lục để nhận thêm XP.</p>
            <p className="text-sm" style={{ color: "var(--text-muted)" }}>6 cặp lấy từ sổ của bạn, ưu tiên từ đến hạn.</p>
          </div>
          <button type="button" onClick={batDau} className="rounded-2xl font-extrabold text-lg" style={{ minHeight: 56, background: "var(--accent-primary)", color: "#fff" }}>
            Bắt đầu
          </button>
        </div>
      )}

      {phase === "play" && (
        <div className="flex flex-col gap-3">
          <WordLookupOff />
          <div className="flex items-center gap-3">
            <span className="text-3xl font-extrabold tabular-nums" style={{ minWidth: 96 }}>{giay(elapsed)}</span>
            <div className="flex-1 h-2 rounded-full overflow-hidden" style={{ background: "var(--border)" }}>
              <div className="h-full transition-all" style={{ width: `${(matched.length / PAIRS) * 100}%`, background: "var(--accent-primary)" }} />
            </div>
            <span className="text-sm font-bold" style={{ color: "var(--text-muted)" }}>{PAIRS - matched.length} cặp</span>
          </div>
          <p className="text-sm font-bold h-5" style={{ color: "#8E3F14" }}>{wrong ? "Sai rồi · +1 giây" : ""}</p>
          <div className="grid grid-cols-3 gap-2.5">
            {tiles.map((t) => {
              const gone = matched.includes(t.pair);
              const st: React.CSSProperties = gone
                ? { opacity: 0, transform: "scale(.85)", pointerEvents: "none" }
                : wrong?.includes(t.k)
                  ? { border: "2px solid var(--accent-red, #B94040)", background: "rgba(185,64,64,.1)", color: "#8E3F14" }
                  : sel === t.k
                    ? { border: "2px solid #2F5D80", background: "rgba(47,93,128,.14)", color: "var(--text-primary)", transform: "scale(1.03)" }
                    : { border: "1px solid var(--border)", background: t.side === 0 ? "var(--bg-elevated)" : "var(--bg-secondary)", color: "var(--text-primary)" };
              return (
                <button
                  key={t.k}
                  type="button"
                  onClick={() => tap(t)}
                  disabled={gone}
                  className={`rounded-2xl p-2 flex items-center justify-center text-center leading-snug transition-all duration-200 ${wrong?.includes(t.k) ? "vs-shake" : ""}`}
                  style={{
                    minHeight: 92,
                    fontFamily: t.side === 0 ? "Lora, serif" : undefined,
                    fontWeight: t.side === 0 ? 700 : 600,
                    fontSize: t.side === 0 ? 17 : 14,
                    ...st,
                  }}
                >
                  {t.text}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {phase === "done" && (
        <div className="flex flex-col gap-3 text-center">
          <p className="text-sm font-bold mt-4" style={{ color: "var(--text-muted)" }}>Thời gian của bạn</p>
          <p className="text-6xl font-extrabold tabular-nums vs-pop">{giay(endMs)}</p>
          {kq?.record ? (
            <span className="self-center px-4 py-2 rounded-full font-extrabold" style={{ background: "#3A2A1F", color: "#F0A36B" }}>
              Kỷ lục mới!{truocDo ? ` Cũ: ${giay(truocDo)}` : ""}
            </span>
          ) : (
            truocDo && (
              <span className="self-center px-4 py-2 rounded-full font-bold" style={{ background: "var(--bg-secondary)" }}>
                Kỷ lục vẫn là {giay(truocDo)} — thử lại nhé
              </span>
            )
          )}
          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-2xl py-3" style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)" }}>
              <p className="text-2xl font-extrabold">+{kq?.xp ?? "…"} XP</p>
              <p className="text-xs" style={{ color: "var(--text-muted)" }}>Nhận được</p>
            </div>
            <div className="rounded-2xl py-3" style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)" }}>
              <p className="text-2xl font-extrabold">{misses}</p>
              <p className="text-xs" style={{ color: "var(--text-muted)" }}>Lần ghép sai</p>
            </div>
          </div>
          {loi && <p className="text-xs" style={{ color: "var(--text-muted)" }}>Chưa gửi được kết quả (mất mạng?).</p>}
          {missed.size > 0 && <p className="text-sm" style={{ color: "var(--text-muted)" }}>Từ ghép sai sẽ được ưu tiên ở phiên ôn tới.</p>}
          <button type="button" onClick={batDau} className="rounded-xl font-bold" style={{ minHeight: 52, background: "var(--accent-primary)", color: "#fff" }}>
            Chơi lại
          </button>
          <button type="button" onClick={onExit} className="rounded-xl font-semibold" style={{ minHeight: 48, border: "1px solid var(--border)" }}>
            Về trang Ôn tập
          </button>
        </div>
      )}
    </Khung>
  );
}

export function Khung({ children, onExit, bestMs, title = "Ghép cặp tốc độ", badge }: { children: React.ReactNode; onExit: () => void; bestMs?: number | null; title?: string; badge?: string }) {
  return (
    <div className="max-w-xl mx-auto flex flex-col gap-3" style={{ color: "var(--text-primary)" }}>
      <style>{`.vs-pop{animation:vs-pop .45s ease-out}.vs-shake{animation:vs-shake .3s}
@keyframes vs-pop{0%{transform:scale(.6);opacity:0}60%{transform:scale(1.12);opacity:1}100%{transform:scale(1)}}
@keyframes vs-shake{0%,100%{transform:none}25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}
@media (prefers-reduced-motion: reduce){.vs-pop,.vs-shake{animation:none}}`}</style>
      <div className="flex items-center gap-2">
        <button type="button" onClick={onExit} aria-label="Thoát" className="w-11 h-11 rounded-xl flex items-center justify-center">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
        </button>
        <span className="flex-1 font-extrabold text-lg">{title}</span>
        {badge && <span className="text-xs font-extrabold px-2.5 py-1 rounded-full" style={{ background: "rgba(74,124,89,.15)", color: "var(--accent-green)" }}>{badge}</span>}
        {bestMs ? <span className="text-sm" style={{ color: "var(--text-muted)" }}>Kỷ lục {giay(bestMs)}</span> : null}
      </div>
      {children}
    </div>
  );
}
