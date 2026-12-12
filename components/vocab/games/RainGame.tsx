"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { WordLookupOff } from "@/components/shared/WordLookupProvider";
import type { SessionWord } from "@/components/vocab/session/SessionRunner";
import { recordVocabReview } from "@/lib/vocab/review-client";
import { finishGame, type GameFinishResult } from "@/lib/vocab/client";
import { sfx } from "@/lib/vocab/sfx";
import { Khung } from "./MatchGame";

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
export default function RainGame({ words, best, onExit }: { words: SessionWord[]; best: number | null; onExit: () => void }) {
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
  const g = useRef({ drops: [] as Drop[], last: 0, lastSpawn: 0, id: 0, cleared: 0, lives: LIVES, ended: false });
  const inputRef = useRef<HTMLInputElement>(null);
  const level = 1 + Math.floor(cleared / 5);

  const ketThuc = useCallback(() => {
    const s = g.current;
    if (s.ended) return;
    s.ended = true;
    setPhase("done");
    sfx.finish();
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
  }, [phase, nguon, ketThuc]);

  function batDau() {
    const n = bayGio();
    g.current = { drops: [], last: n, lastSpawn: n - 10_000, id: 0, cleared: 0, lives: LIVES, ended: false };
    setDrops([]);
    setVal("");
    setCleared(0);
    setLives(LIVES);
    setMissed([]);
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
    if (s.cleared % 5 === 0) sfx.combo(4);
    else sfx.correct();
    void recordVocabReview({ outcome: { kind: "quiz", word: trung.w.word, correct: true, quizType: "rain" } });
  }

  if (nguon.length < 5) {
    return (
      <Khung onExit={onExit} title="Mưa từ">
        <p className="rounded-2xl p-5 text-sm" style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)" }}>
          Cần ít nhất 5 từ có nghĩa trong sổ để chơi. Tra và lưu thêm vài từ nhé.
        </p>
      </Khung>
    );
  }

  return (
    <Khung onExit={onExit} title="Mưa từ">
      <style>{`@keyframes rain-boom{0%{transform:scale(.6);opacity:1}100%{transform:scale(1.8);opacity:0}}`}</style>
      {phase === "intro" && (
        <div className="flex flex-col gap-4">
          <div className="rounded-2xl p-5 flex flex-col gap-2" style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)" }}>
            <p className="hand text-2xl">Gõ trước khi chạm đáy</p>
            <p className="text-sm leading-relaxed">Nghĩa tiếng Việt rơi xuống — gõ đúng từ tiếng Anh là phá được, không cần Enter. Bạn có 3 mạng; cứ 5 từ thì mưa nhanh hơn.</p>
            <p className="text-sm" style={{ color: "var(--text-muted)" }}>{best ? `Kỷ lục: ${best} từ.` : "Từ lấy trong sổ của bạn, ưu tiên từ đến hạn."}</p>
          </div>
          <button type="button" onClick={batDau} className="rounded-2xl font-extrabold text-lg" style={{ minHeight: 56, background: "var(--accent-primary)", color: "#fff" }}>Bắt đầu</button>
        </div>
      )}

      {phase === "play" && (
        <div className="flex flex-col gap-3">
          <WordLookupOff />
          <div className="flex items-center gap-3 text-sm font-extrabold">
            <span aria-label={`Còn ${lives} mạng`} className="flex gap-1">
              {Array.from({ length: LIVES }, (_, k) => (
                <svg key={k} width="20" height="20" viewBox="0 0 24 24" fill={k < lives ? "#D9773F" : "none"} stroke="#D9773F" strokeWidth="2" aria-hidden="true">
                  <path d="M12 21s-7-4.5-9.5-9A5.5 5.5 0 0112 6a5.5 5.5 0 019.5 6c-2.5 4.5-9.5 9-9.5 9z" />
                </svg>
              ))}
            </span>
            <span className="flex-1 text-center" style={{ color: "var(--text-muted)" }}>Cấp {level}</span>
            <span style={{ color: "var(--accent-primary)" }}>{cleared} từ</span>
          </div>
          <div className="relative overflow-hidden rounded-2xl" style={{ height: "min(52vh, 440px)", background: "linear-gradient(var(--bg-elevated), var(--bg-secondary))", border: "1px solid var(--border)" }}>
            {drops.map((d) => (
              <div
                key={d.id}
                className="absolute rounded-xl px-3 py-2 text-sm font-bold shadow-sm"
                style={{ left: `${d.x}%`, top: `calc(${d.y * 100}% - ${d.y * 44}px)`, maxWidth: "48%", background: d.y > 0.75 ? "#FBE3D3" : "#3A2A1F", color: d.y > 0.75 ? "#8E3F14" : "#FBF4EA" }}
              >
                {d.w.meaningVi}
                <span className="block text-[11px] font-semibold opacity-75">{d.w.word[0]}{"_".repeat(Math.max(0, d.w.word.length - 1)).replace(/_/g, " _").trim()}</span>
              </div>
            ))}
            {boom && (
              <span key={boom.id} className="absolute w-14 h-14 rounded-full pointer-events-none" style={{ left: `${boom.x}%`, top: `calc(${boom.y * 100}% - 20px)`, border: "3px solid var(--accent-green)", animation: "rain-boom .45s ease-out forwards" }} />
            )}
            <div className="absolute left-0 right-0 bottom-0 h-1" style={{ background: "#9A3B12", opacity: 0.5 }} />
          </div>
          <label htmlFor="rain-input" className="sr-only">Gõ từ tiếng Anh</label>
          <input
            id="rain-input"
            ref={inputRef}
            value={val}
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
            className={`rounded-xl px-4 text-lg outline-none ${sai ? "vs-shake" : ""}`}
            style={{ minHeight: 56, background: "var(--bg-elevated)", color: "var(--text-primary)", border: sai ? "2px solid var(--accent-red, #B94040)" : "1.5px solid var(--border)" }}
          />
        </div>
      )}

      {phase === "done" && (
        <div className="flex flex-col gap-3 text-center">
          <p className="hand text-3xl mt-4">Tạnh mưa!</p>
          <p className="text-5xl font-extrabold vs-pop" style={{ color: "var(--accent-primary)" }}>{cleared} từ</p>
          <p className="text-sm" style={{ color: "var(--text-muted)" }}>đến cấp {level} · +{kq?.xp ?? Math.min(120, cleared * 5)} XP</p>
          {kq?.record && <span className="self-center px-4 py-2 rounded-full font-extrabold" style={{ background: "#3A2A1F", color: "#F0A36B" }}>Kỷ lục mới!{kq.previousBest ? ` Cũ: ${kq.previousBest} từ` : ""}</span>}
          {loi && <p className="text-xs" style={{ color: "var(--text-muted)" }}>Chưa gửi được kết quả (mất mạng?).</p>}
          {missed.length > 0 && (
            <div className="rounded-2xl p-4 text-left text-sm flex flex-col gap-1" style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)" }}>
              <p className="font-bold mb-1">Để rơi mất</p>
              {missed.map((w) => (
                <p key={w.wordKey}><b style={{ fontFamily: "Lora, serif" }}>{w.word}</b> — {w.meaningVi}</p>
              ))}
            </div>
          )}
          <button type="button" onClick={batDau} className="rounded-xl font-bold" style={{ minHeight: 52, background: "var(--accent-primary)", color: "#fff" }}>Chơi lại</button>
          <button type="button" onClick={onExit} className="rounded-xl font-semibold" style={{ minHeight: 48, border: "1px solid var(--border)" }}>Về trang Ôn tập</button>
        </div>
      )}
    </Khung>
  );
}
