"use client";

/**
 * Mảnh giao diện dùng chung của trang bài tập từ vựng.
 *
 * Kiểu: bo tròn mềm (thẻ 28px, ô 20px, nút viên thuốc), nút 3D lún khi bấm,
 * mỗi dạng hoạt động một màu, gradient nhẹ, ít chữ. Màu nền/chữ vẫn lấy từ
 * biến của theme nên chạy với mọi theme (kể cả tối). Animation tự tắt khi
 * máy bật giảm chuyển động.
 */

import { useEffect, useState } from "react";
import Link from "next/link";
import { animate, motion, useMotionValue, useTransform, AnimatePresence } from "framer-motion";
import { ArrowLeft, Check, Eye, Flame, Headphones, Image as ImageIcon, Keyboard, PenLine, Volume2, VolumeX, X, Gamepad2 } from "lucide-react";
import { setSoundOn, useSoundOn } from "@/lib/vocab/sfx";
import { QUIZ_TYPES, type QuizType } from "@/lib/vocab/quiz";
import { PRACTICE_NAME } from "@/lib/vocab/hw-pack";

export const GREEN = "#22A06B";
export const GREEN_DARK = "#15784F";
export const RED = "#E5484D";
export const RED_DARK = "#B4232A";
export const LABEL: Record<string, string> = {
  ...Object.fromEntries(QUIZ_TYPES.map((t) => [t.id, t.nhan])),
  // Game trong gói "Giao ôn tập" (lib/vocab/review-run.ts)
  "game-match": "Ghép cặp tốc độ",
  "game-rain": "Mưa từ",
};
export const SHADOW = "0 1px 0 rgba(43,33,24,.04), 0 12px 32px -18px rgba(43,33,24,.4)";

/** Màu theo nhóm dạng: nhìn / nghe / gõ / hình / điền. */
const MAU = {
  nhin: { c: "#3B82F6", d: "#1D4ED8" },
  nghe: { c: "#8B5CF6", d: "#6D28D9" },
  go: { c: "#F97316", d: "#C2410C" },
  hinh: { c: "#14B8A6", d: "#0F766E" },
  dien: { c: "#EC4899", d: "#BE185D" },
  game: { c: "#EAB308", d: "#A16207" },
};
export function modeColor(mode: string): { c: string; d: string } {
  if (mode.startsWith("game-")) return MAU.game;
  if (mode.endsWith("-typing")) return MAU.go;
  if (mode.startsWith("listen-")) return MAU.nghe;
  if (mode.includes("image")) return MAU.hinh;
  if (mode.startsWith("cloze-") || mode.startsWith("wordform-")) return MAU.dien;
  return MAU.nhin;
}

export function ModeIcon({ mode, size = 16 }: { mode: string; size?: number }) {
  if (mode.startsWith("game-")) return <Gamepad2 size={size} />;
  if (mode.endsWith("-typing")) return <Keyboard size={size} />;
  if (mode.startsWith("listen-")) return <Headphones size={size} />;
  if (mode.includes("image")) return <ImageIcon size={size} />;
  if (mode.startsWith("cloze-") || mode.startsWith("wordform-")) return <PenLine size={size} />;
  return <Eye size={size} />;
}

export function Wrap({ children }: { children: React.ReactNode }) {
  return (
    <div className="py-2 mx-auto w-full" style={{ maxWidth: 680 }}>
      <style>{CSS}</style>
      {children}
    </div>
  );
}

/** Chỉ nạp CSS của bộ giao diện (khi không dùng <Wrap>). */
export function KitStyle() {
  return <style>{CSS}</style>;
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

function SaveErr({ show, onRetry }: { show: boolean; onRetry: () => void }) {
  return (
    <AnimatePresence>
      {show && (
        <motion.p
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          className="text-xs px-3 py-2 rounded-2xl mt-2"
          style={{ background: "rgba(229,72,77,.1)", color: RED_DARK }}
        >
          Chưa lưu được tiến độ.{" "}
          <button onClick={onRetry} className="underline font-semibold">
            Thử lại
          </button>
        </motion.p>
      )}
    </AnimatePresence>
  );
}

/** Đầu trang ở bước Học / Hoàn thành: nút về, tên bộ, các bước. */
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
    <div className="mb-5">
      <div className="flex items-center gap-3">
        <Link href="/journal/vocab" className="hw-icon-btn" aria-label="Về Nhiệm vụ">
          <ArrowLeft size={18} />
        </Link>
        <div className="min-w-0 flex-1">
          <p className="font-bold text-[15px] sm:text-base truncate" style={{ color: "var(--text-primary)" }}>
            {title}
          </p>
          <p className="text-[11px] font-semibold" style={{ color: "var(--text-muted)" }}>
            Hạn {due.slice(8, 10)}/{due.slice(5, 7)}
          </p>
        </div>
        <SoundToggle />
      </div>
      <div className="flex items-center gap-1.5 mt-3">
        {steps.map((s, i) => {
          const n = i + 1;
          const on = n === step;
          const ok = n < step;
          return (
            <div key={s} className="flex items-center gap-1.5">
              {i > 0 && <span className="w-3 h-0.5 rounded-full" style={{ background: ok ? GREEN : "var(--border)" }} />}
              <span
                className="flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold"
                style={{
                  background: on
                    ? "linear-gradient(135deg, var(--accent-primary), color-mix(in srgb, var(--accent-primary) 65%, #F59E0B))"
                    : ok
                      ? "rgba(34,160,107,.14)"
                      : "var(--bg-elevated)",
                  color: on ? "#fff" : ok ? GREEN_DARK : "var(--text-muted)",
                  border: on || ok ? "none" : "1px solid var(--border)",
                }}
              >
                {ok && <Check size={12} strokeWidth={3} />}
                {s}
              </span>
            </div>
          );
        })}
      </div>
      <SaveErr show={saveErr} onRetry={onRetry} />
    </div>
  );
}

/**
 * Thanh trên cùng ở màn tập trung: ✕, tiến độ gradient, đếm, chuỗi, âm thanh.
 * `exit` = đường dẫn hoặc hàm thoát. `extra` = ô thêm trước chuỗi (vd đồng hồ).
 */
export function FocusBar({
  pct,
  color,
  count,
  streak,
  extra,
  exit = "/journal/vocab",
  saveErr = false,
  onRetry,
}: {
  pct: number;
  color: { c: string; d: string };
  count?: string;
  streak?: number;
  extra?: React.ReactNode;
  exit?: string | (() => void);
  saveErr?: boolean;
  onRetry?: () => void;
}) {
  return (
    <div className="mb-4">
      <div className="flex items-center gap-2.5">
        {typeof exit === "string" ? (
          <Link href={exit} className="hw-icon-btn" aria-label="Thoát (tiến độ đã lưu)" title="Thoát — tiến độ đã lưu">
            <X size={20} />
          </Link>
        ) : (
          <button type="button" onClick={exit} className="hw-icon-btn" aria-label="Thoát" title="Thoát">
            <X size={20} />
          </button>
        )}
        <div className="relative flex-1 h-4 rounded-full overflow-hidden" style={{ background: "var(--border)" }}>
          <motion.div
            className="absolute inset-y-0 left-0 rounded-full"
            initial={false}
            animate={{ width: `${Math.max(4, Math.min(100, pct))}%` }}
            transition={{ type: "spring", stiffness: 120, damping: 22 }}
            style={{ background: `linear-gradient(90deg, ${color.c}, ${GREEN})` }}
          >
            <span className="absolute inset-x-2 top-[3px] h-1 rounded-full" style={{ background: "rgba(255,255,255,.4)" }} />
          </motion.div>
        </div>
        {count && (
          <span className="text-xs font-bold tabular-nums" style={{ color: "var(--text-muted)" }}>
            {count}
          </span>
        )}
        {extra}
        {streak !== undefined && <StreakBadge n={streak} />}
        <SoundToggle />
      </div>
      {onRetry && <SaveErr show={saveErr} onRetry={onRetry} />}
    </div>
  );
}

/** Ô đồng hồ đếm ngược nhỏ, đỏ dần khi gần hết. */
export function TimerChip({ s, warn = 10 }: { s: number; warn?: number }) {
  const low = s <= warn;
  return (
    <motion.span
      key={low ? s : "t"}
      initial={low ? { scale: 1.2 } : false}
      animate={{ scale: 1 }}
      className="flex items-center px-3 h-10 rounded-full text-sm font-extrabold tabular-nums"
      style={{
        background: low ? `linear-gradient(135deg, ${RED}, ${RED_DARK})` : "var(--bg-elevated)",
        color: low ? "#fff" : "var(--text-secondary)",
        border: low ? "none" : "1px solid var(--border)",
      }}
    >
      {s}s
    </motion.span>
  );
}

export function StreakBadge({ n }: { n: number }) {
  const hot = n >= 3;
  return (
    <motion.span
      key={n}
      initial={{ scale: n > 0 ? 1.35 : 1 }}
      animate={{ scale: 1 }}
      transition={{ type: "spring", stiffness: 500, damping: 15 }}
      className="flex items-center gap-0.5 px-2.5 h-10 rounded-full text-sm font-extrabold tabular-nums"
      title="Chuỗi đúng liên tiếp"
      style={{
        background: hot ? "linear-gradient(135deg,#FDBA74,#F97316)" : "var(--bg-elevated)",
        color: hot ? "#fff" : "var(--text-muted)",
        border: hot ? "none" : "1px solid var(--border)",
      }}
    >
      <Flame size={16} fill={hot ? "#FFF7ED" : "none"} strokeWidth={hot ? 1.5 : 2} />
      {n}
    </motion.span>
  );
}

/** Dãy biểu tượng hoạt động, mỗi dạng một màu: xong = ✓, đang làm = sáng + nhịp. */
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
    <div className="flex items-center justify-center gap-1.5 flex-wrap">
      {modes.map((m, i) => {
        const ok = done(m);
        const on = m === current;
        const col = modeColor(m);
        return (
          <div key={m} className="flex items-center gap-1.5">
            {i > 0 && (
              <span className="w-3 h-1 rounded-full" style={{ background: ok ? col.c : "var(--border)", opacity: ok ? 0.5 : 1 }} />
            )}
            <motion.span
              title={LABEL[m]}
              className="relative w-8 h-8 rounded-full flex items-center justify-center"
              initial={false}
              animate={{ scale: on ? 1.12 : 1 }}
              style={{
                background: ok || on ? `linear-gradient(135deg, ${col.c}, ${col.d})` : "transparent",
                color: ok || on ? "#fff" : col.c,
                border: ok || on ? "none" : `2px dashed color-mix(in srgb, ${col.c} 45%, transparent)`,
                opacity: ok && !on ? 0.75 : 1,
              }}
            >
              {ok ? <Check size={15} strokeWidth={3} /> : <ModeIcon mode={m} size={15} />}
              {on && <span className="hw-ping" style={{ borderColor: col.c }} />}
            </motion.span>
          </div>
        );
      })}
    </div>
  );
}

/** Số chạy từ 0 tới `to`. */
export function CountUp({ to, duration = 0.9, suffix = "" }: { to: number; duration?: number; suffix?: string }) {
  const v = useMotionValue(0);
  const text = useTransform(v, (x) => `${Math.round(x)}${suffix}`);
  useEffect(() => {
    const c = animate(v, to, { duration, ease: [0.22, 1, 0.36, 1] });
    return () => c.stop();
  }, [to, duration, v]);
  return <motion.span className="tabular-nums">{text}</motion.span>;
}

/** Vòng % chạy dần lên, màu gradient theo dạng. */
export function ProgressRing({
  pct,
  color,
  size = 140,
  stroke = 14,
}: {
  pct: number;
  color: { c: string; d: string };
  size?: number;
  stroke?: number;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const id = `ring-${color.c.slice(1)}`;
  return (
    <div className="relative mx-auto" style={{ width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={color.c} />
            <stop offset="100%" stopColor={GREEN} />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--border)" strokeWidth={stroke} />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={`url(#${id})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - pct / 100) }}
          transition={{ duration: 1, ease: [0.22, 1, 0.36, 1], delay: 0.15 }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <span className="text-4xl font-extrabold" style={{ color: "var(--text-primary)" }}>
          <CountUp to={pct} suffix="%" />
        </span>
      </div>
    </div>
  );
}

const CONFETTI_COLORS = ["#3B82F6", "#22C55E", "#FACC15", "#EC4899", "#8B5CF6", "#F97316", "#14B8A6"];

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
              borderRadius: p.round ? "50%" : 3,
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

/**
 * Nút chính dạng viên thuốc, nổi 3D (lún khi bấm), gradient.
 * `color` = cặp màu {c, d}; bỏ trống = màu chủ đạo của theme.
 */
export function BigButton({
  children,
  onClick,
  pulse = false,
  color,
  soft = false,
  disabled = false,
  autoFocus = false,
  full = false,
}: {
  children: React.ReactNode;
  onClick: () => void;
  pulse?: boolean;
  color?: { c: string; d: string };
  soft?: boolean;
  disabled?: boolean;
  autoFocus?: boolean;
  full?: boolean;
}) {
  const c = color?.c ?? "var(--accent-primary)";
  const d = color?.d ?? "color-mix(in srgb, var(--accent-primary) 70%, #000)";
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      autoFocus={autoFocus}
      className={`hw-big-btn hw-3d${pulse ? " hw-pulse" : ""}`}
      style={
        {
          maxWidth: full ? "none" : 420,
          background: soft
            ? "var(--bg-elevated)"
            : color
              ? `linear-gradient(135deg, color-mix(in srgb, ${c} 78%, #fff), ${c})`
              : `linear-gradient(135deg, ${c}, color-mix(in srgb, ${c} 70%, #F59E0B))`,
          color: soft ? "var(--text-primary)" : "#fff",
          border: soft ? "2px solid var(--border)" : "none",
          "--edge": soft ? "var(--border)" : d,
          opacity: disabled ? 0.45 : 1,
        } as React.CSSProperties
      }
    >
      {children}
    </button>
  );
}

const CSS = `
.hw-icon-btn{width:40px;height:40px;flex-shrink:0;border-radius:9999px;display:flex;align-items:center;justify-content:center;
  background:var(--bg-elevated);border:1px solid var(--border);color:var(--text-secondary);transition:transform .15s,color .15s}
.hw-icon-btn:hover{color:var(--accent-primary);transform:translateY(-1px)}
.hw-3d{position:relative;top:0;box-shadow:0 4px 0 var(--edge, var(--border));transition:top .08s,box-shadow .08s,background .2s,border-color .2s,opacity .2s}
.hw-3d.hw-3d.hw-3d:not(:disabled):active{top:3px;box-shadow:0 1px 0 var(--edge, var(--border))}
@media (hover:hover){.hw-opt:not(:disabled):hover{border-color:var(--key)!important;top:-2px;box-shadow:0 6px 0 color-mix(in srgb,var(--key) 55%,var(--border))}}
.hw-big-btn{width:100%;padding:15px 22px;border-radius:9999px;font-weight:800;font-size:16px;letter-spacing:.01em;
  display:inline-flex;align-items:center;justify-content:center;gap:8px}
.hw-pulse{animation:hw-pulse 2.2s ease-in-out infinite}
@keyframes hw-pulse{0%,100%{filter:brightness(1)}50%{filter:brightness(1.08)}}
.hw-ping{position:absolute;inset:-3px;border-radius:9999px;border:2px solid var(--accent-primary);animation:hw-ping 1.8s cubic-bezier(0,0,.2,1) infinite}
@keyframes hw-ping{0%{transform:scale(1);opacity:.6}80%,100%{transform:scale(1.5);opacity:0}}
.hw-confetti{position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:90}
.hw-confetti span{position:absolute;top:-16px;animation-name:hw-fall;animation-timing-function:cubic-bezier(.25,.6,.4,1);animation-fill-mode:forwards;opacity:0}
@keyframes hw-fall{0%{transform:translate(0,0) rotate(0);opacity:1}85%{opacity:1}
  100%{transform:translate(var(--dx),105vh) rotate(var(--rot));opacity:0}}
.hw-kbd{display:inline-flex;align-items:center;justify-content:center;min-width:22px;height:22px;padding:0 6px;border-radius:8px;
  font-size:11px;font-weight:700;background:var(--bg-primary);border:1px solid var(--border);border-bottom-width:2px;color:var(--text-muted)}
.hw-focus{position:fixed;inset:0;z-index:70;overflow-y:auto;overscroll-behavior:contain;background:var(--bg-primary)}
@media (prefers-reduced-motion: reduce){
  .hw-pulse,.hw-ping{animation:none}
  .hw-confetti{display:none}
}
`;

/**
 * Ảnh minh hoạ của thẻ: khung 4:3 bo góc, ảnh cắt vừa khung (ảnh từ nhiều
 * nguồn có tỉ lệ khác nhau). Link hỏng thì tự ẩn, thẻ trông như không có ảnh.
 */
export function CardImage({ src, width = 200, radius = 16, className = "" }: { src: string; width?: number | string; radius?: number; className?: string }) {
  const [hong, setHong] = useState(false);
  if (hong) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      loading="lazy"
      onError={() => setHong(true)}
      className={className}
      style={{ width, maxWidth: "100%", aspectRatio: "4 / 3", objectFit: "cover", borderRadius: radius, background: "var(--bg-secondary)" }}
    />
  );
}
