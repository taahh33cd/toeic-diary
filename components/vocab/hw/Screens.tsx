"use client";

/** Các màn chuyển tiếp: Xong phần Học, tóm tắt một hoạt động, Hoàn thành. Ít chữ, nhiều màu. */

import { useEffect, useRef } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, BookOpenCheck, ExternalLink, Lock, NotebookPen, RotateCcw, Sparkles, Timer, Trophy, Volume2 } from "lucide-react";
import { playWord } from "@/lib/vocab/audio";
import { sfx } from "@/lib/vocab/sfx";
import type { CardRow } from "@/lib/vocab/client";
import type { QuizType } from "@/lib/vocab/quiz";
import { PRACTICE_NAME, firstPct, type PackState } from "@/lib/vocab/hw-pack";
import { BigButton, Confetti, CountUp, GREEN, GREEN_DARK, LABEL, ModeIcon, ProgressRing, RED, SHADOW, modeColor } from "@/components/vocab/kit/ui";

const pop = {
  initial: { scale: 0, rotate: -12 },
  animate: { scale: 1, rotate: 0 },
  transition: { type: "spring" as const, stiffness: 420, damping: 13, delay: 0.05 },
};

const CARD: React.CSSProperties = {
  borderRadius: 24,
  background: "var(--bg-elevated)",
  border: "1px solid var(--border)",
  boxShadow: SHADOW,
};

function ModeDot({ mode, size = 30 }: { mode: string; size?: number }) {
  const col = modeColor(mode);
  return (
    <span
      className="shrink-0 rounded-full flex items-center justify-center"
      style={{ width: size, height: size, background: `linear-gradient(135deg, ${col.c}, ${col.d})`, color: "#fff" }}
    >
      <ModeIcon mode={mode} size={Math.round(size * 0.48)} />
    </span>
  );
}

// ─── Xong phần Học ────────────────────────────────────────────────────────────

export function LearnDone({
  total,
  modes,
  onStart,
  onReview,
}: {
  total: number;
  modes: QuizType[];
  onStart: () => void;
  onReview: () => void;
}) {
  return (
    <div className="text-center py-4 space-y-5">
      <motion.div
        {...pop}
        className="mx-auto w-24 h-24 rounded-[32px] flex items-center justify-center"
        style={{ background: `linear-gradient(135deg, #4ADE80, ${GREEN_DARK})`, color: "#fff", boxShadow: "0 12px 30px -12px rgba(34,160,107,.7)" }}
      >
        <motion.span animate={{ y: [0, -6, 0] }} transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut", delay: 0.6 }}>
          <BookOpenCheck size={48} />
        </motion.span>
      </motion.div>
      <div>
        <p className="text-4xl font-extrabold tabular-nums" style={{ color: GREEN_DARK }}>
          <CountUp to={total} />/{total}
        </p>
        <p className="text-sm font-semibold mt-1 flex items-center justify-center gap-1.5" style={{ color: "var(--text-muted)" }}>
          <NotebookPen size={15} /> Nhớ chép từ vào vở
        </p>
      </div>

      <div className="mx-auto max-w-sm p-4 text-left" style={CARD}>
        <p className="text-xs font-bold mb-3" style={{ color: "var(--text-muted)" }}>
          {PRACTICE_NAME}
        </p>
        <div className="space-y-2">
          {modes.map((m, i) => (
            <motion.div
              key={m}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.25 + i * 0.06 }}
              className="flex items-center gap-3 text-sm font-semibold"
              style={{ color: "var(--text-primary)" }}
            >
              <ModeDot mode={m} />
              {LABEL[m]}
            </motion.div>
          ))}
        </div>
      </div>

      <div className="space-y-3 pt-1 flex flex-col items-center">
        <BigButton onClick={onStart} pulse>
          Bắt đầu <ArrowRight size={18} />
        </BigButton>
        <p className="text-xs flex items-center gap-1" style={{ color: "var(--text-muted)" }}>
          <Lock size={12} /> Không xem lại thẻ được nữa
        </p>
        <button
          onClick={onReview}
          className="inline-flex items-center gap-1.5 text-sm font-semibold px-4 py-2 rounded-full"
          style={{ color: "var(--text-secondary)", background: "var(--bg-elevated)", border: "1px solid var(--border)" }}
        >
          <RotateCcw size={14} /> Lật lại thẻ
        </button>
      </div>
    </div>
  );
}

// ─── Tóm tắt một hoạt động ────────────────────────────────────────────────────

export function ModeSummary({
  mode,
  state,
  cards,
  next,
  onNext,
}: {
  mode: QuizType;
  state: PackState;
  cards: CardRow[];
  next: QuizType | null;
  onNext: () => void;
}) {
  const m = state.modes[mode];
  const pct = firstPct(m);
  const first = m?.first ?? {};
  const sai = Object.entries(first)
    .filter(([, ok]) => !ok)
    .map(([k]) => cards.find((c) => c.wordKey === k))
    .filter((c): c is CardRow => !!c);
  const dung = Object.values(first).filter(Boolean).length;
  const col = modeColor(mode);
  return (
    <div className="text-center py-2 space-y-5">
      {pct !== null && pct >= 80 && <Confetti />}
      <p className="text-lg font-bold flex items-center justify-center gap-2" style={{ color: "var(--text-primary)" }}>
        <ModeDot mode={mode} size={28} /> {LABEL[mode]}
      </p>
      {pct !== null ? (
        <div>
          <ProgressRing pct={pct} color={col} />
          <p className="text-base font-bold mt-3" style={{ color: pct >= 80 ? GREEN_DARK : "var(--text-secondary)" }}>
            {pct >= 90 ? "Xuất sắc! 🌟" : pct >= 70 ? "Tốt lắm! 👏" : "Cố lên! 💪"}
            <span className="ml-2 text-sm font-semibold tabular-nums" style={{ color: "var(--text-muted)" }}>
              {dung}/{Object.keys(first).length}
            </span>
          </p>
        </div>
      ) : (
        <motion.div {...pop} className="text-5xl">
          ✅
        </motion.div>
      )}

      {sai.length > 0 && (
        <div className="flex flex-wrap justify-center gap-2 max-w-md mx-auto">
          {sai.map((c, i) => (
            <motion.button
              key={c.wordKey}
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: 0.4 + i * 0.05 }}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => playWord(c.word, c.audioUrl ?? undefined)}
              title={c.meaningVi ?? undefined}
              className="flex items-center gap-1.5 pl-3 pr-3.5 py-2 rounded-full text-sm"
              style={{
                background: `color-mix(in srgb, ${RED} 10%, var(--bg-elevated))`,
                border: `1.5px solid color-mix(in srgb, ${RED} 35%, transparent)`,
                color: "var(--text-primary)",
              }}
            >
              <Volume2 size={14} style={{ color: RED }} />
              <b>{c.word}</b>
              {c.meaningVi && <span style={{ color: "var(--text-muted)" }}>· {c.meaningVi}</span>}
            </motion.button>
          ))}
        </div>
      )}

      <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }} className="flex justify-center">
        <BigButton onClick={onNext} pulse color={next ? modeColor(next) : undefined}>
          {next ? (
            <>
              <ModeIcon mode={next} size={18} /> {LABEL[next]} <ArrowRight size={18} />
            </>
          ) : (
            <>
              <Trophy size={18} /> Xem kết quả
            </>
          )}
        </BigButton>
      </motion.div>
    </div>
  );
}

// ─── Hoàn thành ───────────────────────────────────────────────────────────────

export function Complete({
  state,
  modes,
  done,
  xp,
  vdtv,
  canMatch,
  onMatch,
}: {
  state: PackState;
  modes: QuizType[];
  done: boolean;
  xp: { gained: number; levelUp: boolean } | null;
  vdtv: string | null;
  canMatch: boolean;
  onMatch: () => void;
}) {
  const played = useRef(false);
  useEffect(() => {
    if (played.current) return;
    played.current = true;
    sfx.finish();
  }, []);

  return (
    <div className="text-center py-2 space-y-5">
      <Confetti big />
      <motion.div
        {...pop}
        className="mx-auto w-28 h-28 rounded-full flex items-center justify-center relative"
        style={{ background: "linear-gradient(145deg,#FDE68A,#F59E0B)", color: "#fff", boxShadow: "0 12px 32px -10px rgba(245,158,11,.8)" }}
      >
        <motion.span animate={{ rotate: [0, -8, 8, 0] }} transition={{ duration: 1.2, repeat: Infinity, repeatDelay: 1.5 }}>
          <Trophy size={56} strokeWidth={1.8} />
        </motion.span>
        <Sparkles size={22} className="absolute -top-1 -right-1" style={{ color: "#F59E0B" }} />
      </motion.div>

      <div className="space-y-2">
        <p className="text-2xl font-extrabold" style={{ color: "var(--text-primary)" }}>
          Hoàn thành! 🎉
        </p>
        <div className="flex flex-wrap justify-center gap-2 text-xs font-bold">
          <span className="px-3 py-1 rounded-full" style={{ background: "rgba(34,160,107,.14)", color: GREEN_DARK }}>
            {done ? "✓ Đã đánh dấu Nhiệm vụ" : "Đang lưu…"}
          </span>
          <span className="px-3 py-1 rounded-full" style={{ background: "rgba(59,130,246,.14)", color: "#1D4ED8" }}>
            📒 Đã thêm vào sổ
          </span>
        </div>
      </div>

      {xp && (
        <motion.div
          initial={{ opacity: 0, scale: 0.6, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 380, damping: 14, delay: 0.35 }}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-full text-2xl font-extrabold"
          style={{ background: "linear-gradient(135deg,#FACC15,#F97316)", color: "#fff", boxShadow: "0 5px 0 #C2410C" }}
        >
          <Sparkles size={22} />
          <span>
            +<CountUp to={xp.gained} duration={1.1} /> XP
          </span>
          {xp.levelUp && <span className="text-sm font-bold ml-1">· Lên cấp!</span>}
        </motion.div>
      )}

      <div className="mx-auto max-w-sm p-4 text-left space-y-2.5" style={CARD}>
        {modes.map((m, i) => {
          const pct = firstPct(state.modes[m]);
          const col = modeColor(m);
          return (
            <motion.div
              key={m}
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.5 + i * 0.08 }}
              className="flex items-center gap-3 text-sm"
              style={{ color: "var(--text-primary)" }}
              title={LABEL[m]}
            >
              <ModeDot mode={m} size={28} />
              <span className="flex-1 h-2.5 rounded-full overflow-hidden" style={{ background: "var(--border)" }}>
                <motion.span
                  className="block h-full rounded-full"
                  style={{ background: `linear-gradient(90deg, ${col.c}, ${GREEN})` }}
                  initial={{ width: 0 }}
                  animate={{ width: `${pct ?? 100}%` }}
                  transition={{ delay: 0.6 + i * 0.08, duration: 0.6 }}
                />
              </span>
              <span className="w-11 text-right tabular-nums font-bold" style={{ color: "var(--text-secondary)" }}>
                {pct === null ? "—" : `${pct}%`}
              </span>
            </motion.div>
          );
        })}
      </div>

      <div className="space-y-3 flex flex-col items-center">
        {vdtv && (
          <a
            href={vdtv}
            target="_blank"
            rel="noopener noreferrer"
            className="hw-big-btn hw-3d hw-pulse"
            style={
              {
                maxWidth: 420,
                background: "linear-gradient(135deg, var(--accent-primary), color-mix(in srgb, var(--accent-primary) 70%, #F59E0B))",
                color: "#fff",
                "--edge": "color-mix(in srgb, var(--accent-primary) 70%, #000)",
              } as React.CSSProperties
            }
          >
            Làm VDTV <ExternalLink size={17} />
          </a>
        )}
        {vdtv && (
          <p className="text-xs -mt-1" style={{ color: "var(--text-muted)" }}>
            Xong nhớ tick VDTV ở Nhiệm vụ
          </p>
        )}
        {canMatch && (
          <BigButton onClick={onMatch} soft>
            <Timer size={17} style={{ color: "#8B5CF6" }} /> Ghép cặp tính giờ
          </BigButton>
        )}
        <Link href="/journal/vocab" className="inline-block text-sm font-semibold py-2" style={{ color: "var(--accent-primary)" }}>
          ← Về Nhiệm vụ
        </Link>
      </div>
    </div>
  );
}
