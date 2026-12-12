"use client";

/**
 * Mảnh giao diện dùng chung của trang bài tập từ vựng: khung, tiêu đề + các
 * bước, dãy hoạt động, nút âm thanh, vòng %, số đếm, pháo giấy.
 *
 * Phong cách "sổ tay hiện đại": nền giấy của app, ô nổi bo góc, bóng mềm.
 * Chỉ dùng biến màu của theme (--accent-primary, --bg-elevated…) để chạy
 * đúng với mọi theme. Animation tự tắt khi máy bật giảm chuyển động
 * (MotionConfig reducedMotion="user" ở gốc + media query cho CSS).
 */

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  animate,
  motion,
  useMotionValue,
  useTransform,
  AnimatePresence,
} from "framer-motion";
import {
  ArrowLeft,
  Check,
  Eye,
  Headphones,
  Image as ImageIcon,
  Keyboard,
  PenLine,
  Volume2,
  VolumeX,
} from "lucide-react";
import { setSoundOn, useSoundOn } from "@/lib/vocab/sfx";
import { QUIZ_TYPES, type QuizType } from "@/lib/vocab/quiz";
import { PRACTICE_NAME } from "@/lib/vocab/hw-pack";

export const GREEN = "var(--accent-green, #4A7C59)";
export const RED = "var(--accent-red, #B94040)";
export const LABEL: Record<string, string> = Object.fromEntries(
  QUIZ_TYPES.map((t) => [t.id, t.nhan]),
);
export const SHADOW =
  "0 1px 0 rgba(43,33,24,.04), 0 10px 28px -16px rgba(43,33,24,.35)";

export function ModeIcon({ mode, size = 16 }: { mode: string; size?: number }) {
  if (mode.endsWith("-typing")) return <Keyboard size={size} />;
  if (mode.startsWith("listen-")) return <Headphones size={size} />;
  if (mode.includes("image")) return <ImageIcon size={size} />;
  if (mode.startsWith("cloze-") || mode.startsWith("wordform-"))
    return <PenLine size={size} />;
  return <Eye size={size} />;
}

export function Wrap({
  children,
  wide = false,
}: {
  children: React.ReactNode;
  wide?: boolean;
}) {
  return (
    <div className="py-2 mx-auto w-full" style={{ maxWidth: wide ? 760 : 680 }}>
      <style>{CSS}</style>
      {children}
    </div>
  );
}

export function SoundToggle() {
  const on = useSoundOn();
  return (
    <button
      type="button"
      onClick={() => setSoundOn(!on)}
      className="hw-icon-btn"
      aria-label={on ? "Tắt hiệu ứng âm thanh" : "Bật hiệu ứng âm thanh"}
      title={on ? "Tắt hiệu ứng âm thanh" : "Bật hiệu ứng âm thanh"}
    >
      {on ? <Volume2 size={18} /> : <VolumeX size={18} />}
    </button>
  );
}

export function Header({
  title,
  due,
  step,
  vdtv,
  saveErr,
  onRetry,
}: {
  title: string;
  due: string;
  step: number;
  vdtv: boolean;
  saveErr: boolean;
  onRetry: () => void;
}) {
  const steps = ["Học", PRACTICE_NAME, ...(vdtv ? ["VDTV"] : [])];
  return (
    <div className="mb-5 space-y-3">
      <div className="flex items-center gap-3">
        <Link
          href="/journal/missions"
          className="hw-icon-btn"
          aria-label="Về Nhiệm vụ"
        >
          <ArrowLeft size={18} />
        </Link>
        <div className="min-w-0 flex-1">
          <p
            className="text-[11px] font-semibold uppercase tracking-wider"
            style={{ color: "var(--text-muted)" }}
          >
            Bài tập từ vựng · hạn {due.slice(8, 10)}/{due.slice(5, 7)}
          </p>
          <p
            className="font-bold text-[15px] sm:text-base truncate"
            style={{ color: "var(--text-primary)" }}
          >
            {title}
          </p>
        </div>
        <SoundToggle />
      </div>
      <div className="flex items-center gap-1.5">
        {steps.map((s, i) => {
          const n = i + 1;
          const on = n === step;
          const ok = n < step;
          return (
            <div key={s} className="flex items-center gap-1.5">
              {i > 0 && (
                <span
                  className="w-4 h-px"
                  style={{ background: "var(--border)" }}
                />
              )}
              <span
                className="relative flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold"
                style={{
                  color: on ? "#fff" : ok ? GREEN : "var(--text-muted)",
                }}
              >
                {on && (
                  <motion.span
                    layoutId="hw-step"
                    className="absolute inset-0 rounded-full"
                    style={{ background: "var(--accent-primary)" }}
                    transition={{ type: "spring", stiffness: 400, damping: 32 }}
                  />
                )}
                {!on && (
                  <span
                    className="absolute inset-0 rounded-full"
                    style={{
                      background: ok
                        ? "rgba(74,124,89,.13)"
                        : "var(--bg-elevated)",
                      border: ok ? "none" : "1px solid var(--border)",
                    }}
                  />
                )}
                <span className="relative flex items-center gap-1">
                  {ok ? (
                    <Check size={12} strokeWidth={3} />
                  ) : (
                    <span className="tabular-nums">{n}</span>
                  )}
                  {s}
                </span>
              </span>
            </div>
          );
        })}
      </div>
      <AnimatePresence>
        {saveErr && (
          <motion.p
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="text-xs px-3 py-2 rounded-xl"
            style={{ background: "rgba(185,64,64,.1)", color: RED }}
          >
            Chưa lưu được tiến độ (mạng?).{" "}
            <button onClick={onRetry} className="underline font-semibold">
              Thử lại
            </button>
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Dãy biểu tượng các hoạt động: xong = ✓ xanh, đang làm = viền nổi, chưa tới = mờ. */
export function ActivityRail({
  modes,
  done,
  current,
}: {
  modes: QuizType[];
  done: (m: QuizType) => boolean;
  current: QuizType | null;
}) {
  return (
    <div className="flex items-center gap-1.5 flex-wrap">
      {modes.map((m, i) => {
        const ok = done(m);
        const on = m === current;
        return (
          <div key={m} className="flex items-center gap-1.5">
            {i > 0 && (
              <span
                className="w-3 h-0.5 rounded-full"
                style={{
                  background: ok || on ? GREEN : "var(--border)",
                  opacity: ok || on ? 0.6 : 1,
                }}
              />
            )}
            <motion.span
              title={LABEL[m]}
              className="relative w-8 h-8 rounded-full flex items-center justify-center"
              initial={false}
              animate={{ scale: on ? 1.08 : 1 }}
              style={{
                background: ok
                  ? GREEN
                  : on
                    ? "var(--bg-elevated)"
                    : "transparent",
                color: ok
                  ? "#fff"
                  : on
                    ? "var(--accent-primary)"
                    : "var(--text-muted)",
                border: ok
                  ? "none"
                  : on
                    ? "2px solid var(--accent-primary)"
                    : "1.5px dashed var(--border)",
              }}
            >
              {ok ? (
                <Check size={15} strokeWidth={3} />
              ) : (
                <ModeIcon mode={m} size={15} />
              )}
              {on && <span className="hw-ping" />}
            </motion.span>
          </div>
        );
      })}
    </div>
  );
}

/** Số chạy từ 0 tới `to`. */
export function CountUp({
  to,
  duration = 0.9,
  suffix = "",
}: {
  to: number;
  duration?: number;
  suffix?: string;
}) {
  const v = useMotionValue(0);
  const text = useTransform(v, (x) => `${Math.round(x)}${suffix}`);
  useEffect(() => {
    const c = animate(v, to, { duration, ease: [0.22, 1, 0.36, 1] });
    return () => c.stop();
  }, [to, duration, v]);
  return <motion.span className="tabular-nums">{text}</motion.span>;
}

/** Vòng % chạy dần lên. */
export function ProgressRing({
  pct,
  size = 132,
  stroke = 11,
}: {
  pct: number;
  size?: number;
  stroke?: number;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const color = pct >= 80 ? GREEN : pct >= 50 ? "var(--accent-primary)" : RED;
  return (
    <div className="relative mx-auto" style={{ width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--border)"
          strokeWidth={stroke}
        />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - pct / 100) }}
          transition={{ duration: 1, ease: [0.22, 1, 0.36, 1], delay: 0.15 }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span
          className="text-3xl font-bold"
          style={{ color: "var(--text-primary)" }}
        >
          <CountUp to={pct} suffix="%" />
        </span>
        <span
          className="text-[10px] font-semibold uppercase tracking-wider"
          style={{ color: "var(--text-muted)" }}
        >
          đúng ngay
        </span>
      </div>
    </div>
  );
}

const CONFETTI_COLORS = [
  "#C4622D",
  "#4A7C59",
  "#E3B23C",
  "#3B6EA8",
  "#B94040",
  "#8E5BB5",
];

/** Pháo giấy bằng CSS, không thư viện. `big` = nhiều hạt hơn, rơi lâu hơn. */
export function Confetti({ big = false }: { big?: boolean }) {
  const [pieces] = useState(() =>
    Array.from({ length: big ? 90 : 40 }, (_, i) => ({
      i,
      left: Math.random() * 100,
      dx: (Math.random() - 0.5) * 260,
      rot: Math.random() * 720 - 360,
      delay: Math.random() * 0.35,
      dur: (big ? 2.2 : 1.6) + Math.random() * 1.2,
      w: 6 + Math.random() * 6,
      h: 8 + Math.random() * 8,
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      round: Math.random() < 0.3,
    })),
  );
  return (
    <div className="hw-confetti" aria-hidden>
      {pieces.map((p) => (
        <span
          key={p.i}
          style={
            {
              left: `${p.left}%`,
              width: p.w,
              height: p.round ? p.w : p.h,
              borderRadius: p.round ? "50%" : 2,
              background: p.color,
              animationDelay: `${p.delay}s`,
              animationDuration: `${p.dur}s`,
              "--dx": `${p.dx}px`,
              "--rot": `${p.rot}deg`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}

/** Nút chính to, có nhịp sáng nhẹ để mời bấm. */
export function BigButton({
  children,
  onClick,
  pulse = false,
  tone = "primary",
}: {
  children: React.ReactNode;
  onClick: () => void;
  pulse?: boolean;
  tone?: "primary" | "green" | "soft";
}) {
  const bg =
    tone === "green"
      ? GREEN
      : tone === "soft"
        ? "var(--bg-elevated)"
        : "var(--accent-primary)";
  return (
    <motion.button
      type="button"
      onClick={onClick}
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.97, y: 1 }}
      className={`hw-big-btn${pulse ? " hw-pulse" : ""}`}
      style={{
        background: bg,
        color: tone === "soft" ? "var(--text-primary)" : "#fff",
        border: tone === "soft" ? "1.5px solid var(--border)" : "none",
      }}
    >
      {children}
    </motion.button>
  );
}

const CSS = `
.hw-icon-btn{width:40px;height:40px;flex-shrink:0;border-radius:12px;display:flex;align-items:center;justify-content:center;
  background:var(--bg-elevated);border:1px solid var(--border);color:var(--text-secondary);transition:transform .15s,color .15s}
.hw-icon-btn:hover{color:var(--accent-primary);transform:translateY(-1px)}
.hw-big-btn{width:100%;max-width:420px;padding:15px 20px;border-radius:16px;font-weight:700;font-size:16px;
  display:inline-flex;align-items:center;justify-content:center;gap:8px;box-shadow:0 4px 0 rgba(0,0,0,.14),0 12px 24px -14px rgba(43,33,24,.5)}
.hw-pulse{animation:hw-pulse 2.2s ease-in-out infinite}
@keyframes hw-pulse{0%,100%{box-shadow:0 4px 0 rgba(0,0,0,.14),0 0 0 0 color-mix(in srgb,var(--accent-primary) 45%,transparent)}
  50%{box-shadow:0 4px 0 rgba(0,0,0,.14),0 0 0 10px color-mix(in srgb,var(--accent-primary) 0%,transparent)}}
.hw-ping{position:absolute;inset:-2px;border-radius:9999px;border:2px solid var(--accent-primary);animation:hw-ping 1.8s cubic-bezier(0,0,.2,1) infinite}
@keyframes hw-ping{0%{transform:scale(1);opacity:.6}80%,100%{transform:scale(1.55);opacity:0}}
.hw-confetti{position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:80}
.hw-confetti span{position:absolute;top:-16px;animation-name:hw-fall;animation-timing-function:cubic-bezier(.25,.6,.4,1);animation-fill-mode:forwards;opacity:0}
@keyframes hw-fall{0%{transform:translate(0,0) rotate(0);opacity:1}85%{opacity:1}
  100%{transform:translate(var(--dx),105vh) rotate(var(--rot));opacity:0}}
.hw-kbd{display:inline-flex;align-items:center;justify-content:center;min-width:22px;height:22px;padding:0 6px;border-radius:7px;
  font-size:11px;font-weight:700;background:var(--bg-primary);border:1px solid var(--border);border-bottom-width:2px;color:var(--text-muted)}
/* Theme sổ tay vuông góc: theo đúng kiểu của theme. */
.theme-journal .hw-icon-btn,.theme-journal .hw-big-btn{border-radius:0}
@media (prefers-reduced-motion: reduce){
  .hw-pulse,.hw-ping{animation:none}
  .hw-confetti{display:none}
}
`;
