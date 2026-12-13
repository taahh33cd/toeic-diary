"use client";

/**
 * Khung chung cho các game ôn từ: màn tập trung, màn mở đầu, màn kết quả.
 * Mỗi game một màu riêng, còn lại dùng chung kiểu với Luyện nhớ.
 */

import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Play, Sparkles, Trophy, X } from "lucide-react";
import { WordLookupOff } from "@/components/shared/WordLookupProvider";
import { BigButton, Confetti, CountUp, SoundToggle, Wrap } from "./ui";
import type { Mau } from "./answer";

export const GAME_COLORS = {
  match: { c: "#3B82F6", d: "#1D4ED8" },
  synonym: { c: "#14B8A6", d: "#0F766E" },
  daily: { c: "#F59E0B", d: "#B45309" },
  wordform: { c: "#8B5CF6", d: "#6D28D9" },
  rain: { c: "#F97316", d: "#C2410C" },
} satisfies Record<string, Mau>;

/** Màn tập trung: che header/menu, nội dung giữa màn. */
export function GameShell({ children, wide = false }: { children: React.ReactNode; wide?: boolean }) {
  return (
    <Wrap>
      <div className="hw-focus journal-paper">
        <WordLookupOff />
        <div className="mx-auto px-4 pt-4 pb-24" style={{ maxWidth: wide ? 720 : 680, color: "var(--text-primary)" }}>
          {children}
        </div>
      </div>
    </Wrap>
  );
}

/** Thanh trên ở màn mở đầu / kết quả: thoát + âm thanh. */
export function GameTop({ onExit, back = false, children }: { onExit: () => void; back?: boolean; children?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2.5 mb-4">
      <button type="button" onClick={onExit} className="hw-icon-btn" aria-label="Thoát">
        {back ? <ArrowLeft size={18} /> : <X size={20} />}
      </button>
      <div className="flex-1 min-w-0">{children}</div>
      <SoundToggle />
    </div>
  );
}

/** Ô biểu tượng lớn có gradient màu game, nhấp nhô nhẹ. */
export function GameBadge({ color, children, size = 120 }: { color: Mau; children: React.ReactNode; size?: number }) {
  return (
    <motion.div
      animate={{ y: [0, -6, 0] }}
      transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}
      className="mx-auto flex items-center justify-center"
      style={{
        width: size,
        height: size,
        borderRadius: size * 0.3,
        background: `linear-gradient(135deg, ${color.c}, ${color.d})`,
        color: "#fff",
        boxShadow: `0 8px 0 ${color.d}, 0 24px 40px -18px ${color.c}`,
      }}
    >
      {children}
    </motion.div>
  );
}

export function RecordChip({ children }: { children: React.ReactNode }) {
  return (
    <span
      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-extrabold"
      style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)", color: "var(--text-secondary)" }}
    >
      <Trophy size={14} /> {children}
    </span>
  );
}

/** Màn mở đầu: biểu tượng, tên, một dòng luật, kỷ lục, nút Chơi. */
export function GameIntro({
  color,
  icon,
  title,
  rule,
  record,
  note,
  startLabel = "Chơi",
  disabled = false,
  onStart,
  onExit,
}: {
  color: Mau;
  icon: React.ReactNode;
  title: string;
  rule?: string;
  record?: React.ReactNode;
  /** Thông báo thay cho nút Chơi (vd chưa đủ từ) */
  note?: React.ReactNode;
  startLabel?: string;
  disabled?: boolean;
  onStart?: () => void;
  onExit: () => void;
}) {
  return (
    <GameShell>
      <GameTop onExit={onExit} />
      <div className="flex flex-col items-center text-center gap-4 pt-6">
        <GameBadge color={color}>{icon}</GameBadge>
        <div className="mt-3">
          <p className="text-2xl font-extrabold">{title}</p>
          {rule && (
            <p className="text-sm mt-1.5 max-w-xs mx-auto" style={{ color: "var(--text-muted)" }}>
              {rule}
            </p>
          )}
        </div>
        {record && <RecordChip>{record}</RecordChip>}
        {note ? (
          <div className="w-full max-w-sm px-4 py-3 text-sm rounded-3xl" style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)" }}>
            {note}
          </div>
        ) : (
          onStart && (
            <div className="w-full flex justify-center mt-4">
              <BigButton onClick={onStart} color={color} pulse disabled={disabled} autoFocus>
                <Play size={18} fill="currentColor" /> {startLabel}
              </BigButton>
            </div>
          )
        )}
      </div>
    </GameShell>
  );
}

export function Pill({ children, tone }: { children: React.ReactNode; tone?: "gold" | "red" }) {
  return (
    <span
      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-sm font-extrabold tabular-nums"
      style={
        tone === "gold"
          ? { background: "linear-gradient(135deg, #FDE68A, #FACC15)", color: "#713F12" }
          : tone === "red"
            ? { background: "color-mix(in srgb, #E5484D 12%, var(--bg-elevated))", color: "#B4232A", border: "1.5px solid color-mix(in srgb, #E5484D 35%, transparent)" }
            : { background: "var(--bg-elevated)", border: "1px solid var(--border)", color: "var(--text-secondary)" }
      }
    >
      {children}
    </span>
  );
}

/** Màn kết quả chung: vòng số chính, kỷ lục, XP, chip phụ, nút chơi lại. */
export function GameResult({
  color,
  value,
  unit,
  title,
  record = false,
  prev,
  xp,
  capped = false,
  chips,
  words,
  error = false,
  replayLabel = "Chơi lại",
  onReplay,
  onExit,
}: {
  color: Mau;
  value: React.ReactNode;
  unit?: string;
  title: string;
  record?: boolean;
  /** Kỷ lục cũ, hiện cạnh "Kỷ lục mới!" */
  prev?: string | null;
  xp: number | null;
  capped?: boolean;
  chips?: React.ReactNode;
  words?: React.ReactNode;
  error?: boolean;
  replayLabel?: string;
  onReplay?: () => void;
  onExit: () => void;
}) {
  return (
    <GameShell>
      {record && <Confetti big />}
      <GameTop onExit={onExit} back />
      <div className="flex flex-col items-center text-center gap-4">
        <motion.div
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 300, damping: 18 }}
          className="w-36 h-36 rounded-full flex flex-col items-center justify-center"
          style={{ background: `linear-gradient(135deg, ${color.c}, ${color.d})`, color: "#fff", boxShadow: `0 6px 0 ${color.d}, 0 20px 40px -18px ${color.c}` }}
        >
          <span className="text-5xl font-extrabold leading-none tabular-nums">{value}</span>
          {unit && <span className="text-sm font-bold opacity-90 mt-1">{unit}</span>}
        </motion.div>
        <p className="text-2xl font-extrabold">{title}</p>
        <AnimatePresence>
          {record && (
            <motion.span
              initial={{ scale: 0, rotate: -8 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 400, damping: 14, delay: 0.25 }}
            >
              <Pill tone="gold">
                <Trophy size={15} /> Kỷ lục mới!{prev ? <span className="font-bold opacity-75"> · cũ {prev}</span> : null}
              </Pill>
            </motion.span>
          )}
        </AnimatePresence>
        <motion.div
          initial={{ y: 12, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="hw-3d flex items-center gap-2 px-6 py-3 rounded-full text-2xl font-extrabold"
          style={{ background: "linear-gradient(135deg, #FACC15, #F97316)", color: "#fff", "--edge": "#C2410C" } as React.CSSProperties}
        >
          <Sparkles size={22} /> <span>+{xp === null ? "…" : <CountUp to={xp} />} XP</span>
        </motion.div>
        {capped && (
          <p className="text-xs -mt-2" style={{ color: "var(--text-muted)" }}>
            Đã chạm trần XP hôm nay
          </p>
        )}
        {chips && <div className="flex gap-2 justify-center flex-wrap">{chips}</div>}
        {words && <div className="w-full flex flex-wrap justify-center gap-2">{words}</div>}
        {error && (
          <p className="text-xs" style={{ color: "var(--text-muted)" }}>
            Chưa gửi được kết quả — kiểm tra mạng.
          </p>
        )}
        <div className="w-full flex flex-col items-center gap-3 mt-2">
          {onReplay && (
            <BigButton onClick={onReplay} color={color} pulse>
              <Play size={18} fill="currentColor" /> {replayLabel}
            </BigButton>
          )}
          <BigButton onClick={onExit} soft>
            Về Ôn tập
          </BigButton>
        </div>
      </div>
    </GameShell>
  );
}
