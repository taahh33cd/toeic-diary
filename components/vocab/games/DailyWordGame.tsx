"use client";

import { useEffect, useRef, useState } from "react";
import { motion, useAnimationControls } from "framer-motion";
import { CalendarDays, Copy, Delete, Lightbulb } from "lucide-react";
import { checkDaily, finishGame, getDaily, type DailyCheck, type DailyMark, type DailyStats, type GameFinishResult } from "@/lib/vocab/client";
import { sfx } from "@/lib/vocab/sfx";
import { BigButton, Confetti, CountUp, GREEN, GREEN_DARK } from "@/components/vocab/kit/ui";
import { GAME_COLORS, GameShell, GameTop, Pill } from "@/components/vocab/kit/game";

const VANG = GAME_COLORS.daily;

const MAX = 6;
const KEY = (day: string) => `vocab:daily:${day}`;

const MAU: Record<DailyMark, { bg: string; edge: string; fg: string; label: string }> = {
  dung: { bg: GREEN, edge: GREEN_DARK, fg: "#fff", label: "đúng chỗ" },
  co: { bg: "#F59E0B", edge: "#B45309", fg: "#fff", label: "có trong từ, sai chỗ" },
  khong: { bg: "#8A7766", edge: "#6B5A4C", fg: "#fff", label: "không có" },
};

const ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];

function docLS(k: string): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(k) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}
function ghiLS(k: string, v: string[]) {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* bỏ qua */
  }
}

/**
 * Từ của ngày: cả trung tâm đoán chung một từ TOEIC, 6 lượt. Đáp án chỉ ở
 * server; lượt đoán lưu trên máy theo ngày để mở lại vẫn thấy.
 */
export default function DailyWordGame({ onExit }: { onExit: () => void }) {
  const [stats, setStats] = useState<DailyStats | null>(null);
  const [check, setCheck] = useState<DailyCheck | null>(null);
  const [guesses, setGuesses] = useState<string[]>([]);
  const [val, setVal] = useState("");
  const [busy, setBusy] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  const [kq, setKq] = useState<GameFinishResult | null>(null);
  const [copied, setCopied] = useState(false);
  const daGui = useRef(false);
  const rung = useAnimationControls();

  useEffect(() => {
    getDaily()
      .then(async (s) => {
        setStats(s);
        const cu = docLS(KEY(s.day));
        if (s.mine) daGui.current = true; // đã nhận thưởng hôm nay
        if (cu.length) {
          setGuesses(cu);
          setCheck(await checkDaily(cu));
        }
      })
      .catch((e) => setLoi(e instanceof Error ? e.message : "Không tải được"));
  }, []);

  const len = stats?.length ?? 5;
  const over = !!check?.over;

  async function doan() {
    const g = val.trim().toLowerCase();
    if (!stats || busy || over) return;
    if (!/^[a-z]+$/.test(g) || g.length !== len) {
      setLoi(`Cần đủ ${len} chữ cái`);
      sfx.wrong();
      void rung.start({ x: [0, -10, 9, -6, 3, 0], transition: { duration: 0.4 } });
      return;
    }
    setLoi(null);
    setBusy(true);
    const ds = [...guesses, g];
    try {
      const c = await checkDaily(ds);
      setGuesses(ds);
      setCheck(c);
      setVal("");
      ghiLS(KEY(stats.day), ds);
      if (c.solved) sfx.finish();
      else if (c.rows[c.rows.length - 1].marks.some((m) => m !== "khong")) sfx.correct();
      else sfx.tap();
      if (c.over && !daGui.current) {
        daGui.current = true;
        finishGame({ kind: "daily", guesses: ds }).then(setKq).catch(() => undefined);
        getDaily().then(setStats).catch(() => undefined);
      }
    } catch (e) {
      setLoi(e instanceof Error ? e.message : "Không chấm được, thử lại");
    } finally {
      setBusy(false);
    }
  }

  // Màu từng phím theo các lượt đã đoán (đúng chỗ > có > không)
  const phim = new Map<string, DailyMark>();
  for (const r of check?.rows ?? []) {
    r.guess.split("").forEach((ch, i) => {
      const m = r.marks[i];
      const cu = phim.get(ch);
      if (cu === "dung" || (cu === "co" && m === "khong")) return;
      phim.set(ch, m);
    });
  }

  async function chiaSe() {
    if (!check || !stats) return;
    const o = { dung: "🟩", co: "🟨", khong: "⬜" } as const;
    const text = `TOEIC Diary · Từ của ngày ${stats.day} — ${check.solved ? `${check.rows.length}/${MAX}` : `X/${MAX}`}\n${check.rows.map((r) => r.marks.map((m) => o[m]).join("")).join("\n")}\n#toeicdiary`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      /* trình duyệt chặn clipboard */
    }
  }

  // Bàn phím thật: chữ cái, Backspace, Enter
  const doanRef = useRef(doan);
  useEffect(() => {
    doanRef.current = doan;
  });
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "Enter") {
        e.preventDefault();
        void doanRef.current();
      } else if (e.key === "Backspace") setVal((v) => v.slice(0, -1));
      else if (/^[a-zA-Z]$/.test(e.key)) setVal((v) => (v.length < len ? v + e.key.toLowerCase() : v));
    };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [len]);

  const hang = Array.from({ length: MAX }, (_, r) => {
    const row = check?.rows[r];
    const go = !row && r === guesses.length && !over ? val.toLowerCase().slice(0, len) : "";
    return Array.from({ length: len }, (_, c) => {
      const ch = row ? row.guess[c] : go[c] ?? "";
      const m = row?.marks[c];
      return { ch, m };
    });
  });
  const o = `min(calc((100vw - ${32 + (len - 1) * 8}px) / ${len}), 58px)`;
  const phimRong = "min(calc((100vw - 66px) / 10), 40px)";

  return (
    <GameShell>
      {check?.solved && <Confetti big />}
      <GameTop onExit={onExit}>
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-10 h-10 shrink-0 rounded-2xl flex items-center justify-center" style={{ background: `linear-gradient(135deg, ${VANG.c}, ${VANG.d})`, color: "#fff" }}>
            <CalendarDays size={20} />
          </span>
          {stats && (
            <span className="text-xs font-bold truncate" style={{ color: "var(--text-muted)" }}>
              {len} chữ · {stats.solvedCount} bạn đã đoán ra
            </span>
          )}
        </div>
      </GameTop>
      {!stats && !loi && <div className="h-80 rounded-3xl animate-pulse" style={{ background: "var(--border)" }} />}
      {!stats && loi && <p className="text-sm text-center">{loi}</p>}
      {stats && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2 items-center" role="grid" aria-label="Các lượt đoán" style={{ perspective: 600 }}>
            {hang.map((cells, r) => {
              const row = check?.rows[r];
              const dangGo = !row && r === guesses.length && !over;
              return (
                <motion.div key={r} className="flex gap-2" role="row" animate={dangGo ? rung : undefined}>
                  {cells.map((x, c) => (
                    <motion.span
                      key={row ? `${r}-${c}-${row.guess}` : `${r}-${c}-${x.ch ? "f" : "e"}`}
                      role="gridcell"
                      aria-label={x.ch ? `${x.ch}${x.m ? `, ${MAU[x.m].label}` : ""}` : "ô trống"}
                      initial={x.m ? { rotateX: -90 } : x.ch ? { scale: 1.15 } : false}
                      animate={x.m ? { rotateX: 0 } : { scale: 1 }}
                      transition={x.m ? { delay: c * 0.12, duration: 0.32, ease: "easeOut" } : { duration: 0.12 }}
                      className="flex items-center justify-center text-2xl font-extrabold uppercase"
                      style={{
                        width: o,
                        height: o,
                        borderRadius: 16,
                        background: x.m ? MAU[x.m].bg : "var(--bg-elevated)",
                        color: x.m ? MAU[x.m].fg : "var(--text-primary)",
                        border: x.m ? "none" : `2px solid ${x.ch ? VANG.c : "var(--border)"}`,
                        boxShadow: `0 3px 0 ${x.m ? MAU[x.m].edge : x.ch ? VANG.d : "var(--border)"}`,
                      }}
                    >
                      {x.ch}
                    </motion.span>
                  ))}
                </motion.div>
              );
            })}
          </div>

          {check?.hint && (
            <p className="self-center inline-flex items-center gap-1.5 text-sm px-4 py-2 rounded-full" style={{ background: `color-mix(in srgb, ${VANG.c} 16%, var(--bg-elevated))`, color: VANG.d }}>
              <Lightbulb size={15} /> <b>{check.hint}</b>
            </p>
          )}
          {loi && (
            <p className="text-sm text-center font-semibold" style={{ color: "#B4232A" }}>
              {loi}
            </p>
          )}

          {!over ? (
            <div className="flex flex-col gap-1.5 items-center select-none" aria-label="Bàn phím">
              {ROWS.map((row, ri) => (
                <div key={row} className="flex gap-1.5">
                  {ri === 2 && (
                    <Phim onClick={() => void doan()} w={`calc(${phimRong} * 1.5)`} disabled={busy} mau={{ bg: VANG.c, edge: VANG.d, fg: "#fff" }} label="Đoán">
                      <span className="text-[11px] font-extrabold">ĐOÁN</span>
                    </Phim>
                  )}
                  {row.split("").map((ch) => {
                    const m = phim.get(ch);
                    return (
                      <Phim key={ch} onClick={() => setVal((v) => (v.length < len ? v + ch : v))} w={phimRong} mau={m ? MAU[m] : undefined} label={ch}>
                        {ch}
                      </Phim>
                    );
                  })}
                  {ri === 2 && (
                    <Phim onClick={() => setVal((v) => v.slice(0, -1))} w={`calc(${phimRong} * 1.5)`} label="Xoá">
                      <Delete size={18} />
                    </Phim>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="flex flex-col items-center gap-3 text-center"
            >
              <p className="text-2xl font-extrabold">{check?.solved ? "Chính xác! 🎉" : "Hết lượt"}</p>
              {check?.answer && (
                <p className="text-lg">
                  <b className="text-2xl uppercase tracking-wider" style={{ color: VANG.d }}>
                    {check.answer.word}
                  </b>{" "}
                  · {check.answer.meaning}
                </p>
              )}
              {kq && (
                <span className="hw-3d inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-xl font-extrabold" style={{ background: "linear-gradient(135deg, #FACC15, #F97316)", color: "#fff", "--edge": "#C2410C" } as React.CSSProperties}>
                  +<CountUp to={kq.xp} /> XP
                </span>
              )}
              {!kq && stats.mine && <Pill>Đã nhận XP hôm nay</Pill>}
              <div className="w-full flex flex-col items-center gap-3 mt-2">
                <BigButton onClick={chiaSe} color={VANG} pulse>
                  <Copy size={17} /> {copied ? "Đã chép — dán vào nhóm lớp!" : "Chép kết quả"}
                </BigButton>
                <BigButton onClick={onExit} soft>
                  Về Ôn tập
                </BigButton>
              </div>
            </motion.div>
          )}
        </div>
      )}
    </GameShell>
  );
}

function Phim({
  children,
  onClick,
  w,
  mau,
  label,
  disabled = false,
}: {
  children: React.ReactNode;
  onClick: () => void;
  w: string;
  mau?: { bg: string; edge: string; fg: string };
  label: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className="hw-3d flex items-center justify-center text-sm font-bold uppercase disabled:opacity-60"
      style={
        {
          width: w,
          height: 50,
          borderRadius: 12,
          background: mau?.bg ?? "var(--bg-elevated)",
          color: mau?.fg ?? "var(--text-primary)",
          border: mau ? "none" : "1.5px solid var(--border)",
          "--edge": mau?.edge ?? "var(--border)",
        } as React.CSSProperties
      }
    >
      {children}
    </button>
  );
}
