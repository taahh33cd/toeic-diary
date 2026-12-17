"use client";

/**
 * Mảnh trả lời dùng chung cho Luyện nhớ, phiên ôn và quiz bộ thẻ:
 * nút nghe lớn, ô đáp án 3D, ô gõ từng chữ, tấm phản hồi dính đáy.
 */

import { useEffect, useMemo, useRef, useState } from "react";
import { motion, useAnimationControls } from "framer-motion";
import { ArrowRight, Check, RotateCcw, Volume2, X } from "lucide-react";
import { BigButton, GREEN, GREEN_DARK, RED, RED_DARK } from "./ui";

export type Mau = { c: string; d: string };

/** Chữ cái / số — các ký tự khác (dấu cách, gạch nối, ') tự điền khi gõ. */
export const LA_CHU = /[\p{L}\p{N}]/u;

const RUNG = { x: [0, -10, 9, -7, 5, -2, 0], transition: { duration: 0.45 } };

// ─── Nút nghe ─────────────────────────────────────────────────────────────────

export function ListenButton({ onPlay, color, size = 112 }: { onPlay: () => void; color: Mau; size?: number }) {
  const [ripple, setRipple] = useState(1);
  return (
    <div className="flex justify-center py-4">
      <motion.button
        type="button"
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.92 }}
        onClick={() => {
          setRipple((r) => r + 1);
          onPlay();
        }}
        aria-label="Nghe lại"
        className="relative rounded-full flex items-center justify-center"
        style={{
          width: size,
          height: size,
          background: `linear-gradient(135deg, ${color.c}, ${color.d})`,
          color: "#fff",
          boxShadow: `0 6px 0 ${color.d}, 0 18px 34px -14px ${color.c}`,
        }}
      >
        {[0, 1].map((i) => (
          <motion.span
            key={`${ripple}-${i}`}
            className="absolute inset-0 rounded-full pointer-events-none"
            style={{ border: `3px solid ${color.c}` }}
            initial={{ scale: 1, opacity: 0.6 }}
            animate={{ scale: 1.7, opacity: 0 }}
            transition={{ duration: 1.1, delay: i * 0.3, ease: "easeOut" }}
          />
        ))}
        <Volume2 size={Math.round(size * 0.41)} />
      </motion.button>
    </div>
  );
}

// ─── Ô đáp án ─────────────────────────────────────────────────────────────────

/**
 * Ô đáp án nổi 3D, phím số theo màu dạng câu.
 * `state`: idle · chosen (đã chọn, chưa chấm — chế độ thi) · right (đáp án đúng, sau khi chọn)
 * · wrong (ô HV chọn sai) · dim (ô khác).
 */
export function OptionTile({
  n,
  label,
  imageUrl,
  state,
  picked = false,
  color,
  serif = false,
  onPick,
}: {
  n: number;
  label: React.ReactNode;
  imageUrl?: string | null;
  state: "idle" | "chosen" | "right" | "wrong" | "dim";
  /** Ô này chính là ô HV vừa chọn */
  picked?: boolean;
  color: Mau;
  serif?: boolean;
  onPick: () => void;
}) {
  const ctl = useAnimationControls();
  useEffect(() => {
    if (state === "wrong") void ctl.start(RUNG);
    else if (state === "right" && picked) void ctl.start({ scale: [1, 1.05, 1], transition: { duration: 0.35 } });
    else if (state === "right") void ctl.start({ scale: [1, 1.03, 1], transition: { duration: 0.4, delay: 0.25 } });
  }, [state, picked, ctl]);

  const right = state === "right";
  const wrong = state === "wrong";
  const chosen = state === "chosen";
  return (
    <motion.div animate={ctl}>
      <button
        type="button"
        onClick={onPick}
        disabled={state !== "idle" && state !== "chosen"}
        className="hw-3d hw-opt w-full flex items-center gap-3 px-3.5 py-3.5 text-[15px] font-semibold text-left"
        style={
          {
            borderRadius: 20,
            background: right
              ? "color-mix(in srgb, #22A06B 16%, var(--bg-elevated))"
              : wrong
                ? "color-mix(in srgb, #E5484D 14%, var(--bg-elevated))"
                : chosen
                  ? `color-mix(in srgb, ${color.c} 12%, var(--bg-elevated))`
                  : "var(--bg-elevated)",
            border: `2px solid ${right ? GREEN : wrong ? RED : chosen ? color.c : "var(--border)"}`,
            "--edge": right ? GREEN_DARK : wrong ? RED_DARK : chosen ? color.d : "var(--border)",
            "--key": color.c,
            color: "var(--text-primary)",
            opacity: state === "dim" ? 0.4 : 1,
            minHeight: 62,
            fontFamily: serif ? "Lora, serif" : undefined,
          } as React.CSSProperties
        }
      >
        <span
          className="shrink-0 w-8 h-8 rounded-xl flex items-center justify-center text-sm font-extrabold"
          style={{
            background: right ? GREEN : wrong ? RED : chosen ? `linear-gradient(135deg, ${color.c}, ${color.d})` : `color-mix(in srgb, ${color.c} 14%, var(--bg-elevated))`,
            color: right || wrong || chosen ? "#fff" : color.d,
            fontFamily: "var(--font-sans, inherit)",
          }}
        >
          {right ? <Check size={17} strokeWidth={3} /> : wrong ? <X size={17} strokeWidth={3} /> : n + 1}
        </span>
        {imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={imageUrl}
            alt=""
            loading="lazy"
            className="flex-1 min-w-0 w-full"
            style={{ aspectRatio: "4 / 3", objectFit: "cover", borderRadius: 14, background: "var(--bg-secondary)" }}
            onError={(e) => {
              e.currentTarget.style.visibility = "hidden";
            }}
          />
        ) : (
          <span className="flex-1 min-w-0">{label}</span>
        )}
      </button>
    </motion.div>
  );
}

/** Trạng thái hiển thị của ô thứ i, từ ô đúng và ô đã chọn. */
export function optState(i: number, right: number, chon: number | null): "idle" | "right" | "wrong" | "dim" {
  if (chon === null) return "idle";
  if (i === right) return "right";
  if (i === chon) return "wrong";
  return "dim";
}

// ─── Gõ từ: mỗi chữ một ô ─────────────────────────────────────────────────────

/** Ghép chữ HV gõ vào khuôn đáp án (dấu cách, gạch nối… tự điền). */
export function dienKhuon(answer: string, letters: string): string {
  let i = 0;
  return [...answer.trim()].map((ch) => (LA_CHU.test(ch) ? (letters[i++] ?? "") : ch)).join("");
}

export function TypeSlots({
  answer,
  chon,
  color,
  onSubmit,
  secondary,
}: {
  answer: string;
  chon: { ok: boolean; given?: string } | null;
  color: Mau;
  onSubmit: (value: string) => void;
  /** Nút phụ cạnh "Kiểm tra" (vd "Không biết") */
  secondary?: React.ReactNode;
}) {
  const mau = useMemo(() => [...answer.trim()], [answer]);
  const soChu = mau.filter((ch) => LA_CHU.test(ch)).length;
  const [chu, setChu] = useState("");
  const [focus, setFocus] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const ctl = useAnimationControls();

  useEffect(() => {
    input.current?.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    if (chon && !chon.ok) void ctl.start(RUNG);
  }, [chon, ctl]);

  function nop() {
    if (!chu || chon) return;
    onSubmit(dienKhuon(answer, chu));
  }

  // Nhóm theo từ để xuống dòng đúng chỗ dấu cách.
  const nhom: { ch: string; li: number | null }[][] = [[]];
  let li = 0;
  for (const ch of mau) {
    if (ch === " ") {
      nhom.push([]);
      continue;
    }
    nhom[nhom.length - 1].push({ ch, li: LA_CHU.test(ch) ? li++ : null });
  }
  const dai = Math.max(...nhom.map((g) => g.length));
  const size = dai > 13 ? 24 : dai > 10 ? 28 : dai > 8 ? 32 : 40;
  const sai = !!chon && !chon.ok;
  const dapChu = mau.filter((ch) => LA_CHU.test(ch));
  const given = chon?.given ? [...chon.given].filter((ch) => LA_CHU.test(ch)).join("") : chu;

  return (
    <div className="space-y-4">
      <motion.div animate={ctl} className="relative" onClick={() => input.current?.focus()}>
        <div className="flex flex-wrap justify-center gap-x-4 gap-y-2 py-1">
          {nhom.map((g, gi) => (
            <div key={gi} className="flex gap-1.5">
              {g.map(({ ch, li }, i) => {
                if (li === null) {
                  return (
                    <span key={i} className="flex items-end justify-center font-bold" style={{ width: size * 0.45, height: size + 10, color: "var(--text-muted)" }}>
                      {ch}
                    </span>
                  );
                }
                const val = (chon ? given : chu)[li] ?? "";
                const cur = focus && !chon && li === Math.min(chu.length, soChu - 1);
                const lech = sai && val.toLowerCase() !== dapChu[li].toLowerCase();
                const vien = chon?.ok ? GREEN : lech ? RED : sai ? GREEN : cur || val ? color.c : "var(--border)";
                return (
                  <motion.span
                    key={i}
                    initial={false}
                    animate={{ y: val && !chon ? [0, -4, 0] : 0, scale: cur ? 1.06 : 1 }}
                    transition={{ duration: 0.18 }}
                    className="flex items-center justify-center font-extrabold uppercase"
                    style={{
                      width: size,
                      height: size + 10,
                      fontSize: size * 0.5,
                      borderRadius: Math.round(size * 0.32),
                      background: chon?.ok
                        ? "color-mix(in srgb, #22A06B 16%, var(--bg-elevated))"
                        : lech
                          ? "color-mix(in srgb, #E5484D 14%, var(--bg-elevated))"
                          : val
                            ? `color-mix(in srgb, ${color.c} 10%, var(--bg-elevated))`
                            : "var(--bg-elevated)",
                      border: `2px solid ${vien}`,
                      boxShadow: `0 3px 0 ${chon?.ok ? GREEN_DARK : lech ? RED_DARK : val || cur ? color.d : "var(--border)"}`,
                      color: lech ? RED_DARK : "var(--text-primary)",
                    }}
                  >
                    {val}
                  </motion.span>
                );
              })}
            </div>
          ))}
        </div>
        <input
          ref={input}
          value={chu}
          onChange={(e) => {
            if (!chon) setChu([...e.target.value].filter((ch) => LA_CHU.test(ch)).slice(0, soChu).join(""));
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !chon) {
              e.preventDefault();
              e.stopPropagation();
              nop();
            }
          }}
          onFocus={() => setFocus(true)}
          onBlur={() => setFocus(false)}
          readOnly={!!chon}
          aria-label="Gõ từ tiếng Anh"
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          className="absolute inset-0 w-full h-full opacity-0 cursor-text"
          style={{ fontSize: 16 }}
        />
      </motion.div>
      {!chon && (
        <div className="flex justify-center gap-2.5">
          {secondary}
          <BigButton onClick={nop} disabled={!chu} color={color}>
            <Check size={18} strokeWidth={3} /> Kiểm tra
          </BigButton>
        </div>
      )}
    </div>
  );
}

/** Đáp án, chữ khác với chữ HV gõ thì gạch chân đỏ. */
export function DiffWord({ word, given }: { word: string; given?: string }) {
  if (!given) return <>{word}</>;
  const typed = [...given].filter((x) => LA_CHU.test(x));
  const chars = [...word];
  return (
    <>
      {chars.map((ch, i) => {
        const k = chars.slice(0, i).filter((x) => LA_CHU.test(x)).length;
        const lech = LA_CHU.test(ch) && (typed[k] ?? "").toLowerCase() !== ch.toLowerCase();
        return (
          <span key={i} style={lech ? { color: RED_DARK, textDecoration: "underline", textDecorationThickness: 2 } : undefined}>
            {ch}
          </span>
        );
      })}
    </>
  );
}

// ─── Tấm phản hồi dính đáy ────────────────────────────────────────────────────

export function FeedbackSheet({
  ok,
  title,
  retry = !ok,
  word,
  given,
  ipa,
  nghia,
  autoMs,
  nextDisabled = false,
  children,
  onNext,
  onListen,
}: {
  ok: boolean;
  /** Thay "Chính xác!" / "Chưa đúng" */
  title?: string;
  /** Hiện biểu tượng "sẽ hỏi lại" */
  retry?: boolean;
  word: string;
  /** Chữ HV gõ (dạng gõ, khi sai) — tô đỏ chỗ khác đáp án. */
  given?: string;
  ipa?: string | null;
  nghia?: string | null;
  /** Đúng thì tự sang câu sau sau chừng này ms (vạch chạy ngắn dần) */
  autoMs?: number;
  nextDisabled?: boolean;
  /** Nội dung thêm trên nút (vd ô gõ lại) */
  children?: React.ReactNode;
  onNext: () => void;
  onListen?: () => void;
}) {
  const c = ok ? GREEN : RED;
  const d = ok ? GREEN_DARK : RED_DARK;
  return (
    <motion.div
      initial={{ y: "110%" }}
      animate={{ y: 0 }}
      exit={{ y: "110%" }}
      transition={{ type: "spring", stiffness: 420, damping: 36 }}
      className="fixed inset-x-0 bottom-0 z-[75]"
      style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
    >
      <div
        className="mx-auto relative overflow-hidden"
        style={{
          maxWidth: 720,
          borderRadius: "28px 28px 0 0",
          background: `linear-gradient(180deg, color-mix(in srgb, ${c} 18%, var(--bg-elevated)), color-mix(in srgb, ${c} 8%, var(--bg-elevated)))`,
          borderTop: `3px solid ${c}`,
          boxShadow: "0 -12px 40px -16px rgba(0,0,0,.35)",
        }}
      >
        {ok && autoMs && (
          <motion.span
            className="absolute left-0 top-0 h-1"
            style={{ background: c }}
            initial={{ width: "100%" }}
            animate={{ width: "0%" }}
            transition={{ duration: autoMs / 1000, ease: "linear" }}
          />
        )}
        <div className="px-5 pt-4 pb-5 space-y-3">
          <div className="flex items-center gap-3">
            <motion.span
              initial={{ scale: 0, rotate: -45 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: "spring", stiffness: 600, damping: 16, delay: 0.05 }}
              className="shrink-0 w-11 h-11 rounded-full flex items-center justify-center"
              style={{ background: `linear-gradient(135deg, ${c}, ${d})`, color: "#fff" }}
            >
              {ok ? <Check size={24} strokeWidth={3} /> : <X size={24} strokeWidth={3} />}
            </motion.span>
            <div className="min-w-0 flex-1">
              <p className="font-extrabold text-lg leading-tight flex items-center gap-1.5" style={{ color: d }}>
                {title ?? (ok ? "Chính xác!" : "Chưa đúng")}
                {retry && <RotateCcw size={15} aria-label="sẽ hỏi lại" />}
              </p>
              <p className="text-[15px] mt-0.5 leading-snug" style={{ color: "var(--text-primary)" }}>
                <b>
                  <DiffWord word={word} given={given} />
                </b>
                {ipa && (
                  <span className="font-mono text-xs ml-1.5" style={{ color: "var(--text-muted)" }}>
                    {ipa}
                  </span>
                )}
                {nghia && <span style={{ color: "var(--text-secondary)" }}> · {nghia}</span>}
              </p>
            </div>
            {onListen && (
              <button
                type="button"
                onClick={onListen}
                aria-label={`Nghe ${word}`}
                className="shrink-0 w-10 h-10 rounded-full flex items-center justify-center"
                style={{ background: "var(--bg-elevated)", color: d, border: `1.5px solid color-mix(in srgb, ${c} 40%, transparent)` }}
              >
                <Volume2 size={18} />
              </button>
            )}
          </div>
          {children}
          <BigButton onClick={onNext} color={{ c, d }} autoFocus={!ok && !children} disabled={nextDisabled} full>
            Tiếp tục <ArrowRight size={18} />
            <kbd className="hidden sm:inline-flex hw-kbd" style={{ background: "rgba(255,255,255,.2)", color: "#fff", borderColor: "rgba(255,255,255,.35)" }}>
              Enter
            </kbd>
          </BigButton>
        </div>
      </div>
    </motion.div>
  );
}
