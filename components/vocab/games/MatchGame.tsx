"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Shuffle } from "lucide-react";
import type { SessionWord } from "@/components/vocab/session/SessionRunner";
import { recordVocabReview } from "@/lib/vocab/review-client";
import { finishGame, type GameFinishResult } from "@/lib/vocab/client";
import { sfx } from "@/lib/vocab/sfx";
import { FocusBar, GREEN, GREEN_DARK, RED, RED_DARK } from "@/components/vocab/kit/ui";
import { GAME_COLORS, GameIntro, GameResult, GameShell, Pill } from "@/components/vocab/kit/game";

const MAU = GAME_COLORS.match;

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
  onDone,
}: {
  /** Gói "Giao ôn tập": báo kết quả lượt chơi để tính điểm cuộc đua */
  onDone?: (r: { seconds: number; misses: number }) => void;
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
  /** Số lần ghép đúng liên tiếp */
  const [chuoi, setChuoi] = useState(0);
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
    setChuoi(0);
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
    onDone?.({ seconds: ms / 1000, misses: m });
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
      const c = chuoi + 1;
      setChuoi(c);
      if (c >= 3) sfx.combo(Math.min(4, c - 1));
      else sfx.correct();
      if (m.length === PAIRS) xong(misses, bayGio() - t0 + misses * PENALTY_MS);
      return;
    }
    sfx.wrong();
    setChuoi(0);
    setMisses((n) => n + 1);
    setMissed((s) => new Set(s).add(a.pair).add(t.pair));
    setWrong([sel, t.k]);
    setSel(null);
    clearTimeout(wrongTimer.current);
    wrongTimer.current = setTimeout(() => setWrong(null), 600);
  }

  const elapsed = phase === "play" ? Math.max(0, now - t0) + misses * PENALTY_MS : endMs;
  const truocDo = kq?.previousBest ?? bestMs;
  const rule = "Chạm từ rồi chạm nghĩa · sai +1 giây";

  if (nguon.length < PAIRS) {
    return (
      <GameIntro
        color={MAU}
        icon={<Shuffle size={52} />}
        title="Ghép cặp tốc độ"
        note={`Cần ít nhất ${PAIRS} từ có nghĩa trong sổ (đang có ${nguon.length}).`}
        onExit={onExit}
      />
    );
  }

  if (phase === "intro") {
    return (
      <GameIntro
        color={MAU}
        icon={<Shuffle size={52} />}
        title="Ghép cặp tốc độ"
        rule={rule}
        record={bestMs ? giay(bestMs) : undefined}
        onStart={batDau}
        onExit={onExit}
      />
    );
  }

  if (phase === "done") {
    return (
      <GameResult
        color={MAU}
        value={giay(endMs)}
        title={kq?.record ? "Nhanh quá!" : "Hoàn thành!"}
        record={!!kq?.record}
        prev={kq?.record && truocDo ? giay(truocDo) : null}
        xp={kq?.xp ?? null}
        capped={kq?.capped}
        error={loi}
        chips={
          <>
            <Pill>✗ {misses}</Pill>
            {!kq?.record && truocDo ? <Pill>🏆 {giay(truocDo)}</Pill> : null}
          </>
        }
        words={chon
          .filter((_, i) => missed.has(i))
          .map((w) => (
            <Pill key={w.wordKey} tone="red">
              {w.word}
            </Pill>
          ))}
        onReplay={batDau}
        onExit={onExit}
      />
    );
  }

  return (
    <GameShell>
      <FocusBar
        pct={(matched.length / PAIRS) * 100}
        color={MAU}
        exit={onExit}
        streak={chuoi}
        extra={
          <span
            className="flex items-center px-3 h-10 rounded-full text-sm font-extrabold tabular-nums"
            style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)", color: "var(--text-secondary)", minWidth: 64, justifyContent: "center" }}
          >
            {giay(elapsed)}
          </span>
        }
      />
      <div className="relative">
        <AnimatePresence>
          {wrong && (
            <motion.span
              key={wrong.join("-")}
              initial={{ y: 6, opacity: 0, scale: 0.8 }}
              animate={{ y: -4, opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="absolute -top-2 left-1/2 -translate-x-1/2 z-10 px-3 py-1 rounded-full text-sm font-extrabold"
              style={{ background: `linear-gradient(135deg, ${RED}, ${RED_DARK})`, color: "#fff" }}
            >
              +1s
            </motion.span>
          )}
        </AnimatePresence>
        <div className="grid grid-cols-3 gap-3 pt-3">
          {tiles.map((t) => (
            <MatchTile
              key={t.k}
              t={t}
              gone={matched.includes(t.pair)}
              sai={!!wrong?.includes(t.k)}
              chon={sel === t.k}
              onTap={() => tap(t)}
            />
          ))}
        </div>
      </div>
    </GameShell>
  );
}

function MatchTile({ t, gone, sai, chon, onTap }: { t: Tile; gone: boolean; sai: boolean; chon: boolean; onTap: () => void }) {
  const tu = t.side === 0;
  return (
    <motion.div
      initial={false}
      animate={
        gone
          ? { scale: [1, 1.12, 0.4], opacity: [1, 1, 0], transition: { duration: 0.45, times: [0, 0.35, 1] } }
          : sai
            ? { x: [0, -8, 7, -5, 3, 0], scale: 1, opacity: 1, transition: { duration: 0.4 } }
            : { scale: chon ? 1.04 : 1, opacity: 1, x: 0 }
      }
      style={{ pointerEvents: gone ? "none" : undefined }}
    >
      <button
        type="button"
        onClick={onTap}
        disabled={gone}
        className="hw-3d w-full p-2 flex items-center justify-center text-center leading-snug"
        style={
          {
            minHeight: 92,
            borderRadius: 20,
            fontWeight: tu ? 800 : 600,
            fontSize: tu ? 16 : 13.5,
            color: sai ? RED_DARK : "var(--text-primary)",
            background: gone
              ? `color-mix(in srgb, ${GREEN} 18%, var(--bg-elevated))`
              : sai
                ? "color-mix(in srgb, #E5484D 12%, var(--bg-elevated))"
                : chon
                  ? `color-mix(in srgb, ${MAU.c} 14%, var(--bg-elevated))`
                  : tu
                    ? "var(--bg-elevated)"
                    : "var(--bg-secondary)",
            border: `2px solid ${gone ? GREEN : sai ? RED : chon ? MAU.c : "var(--border)"}`,
            "--edge": gone ? GREEN_DARK : sai ? RED_DARK : chon ? MAU.d : "var(--border)",
          } as React.CSSProperties
        }
      >
        {t.text}
      </button>
    </motion.div>
  );
}
