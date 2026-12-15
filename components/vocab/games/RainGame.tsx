"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useAnimationControls } from "framer-motion";
import { CloudRain, Heart, Zap } from "lucide-react";
import type { SessionWord } from "@/components/vocab/session/SessionRunner";
import { recordVocabReview } from "@/lib/vocab/review-client";
import { finishGame, type GameFinishResult } from "@/lib/vocab/client";
import { sfx } from "@/lib/vocab/sfx";
import { FocusBar, RED, RED_DARK } from "@/components/vocab/kit/ui";
import { GAME_COLORS, GameIntro, GameResult, GameShell, Pill } from "@/components/vocab/kit/game";

const MAU = GAME_COLORS.rain;

/** Đọc đồng hồ ngoài component — chỉ dùng trong handler/interval, không trong render. */
const bayGio = () => Date.now();
const chuan = (s: string) => s.trim().toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, " ");

const LIVES = 3;
const MAX_DROPS = 4;

interface Drop {
  id: number;
  w: SessionWord;
  x: number; // % theo chiều ngang
  y: number; // 0 → 1 (chạm đáy)
  ms: number; // thời gian rơi hết chiều cao
}

/** Tốc độ theo cấp: rơi nhanh dần, xuất hiện dày dần. */
const fallMs = (lv: number) => Math.max(3800, 9500 - (lv - 1) * 750);
const spawnMs = (lv: number) => Math.max(1200, 2800 - (lv - 1) * 220);

/**
 * Mưa từ: nghĩa tiếng Việt rơi xuống, gõ từ tiếng Anh trước khi chạm đáy.
 * 3 mạng; cứ 5 từ cấp tăng một, rơi nhanh hơn. Từ để rơi xuống đáy ghi là
 * trả lời sai vào lịch ôn — nên phiên ôn sau sẽ gặp lại.
 */
export default function RainGame({
  words,
  best,
  onExit,
  onDone,
}: {
  words: SessionWord[];
  best: number | null;
  onExit: () => void;
  /** Gói "Giao ôn tập": báo kết quả lượt chơi để tính điểm cuộc đua */
  onDone?: (r: { cleared: number }) => void;
}) {
  const nguon = useMemo(() => words.filter((w) => w.meaningVi && /^[a-z][a-z' -]*$/i.test(w.word)).slice(0, 40), [words]);
  const [phase, setPhase] = useState<"intro" | "play" | "done">("intro");
  const [drops, setDrops] = useState<Drop[]>([]);
  const [val, setVal] = useState("");
  const [cleared, setCleared] = useState(0);
  const [lives, setLives] = useState(LIVES);
  const [boom, setBoom] = useState<{ id: number; x: number; y: number } | null>(null);
  const [sai, setSai] = useState(false);
  const [kq, setKq] = useState<GameFinishResult | null>(null);
  const [loi, setLoi] = useState(false);
  const [missed, setMissed] = useState<SessionWord[]>([]);
  /** Số từ phá liên tiếp không mất mạng */
  const [chuoi, setChuoi] = useState(0);
  const [lenCap, setLenCap] = useState<number | null>(null);
  const field = useAnimationControls();
  const g = useRef({ drops: [] as Drop[], last: 0, lastSpawn: 0, id: 0, cleared: 0, lives: LIVES, ended: false });
  const inputRef = useRef<HTMLInputElement>(null);
  const onDoneRef = useRef(onDone);
  useEffect(() => {
    onDoneRef.current = onDone;
  });
  const level = 1 + Math.floor(cleared / 5);

  const ketThuc = useCallback(() => {
    const s = g.current;
    if (s.ended) return;
    s.ended = true;
    setPhase("done");
    sfx.finish();
    onDoneRef.current?.({ cleared: s.cleared });
    finishGame({ kind: "rain", cleared: s.cleared, level: 1 + Math.floor(s.cleared / 5) })
      .then(setKq)
      .catch(() => setLoi(true));
  }, []);

  useEffect(() => {
    if (phase !== "play") return;
    const t = setInterval(() => {
      const s = g.current;
      const n = bayGio();
      const dt = n - s.last;
      s.last = n;
      const lv = 1 + Math.floor(s.cleared / 5);
      // Rơi
      const roi: Drop[] = [];
      s.drops = s.drops.filter((d) => {
        d.y += dt / d.ms;
        if (d.y >= 1) {
          roi.push(d);
          return false;
        }
        return true;
      });
      if (roi.length) {
        s.lives -= roi.length;
        sfx.wrong();
        roi.forEach((d) => void recordVocabReview({ outcome: { kind: "quiz", word: d.w.word, correct: false, quizType: "rain" } }));
        setMissed((m) => [...m, ...roi.map((d) => d.w).filter((w) => !m.some((x) => x.wordKey === w.wordKey))]);
        setLives(Math.max(0, s.lives));
        setChuoi(0);
        void field.start({ x: [0, -10, 9, -6, 3, 0], transition: { duration: 0.4 } });
        if (s.lives <= 0) {
          setDrops([]);
          ketThuc();
          return;
        }
      }
      // Sinh từ mới
      if (s.drops.length < MAX_DROPS && n - s.lastSpawn >= spawnMs(lv)) {
        const dangRoi = new Set(s.drops.map((d) => d.w.wordKey));
        const ung = nguon.filter((w) => !dangRoi.has(w.wordKey));
        if (ung.length) {
          const w = ung[Math.floor(Math.random() * ung.length)];
          s.drops.push({ id: ++s.id, w, x: 4 + Math.random() * 58, y: 0, ms: fallMs(lv) });
          s.lastSpawn = n;
        }
      }
      setDrops(s.drops.map((d) => ({ ...d })));
    }, 50);
    return () => clearInterval(t);
  }, [phase, nguon, ketThuc, field]);

  function batDau() {
    const n = bayGio();
    g.current = { drops: [], last: n, lastSpawn: n - 10_000, id: 0, cleared: 0, lives: LIVES, ended: false };
    setDrops([]);
    setVal("");
    setCleared(0);
    setLives(LIVES);
    setMissed([]);
    setChuoi(0);
    setLenCap(null);
    setKq(null);
    setLoi(false);
    setPhase("play");
    setTimeout(() => inputRef.current?.focus(), 50);
  }

  /** Gõ khớp từ nào đang rơi thì phá luôn, không cần Enter. */
  function go(v: string) {
    setVal(v);
    setSai(false);
    const s = g.current;
    const trung = s.drops.find((d) => chuan(d.w.word) === chuan(v));
    if (!trung) return;
    s.drops = s.drops.filter((d) => d.id !== trung.id);
    s.cleared++;
    setCleared(s.cleared);
    setDrops(s.drops.map((d) => ({ ...d })));
    setBoom({ id: trung.id, x: trung.x, y: trung.y });
    setVal("");
    setChuoi((c) => c + 1);
    if (s.cleared % 5 === 0) {
      sfx.combo(4);
      setLenCap(1 + s.cleared / 5);
      setTimeout(() => setLenCap(null), 1300);
    } else sfx.correct();
    void recordVocabReview({ outcome: { kind: "quiz", word: trung.w.word, correct: true, quizType: "rain" } });
  }

  if (nguon.length < 5) {
    return <GameIntro color={MAU} icon={<CloudRain size={54} />} title="Mưa từ" note="Cần ít nhất 5 từ có nghĩa trong sổ." onExit={onExit} />;
  }

  if (phase === "intro") {
    return (
      <GameIntro
        color={MAU}
        icon={<CloudRain size={54} />}
        title="Mưa từ"
        rule="Gõ từ tiếng Anh trước khi nghĩa chạm đáy · 3 mạng"
        record={best ? `${best} từ` : undefined}
        onStart={batDau}
        onExit={onExit}
      />
    );
  }

  if (phase === "done") {
    return (
      <GameResult
        color={MAU}
        value={cleared}
        unit="từ"
        title="Tạnh mưa!"
        record={!!kq?.record}
        prev={kq?.record && kq.previousBest ? `${kq.previousBest}` : null}
        xp={kq?.xp ?? null}
        capped={kq?.capped}
        error={loi}
        chips={
          <Pill>
            <Zap size={14} /> Cấp {level}
          </Pill>
        }
        words={missed.map((w) => (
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
      <style>{`@keyframes rain-dot{0%{transform:translate(0,0) scale(1);opacity:1}100%{transform:translate(var(--dx),var(--dy)) scale(.3);opacity:0}}
@media (prefers-reduced-motion: reduce){.rain-dot{display:none}}`}</style>
      <FocusBar
        pct={((cleared % 5) / 5) * 100}
        color={MAU}
        count={`${cleared}`}
        exit={onExit}
        streak={chuoi}
        extra={
          <span aria-label={`Còn ${lives} mạng`} className="flex gap-0.5">
            {Array.from({ length: LIVES }, (_, k) => (
              <motion.span key={k} animate={{ scale: k < lives ? 1 : [1.4, 0.8] }} transition={{ duration: 0.3 }}>
                <Heart size={20} fill={k < lives ? RED : "none"} color={k < lives ? RED : "var(--border)"} strokeWidth={2.2} />
              </motion.span>
            ))}
          </span>
        }
      />
      <motion.div
        animate={field}
        className="relative overflow-hidden"
        style={{
          height: "min(56vh, 460px)",
          borderRadius: 28,
          background: `linear-gradient(180deg, color-mix(in srgb, ${MAU.c} 9%, var(--bg-elevated)), var(--bg-secondary))`,
          border: "1px solid var(--border)",
        }}
      >
        <span
          className="absolute top-3 left-3 z-10 inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-extrabold"
          style={{ background: "var(--bg-elevated)", color: MAU.d, border: "1px solid var(--border)" }}
        >
          <Zap size={12} /> {level}
        </span>
        {drops.map((d) => {
          const nguy = d.y > 0.75;
          return (
            <motion.div
              key={d.id}
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="absolute rounded-full px-4 py-2 text-sm font-bold text-center"
              style={{
                left: `${d.x}%`,
                top: `calc(${d.y * 100}% - ${d.y * 48}px)`,
                maxWidth: "52%",
                background: nguy ? `linear-gradient(135deg, ${RED}, ${RED_DARK})` : `linear-gradient(135deg, ${MAU.c}, ${MAU.d})`,
                color: "#fff",
                boxShadow: `0 3px 0 ${nguy ? RED_DARK : MAU.d}`,
              }}
            >
              {d.w.meaningVi}
              <span className="block text-[11px] font-semibold opacity-80 tracking-wider">
                {d.w.word[0]}
                {"_".repeat(Math.max(0, d.w.word.length - 1)).replace(/_/g, " _").trim()}
              </span>
            </motion.div>
          );
        })}
        {boom && <Burst key={boom.id} x={boom.x} y={boom.y} />}
        <AnimatePresence>
          {lenCap && (
            <motion.div
              key={lenCap}
              initial={{ scale: 0.4, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 1.3, opacity: 0 }}
              transition={{ type: "spring", stiffness: 420, damping: 16 }}
              className="absolute inset-0 flex items-center justify-center pointer-events-none z-20"
            >
              <span
                className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-2xl font-extrabold"
                style={{ background: "linear-gradient(135deg, #FACC15, #F97316)", color: "#fff", boxShadow: "0 5px 0 #C2410C" }}
              >
                <Zap size={22} fill="#fff" /> Cấp {lenCap}
              </span>
            </motion.div>
          )}
        </AnimatePresence>
        <div className="absolute left-0 right-0 bottom-0 h-1.5" style={{ background: `linear-gradient(90deg, ${RED}, ${MAU.c})`, opacity: 0.6 }} />
      </motion.div>
      <label htmlFor="rain-input" className="sr-only">
        Gõ từ tiếng Anh
      </label>
      <motion.input
        id="rain-input"
        ref={inputRef}
        value={val}
        animate={sai ? { x: [0, -10, 9, -6, 3, 0] } : { x: 0 }}
        transition={{ duration: 0.35 }}
        onChange={(e) => go(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && val.trim()) {
            setSai(true);
            sfx.wrong();
            setVal("");
          }
        }}
        autoComplete="off"
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
        placeholder="Gõ từ tiếng Anh…"
        className="mt-4 w-full px-5 text-lg font-semibold outline-none rounded-full"
        style={{
          minHeight: 58,
          background: "var(--bg-elevated)",
          color: "var(--text-primary)",
          border: `2px solid ${sai ? RED : val ? MAU.c : "var(--border)"}`,
          boxShadow: `0 4px 0 ${sai ? RED_DARK : val ? MAU.d : "var(--border)"}`,
        }}
      />
    </GameShell>
  );
}

/** Hạt nổ khi phá được một từ. */
function Burst({ x, y }: { x: number; y: number }) {
  const [hat] = useState(() =>
    Array.from({ length: 10 }, (_, i) => {
      const a = (i / 10) * Math.PI * 2;
      const r = 34 + Math.random() * 26;
      return { i, dx: Math.cos(a) * r, dy: Math.sin(a) * r, c: i % 2 ? MAU.c : "#FACC15" };
    }),
  );
  return (
    <div className="absolute pointer-events-none" style={{ left: `calc(${x}% + 40px)`, top: `calc(${y * 100}% - ${y * 48}px + 18px)` }}>
      <motion.span
        className="absolute -left-4 -top-4 w-8 h-8 rounded-full"
        style={{ border: `3px solid ${MAU.c}` }}
        initial={{ scale: 0.5, opacity: 1 }}
        animate={{ scale: 2.2, opacity: 0 }}
        transition={{ duration: 0.45 }}
      />
      <motion.span
        className="absolute -left-3 -top-8 text-sm font-extrabold"
        style={{ color: MAU.d }}
        initial={{ y: 0, opacity: 1 }}
        animate={{ y: -26, opacity: 0 }}
        transition={{ duration: 0.7 }}
      >
        +1
      </motion.span>
      {hat.map((h) => (
        <span
          key={h.i}
          className="rain-dot absolute w-2 h-2 rounded-full"
          style={{ background: h.c, animation: "rain-dot .55s ease-out forwards", "--dx": `${h.dx}px`, "--dy": `${h.dy}px` } as React.CSSProperties}
        />
      ))}
    </div>
  );
}
