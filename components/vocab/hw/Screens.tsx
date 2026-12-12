"use client";

/** Các màn chuyển tiếp: Xong phần Học, tóm tắt một hoạt động, Hoàn thành. */

import { useEffect, useRef } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BookOpenCheck,
  ExternalLink,
  RotateCcw,
  Sparkles,
  Timer,
  Trophy,
  Volume2,
} from "lucide-react";
import { playWord } from "@/lib/vocab/audio";
import { sfx } from "@/lib/vocab/sfx";
import type { CardRow } from "@/lib/vocab/client";
import type { QuizType } from "@/lib/vocab/quiz";
import { PRACTICE_NAME, firstPct, type PackState } from "@/lib/vocab/hw-pack";
import {
  BigButton,
  Confetti,
  CountUp,
  GREEN,
  LABEL,
  ModeIcon,
  ProgressRing,
  SHADOW,
} from "./ui";

const pop = {
  initial: { scale: 0, rotate: -12 },
  animate: { scale: 1, rotate: 0 },
  transition: {
    type: "spring" as const,
    stiffness: 420,
    damping: 13,
    delay: 0.05,
  },
};

function Muted({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-sm" style={{ color: "var(--text-muted)" }}>
      {children}
    </p>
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
    <div className="text-center py-6 space-y-5">
      <motion.div
        {...pop}
        className="mx-auto w-24 h-24 rounded-[28px] flex items-center justify-center"
        style={{ background: "rgba(74,124,89,.14)", color: GREEN }}
      >
        <motion.span
          animate={{ y: [0, -6, 0] }}
          transition={{
            duration: 1.6,
            repeat: Infinity,
            ease: "easeInOut",
            delay: 0.6,
          }}
        >
          <BookOpenCheck size={48} />
        </motion.span>
      </motion.div>
      <div>
        <p
          className="text-xl font-bold"
          style={{ color: "var(--text-primary)" }}
        >
          Xong phần Học!
        </p>
        <p
          className="text-3xl font-bold mt-1 tabular-nums"
          style={{ color: GREEN }}
        >
          <CountUp to={total} />/{total}{" "}
          <span className="text-base font-semibold">thẻ</span>
        </p>
        <Muted>Chép nốt các từ vào vở nếu chưa xong nhé.</Muted>
      </div>

      <div
        className="mx-auto max-w-sm rounded-2xl p-4 text-left"
        style={{
          background: "var(--bg-elevated)",
          border: "1px solid var(--border)",
          boxShadow: SHADOW,
        }}
      >
        <p
          className="text-[11px] font-bold uppercase tracking-wider mb-2.5"
          style={{ color: "var(--text-muted)" }}
        >
          {PRACTICE_NAME} · {modes.length} hoạt động
        </p>
        <div className="space-y-1.5">
          {modes.map((m, i) => (
            <motion.div
              key={m}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.25 + i * 0.06 }}
              className="flex items-center gap-2.5 text-sm"
              style={{ color: "var(--text-primary)" }}
            >
              <span
                className="w-7 h-7 rounded-full flex items-center justify-center"
                style={{
                  background: "var(--bg-secondary)",
                  color: "var(--accent-primary)",
                }}
              >
                <ModeIcon mode={m} size={14} />
              </span>
              {LABEL[m]}
            </motion.div>
          ))}
        </div>
      </div>

      <div className="space-y-2.5 pt-1">
        <BigButton onClick={onStart} pulse>
          Bắt đầu {PRACTICE_NAME} <ArrowRight size={18} />
        </BigButton>
        <p className="text-xs" style={{ color: "var(--text-muted)" }}>
          Bắt đầu rồi sẽ không xem lại thẻ được nữa
        </p>
        <button
          onClick={onReview}
          className="inline-flex items-center gap-1.5 text-sm font-semibold px-4 py-2 rounded-xl"
          style={{ color: "var(--text-secondary)" }}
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
  index,
  total,
  next,
  onNext,
}: {
  mode: QuizType;
  state: PackState;
  cards: CardRow[];
  index: number;
  total: number;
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
  return (
    <div className="text-center py-4 space-y-5">
      {pct !== null && pct >= 80 && <Confetti />}
      <div>
        <p
          className="text-[11px] font-bold uppercase tracking-wider"
          style={{ color: "var(--text-muted)" }}
        >
          Xong hoạt động {index + 1}/{total}
        </p>
        <p
          className="text-lg font-bold mt-0.5 flex items-center justify-center gap-2"
          style={{ color: "var(--text-primary)" }}
        >
          <ModeIcon mode={mode} size={18} /> {LABEL[mode]}
        </p>
      </div>
      {pct !== null ? (
        <div>
          <ProgressRing pct={pct} />
          <p
            className="text-sm mt-2"
            style={{ color: "var(--text-secondary)" }}
          >
            {pct >= 90
              ? "Xuất sắc! "
              : pct >= 70
                ? "Tốt lắm! "
                : "Cố lên, ôn thêm nhé! "}
            <span className="tabular-nums">
              {dung}/{Object.keys(first).length}
            </span>{" "}
            từ đúng ngay lần đầu
          </p>
        </div>
      ) : (
        <motion.div {...pop} className="text-5xl">
          ✅
        </motion.div>
      )}

      {sai.length > 0 && (
        <div
          className="mx-auto max-w-md rounded-2xl p-4 text-left"
          style={{
            background: "var(--bg-elevated)",
            border: "1px solid var(--border)",
            boxShadow: SHADOW,
          }}
        >
          <p
            className="text-[11px] font-bold uppercase tracking-wider mb-2.5"
            style={{ color: "var(--text-muted)" }}
          >
            Cần chú ý · chạm để nghe
          </p>
          <div className="flex flex-wrap gap-2">
            {sai.map((c, i) => (
              <motion.button
                key={c.wordKey}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.4 + i * 0.05 }}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => playWord(c.word, c.audioUrl ?? undefined)}
                className="flex items-center gap-1.5 pl-2.5 pr-3 py-1.5 rounded-full text-sm"
                style={{
                  background: "rgba(185,64,64,.08)",
                  border: "1px solid rgba(185,64,64,.25)",
                  color: "var(--text-primary)",
                }}
              >
                <Volume2 size={13} style={{ color: "var(--text-muted)" }} />
                <b>{c.word}</b>
                {c.meaningVi && (
                  <span style={{ color: "var(--text-muted)" }}>
                    · {c.meaningVi}
                  </span>
                )}
              </motion.button>
            ))}
          </div>
        </div>
      )}

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
        className="space-y-2"
      >
        <BigButton onClick={onNext} pulse>
          {next ? (
            <>
              Tiếp: <ModeIcon mode={next} size={17} /> {LABEL[next]}{" "}
              <ArrowRight size={18} />
            </>
          ) : (
            <>
              Xem kết quả <ArrowRight size={18} />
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
    <div className="text-center py-4 space-y-5">
      <Confetti big />
      <motion.div
        {...pop}
        className="mx-auto w-28 h-28 rounded-full flex items-center justify-center relative"
        style={{
          background: "linear-gradient(145deg,#F6D776,#E3A42C)",
          color: "#fff",
          boxShadow: "0 10px 30px -10px rgba(227,164,44,.8)",
        }}
      >
        <motion.span
          animate={{ rotate: [0, -8, 8, 0] }}
          transition={{ duration: 1.2, repeat: Infinity, repeatDelay: 1.5 }}
        >
          <Trophy size={56} strokeWidth={1.8} />
        </motion.span>
        <Sparkles
          size={22}
          className="absolute -top-1 -right-1"
          style={{ color: "#E3A42C" }}
        />
      </motion.div>

      <div>
        <p
          className="text-xl font-bold"
          style={{ color: "var(--text-primary)" }}
        >
          Hoàn thành Học + {PRACTICE_NAME}!
        </p>
        <Muted>
          {done
            ? "Bài đã được tự đánh dấu xong ở Nhiệm vụ. "
            : "Đang lưu kết quả… "}
          Bộ đã được thêm vào sổ từ vựng.
        </Muted>
      </div>

      {xp && (
        <motion.div
          initial={{ opacity: 0, scale: 0.6, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{
            type: "spring",
            stiffness: 380,
            damping: 14,
            delay: 0.35,
          }}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-2xl font-bold"
          style={{
            background: "rgba(227,164,44,.16)",
            color: "#C98A12",
            border: "1.5px solid rgba(227,164,44,.45)",
          }}
        >
          <Sparkles size={22} />
          <span>
            +<CountUp to={xp.gained} duration={1.1} /> XP
          </span>
          {xp.levelUp && (
            <span className="text-sm font-semibold ml-1">· Lên cấp!</span>
          )}
        </motion.div>
      )}

      <div
        className="mx-auto max-w-sm rounded-2xl p-4 text-left space-y-2"
        style={{
          background: "var(--bg-elevated)",
          border: "1px solid var(--border)",
          boxShadow: SHADOW,
        }}
      >
        {modes.map((m, i) => {
          const pct = firstPct(state.modes[m]);
          return (
            <motion.div
              key={m}
              initial={{ opacity: 0, x: -12 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.5 + i * 0.08 }}
              className="flex items-center gap-2.5 text-sm"
              style={{ color: "var(--text-primary)" }}
            >
              <span
                className="w-7 h-7 rounded-full flex items-center justify-center"
                style={{ background: "rgba(74,124,89,.14)", color: GREEN }}
              >
                <ModeIcon mode={m} size={14} />
              </span>
              <span className="flex-1 min-w-0 truncate">{LABEL[m]}</span>
              <span
                className="w-16 h-1.5 rounded-full overflow-hidden"
                style={{ background: "var(--border)" }}
              >
                <motion.span
                  className="block h-full rounded-full"
                  style={{
                    background:
                      (pct ?? 100) >= 80 ? GREEN : "var(--accent-primary)",
                  }}
                  initial={{ width: 0 }}
                  animate={{ width: `${pct ?? 100}%` }}
                  transition={{ delay: 0.6 + i * 0.08, duration: 0.6 }}
                />
              </span>
              <span
                className="w-10 text-right tabular-nums font-semibold"
                style={{ color: "var(--text-muted)" }}
              >
                {pct === null ? "—" : `${pct}%`}
              </span>
            </motion.div>
          );
        })}
        <p className="text-[11px] pt-1" style={{ color: "var(--text-muted)" }}>
          % = đúng ngay lần đầu
        </p>
      </div>

      <div className="space-y-2.5">
        {vdtv && (
          <div className="space-y-1">
            <a
              href={vdtv}
              target="_blank"
              rel="noopener noreferrer"
              className="hw-big-btn hw-pulse"
              style={{
                background: "var(--accent-primary)",
                color: "#fff",
                display: "inline-flex",
              }}
            >
              Bước 3: Làm VDTV <ExternalLink size={17} />
            </a>
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>
              Làm xong nhớ tick mục VDTV ở Nhiệm vụ.
            </p>
          </div>
        )}
        {canMatch && (
          <div>
            <BigButton onClick={onMatch} tone="soft">
              <Timer size={17} style={{ color: GREEN }} /> Chơi ghép cặp tính
              giờ{" "}
              <span
                className="font-normal text-sm"
                style={{ color: "var(--text-muted)" }}
              >
                (tuỳ chọn)
              </span>
            </BigButton>
          </div>
        )}
        <div>
          <Link
            href="/journal/missions"
            className="inline-block text-sm font-semibold py-2"
            style={{ color: "var(--accent-primary)" }}
          >
            ← Về Nhiệm vụ
          </Link>
        </div>
      </div>
    </div>
  );
}
