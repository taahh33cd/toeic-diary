"use client";

/**
 * Luyện nhớ — một hoạt động. Hỏi đủ mọi từ ra được dạng này; sai thì đưa từ
 * về cuối hàng hỏi lại tới khi đúng. Chỉ phần hình/hiệu ứng ở đây là mới,
 * luật chấm và hàng đợi giữ như cũ.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useAnimationControls } from "framer-motion";
import { ArrowRight, Check, RotateCcw, Volume2, X } from "lucide-react";
import { playWord } from "@/lib/vocab/audio";
import { sfx } from "@/lib/vocab/sfx";
import { O_TRONG } from "@/lib/vocab/cloze";
import { cauChoThe, chamGo, laDangGo, laDienTu, type CauHoi, type QuizType } from "@/lib/vocab/quiz";
import type { CardRow, WordFormRow } from "@/lib/vocab/client";
import type { ModeState } from "@/lib/vocab/hw-pack";
import { BigButton, GREEN, GREEN_DARK, KEY_COLORS, ModeIcon, RED, RED_DARK, SHADOW, modeColor } from "./ui";

export function tron<T>(a: T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

function yeuCau(mode: QuizType): string {
  if (mode.endsWith("-typing")) return "Gõ từ";
  if (mode.endsWith("-meaning")) return "Chọn nghĩa";
  if (mode.endsWith("-image")) return "Chọn hình";
  return "Chọn từ";
}

const LA_CHU = /[\p{L}\p{N}]/u;

export default function PracticeRunner({
  mode,
  index,
  total,
  cards,
  forms,
  initial,
  streak,
  top,
  onAnswer,
  onDone,
}: {
  mode: QuizType;
  index: number;
  total: number;
  cards: CardRow[];
  forms: WordFormRow[];
  initial: ModeState | undefined;
  streak: number;
  /** Thanh trên cùng (tiến độ, chuỗi…) — nơi dùng dựng, ở đây chỉ báo số. */
  top: (pct: number, count: string) => React.ReactNode;
  onAnswer: (wordKey: string, correct: boolean, ms: ModeState) => void;
  onDone: (ms: ModeState) => void;
}) {
  /** Từ ra được câu dạng này — thẻ thiếu ảnh/ví dụ thì bỏ qua ở dạng đó. */
  const eligible = useMemo(
    () =>
      cards
        .filter((c) => cauChoThe(c, mode, cards, forms) !== null)
        .map((c) => c.wordKey),
    [cards, forms, mode],
  );
  const [ms, setMs] = useState<ModeState>(
    () => initial ?? { first: {}, cleared: [], done: false },
  );
  const [queue, setQueue] = useState<string[]>(() => {
    const cleared = new Set(initial?.cleared ?? []);
    return tron(
      cards
        .filter(
          (c) =>
            cauChoThe(c, mode, cards, forms) !== null &&
            !cleared.has(c.wordKey),
        )
        .map((c) => c.wordKey),
    );
  });
  const taoCau = useCallback(
    (k: string | undefined): CauHoi | null => {
      const c = k ? cards.find((x) => x.wordKey === k) : undefined;
      return c ? cauChoThe(c, mode, cards, forms) : null;
    },
    [cards, forms, mode],
  );
  const [cau, setCau] = useState<CauHoi | null>(() => taoCau(queue[0]));
  /** Số câu đã hiện — làm key cho hiệu ứng trượt (cùng một từ hỏi lại vẫn trượt). */
  const [luot, setLuot] = useState(0);
  const [chon, setChon] = useState<{
    id: string;
    ok: boolean;
    given?: string;
  } | null>(null);
  const chonRef = useRef(chon);
  /** Lúc vừa trả lời — Enter dùng để nộp thì không tính luôn là "Tiếp tục". */
  const luc = useRef(0);
  const auto = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const daXong = useRef(false);

  const xong = useCallback(
    (s: ModeState) => {
      if (daXong.current) return;
      daXong.current = true;
      onDone(s);
    },
    [onDone],
  );

  // Bộ không có từ nào ra được dạng này → coi như xong luôn.
  useEffect(() => {
    if (queue.length === 0 && !cau) xong(ms);
  }, [queue.length, cau, ms, xong]);

  const card = cau ? cards.find((x) => x.wordKey === cau.wordKey) : undefined;
  const nghe = useCallback(() => {
    if (cau) void playWord(cau.word, card?.audioUrl ?? undefined);
  }, [cau, card]);

  // Dạng nghe: tự đọc khi câu hiện ra.
  useEffect(() => {
    if (cau?.de.nghe) nghe();
  }, [cau, nghe]);

  useEffect(() => () => clearTimeout(auto.current), []);

  function traLoi(ok: boolean, id: string, given?: string) {
    if (!cau || chonRef.current) return;
    const k = cau.wordKey;
    const c = { id, ok, given };
    chonRef.current = c;
    luc.current = Date.now();
    setChon(c);
    const next: ModeState = {
      first: k in ms.first ? ms.first : { ...ms.first, [k]: ok },
      cleared: ok ? [...ms.cleared.filter((x) => x !== k), k] : ms.cleared,
      done: false,
    };
    setMs(next);
    onAnswer(k, ok, next);
    if (ok) {
      if ((streak + 1) % 5 === 0) sfx.combo(Math.min(4, (streak + 1) / 5 + 1));
      else sfx.correct();
      // đọc từ cho nhớ mặt âm
      if (!cau.de.nghe) setTimeout(nghe, 250);
      auto.current = setTimeout(() => tiep(next, true), 950);
    } else sfx.wrong();
  }

  function tiep(s: ModeState = ms, ok = chonRef.current?.ok ?? false) {
    clearTimeout(auto.current);
    if (!cau || !chonRef.current) return;
    chonRef.current = null;
    const [head, ...rest] = queue;
    // Sai: đưa về cuối hàng; đúng: bỏ khỏi hàng.
    const q = ok ? rest : [...rest, head];
    setQueue(q);
    setChon(null);
    if (q.length === 0) {
      setCau(null);
      xong(s);
      return;
    }
    setLuot((n) => n + 1);
    setCau(taoCau(q[0]));
  }

  // Phím tắt: 1–4 chọn đáp án, Enter để tiếp.
  const tiepRef = useRef(tiep);
  const traLoiRef = useRef(traLoi);
  useEffect(() => {
    tiepRef.current = tiep;
    traLoiRef.current = traLoi;
  });
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.repeat) return;
      if (chonRef.current) {
        if (e.key === "Enter") {
          e.preventDefault();
          if (Date.now() - luc.current > 250) tiepRef.current();
        }
        return;
      }
      if (!cau?.phuongAn) return;
      const t = e.target as HTMLElement;
      if (t?.tagName === "INPUT" || t?.tagName === "TEXTAREA") return;
      const i = Number(e.key) - 1;
      const p = cau.phuongAn[i];
      if (p) traLoiRef.current(p.dung, p.id);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [cau]);

  if (!cau) return null;
  const dangGo = laDangGo(cau.type);
  const cleared = ms.cleared.filter((k) => eligible.includes(k)).length;
  const tong = Math.max(1, eligible.length);
  const overall = ((index + cleared / tong) / total) * 100;
  const laTu = !!cau.de.chu && !laDienTu(cau.type) && cau.de.chu === cau.word;
  const col = modeColor(mode);
  const anh = !!cau.phuongAn?.[0]?.imageUrl;

  return (
    <div className="pb-64">
      {top(overall, `${cleared}/${eligible.length}`)}

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={luot}
          initial={{ opacity: 0, x: 40 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -40 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        >
          {/* Đề bài */}
          <motion.div
            className="relative px-5 pt-4 pb-6 mb-4 text-center overflow-hidden"
            animate={{
              boxShadow: chon
                ? `0 0 0 3px ${chon.ok ? GREEN : RED}, ${SHADOW}`
                : `0 0 0 0px transparent, ${SHADOW}`,
            }}
            transition={{ duration: 0.2 }}
            style={{
              borderRadius: 28,
              background: `linear-gradient(180deg, color-mix(in srgb, ${col.c} 10%, var(--bg-elevated)), var(--bg-elevated) 70%)`,
              border: "1px solid var(--border)",
              minHeight: 180,
            }}
          >
            <span
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold mb-3"
              style={{ background: `linear-gradient(135deg, ${col.c}, ${col.d})`, color: "#fff" }}
            >
              <ModeIcon mode={mode} size={13} />
              {yeuCau(cau.type)}
            </span>
            {cau.de.nghe && <ListenButton onPlay={nghe} color={col} />}
            {cau.de.anh && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={cau.de.anh} alt="" className="mx-auto" style={{ maxHeight: 190, objectFit: "contain", borderRadius: 20 }} />
            )}
            {cau.de.chu && laDienTu(cau.type) ? (
              <p className="text-left" style={{ fontSize: "1.12rem", lineHeight: 1.75, color: "var(--text-primary)" }}>
                {cau.de.chu.split(O_TRONG).map((doan, i) => (
                  <span key={i}>
                    {i > 0 && (
                      <span
                        className="font-bold px-2 mx-0.5 rounded-lg"
                        style={{ color: col.d, background: `color-mix(in srgb, ${col.c} 14%, transparent)` }}
                      >
                        {O_TRONG}
                      </span>
                    )}
                    {doan}
                  </span>
                ))}
              </p>
            ) : cau.de.chu && laTu ? (
              <div className="py-2">
                <p className="hand" style={{ fontSize: "2.8rem", color: "var(--accent-primary)", lineHeight: 1.1 }}>
                  {cau.de.chu}
                </p>
                {card?.ipa && (
                  <p className="font-mono text-sm mt-1.5" style={{ color: "var(--text-muted)" }}>
                    {card.ipa}
                  </p>
                )}
              </div>
            ) : cau.de.chu ? (
              <p className="py-3 text-[1.6rem] font-bold leading-snug" style={{ color: "var(--text-primary)" }}>
                {cau.de.chu}
              </p>
            ) : null}
          </motion.div>

          {dangGo ? (
            <Typing key={cau.id} cau={cau} chon={chon} color={col} onSubmit={(v) => traLoi(chamGo(v, cau.dapAn), "typed", v)} />
          ) : (
            <div className={`grid gap-3 ${anh ? "grid-cols-2" : "grid-cols-1 sm:grid-cols-2"}`}>
              {cau.phuongAn!.map((p, i) => (
                <OptionTile key={p.id} n={i} p={p} chon={chon} onPick={() => traLoi(p.dung, p.id)} />
              ))}
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      <AnimatePresence>
        {chon && (
          <Feedback
            key={`fb-${luot}`}
            ok={chon.ok}
            word={dangGo ? cau.dapAn : cau.word}
            given={dangGo && !chon.ok ? chon.given : undefined}
            ipa={card?.ipa ?? null}
            nghia={cau.nghia}
            onNext={() => tiep()}
            onListen={nghe}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

// ─── Nút nghe ─────────────────────────────────────────────────────────────────

function ListenButton({ onPlay, color }: { onPlay: () => void; color: { c: string; d: string } }) {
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
        className="relative w-28 h-28 rounded-full flex items-center justify-center"
        style={{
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
        <Volume2 size={46} />
      </motion.button>
    </div>
  );
}

// ─── Ô đáp án ─────────────────────────────────────────────────────────────────

function OptionTile({
  n,
  p,
  chon,
  onPick,
}: {
  n: number;
  p: NonNullable<CauHoi["phuongAn"]>[number];
  chon: { id: string; ok: boolean } | null;
  onPick: () => void;
}) {
  const hienDung = !!chon && p.dung;
  const hienSai = !!chon && chon.id === p.id && !p.dung;
  const mo = !!chon && !hienDung && !hienSai;
  const key = KEY_COLORS[n % KEY_COLORS.length];
  const ctl = useAnimationControls();
  useEffect(() => {
    if (hienSai) void ctl.start({ x: [0, -10, 9, -7, 5, -2, 0], transition: { duration: 0.45 } });
    else if (hienDung && chon?.id === p.id) void ctl.start({ scale: [1, 1.05, 1], transition: { duration: 0.35 } });
    else if (hienDung) void ctl.start({ scale: [1, 1.03, 1], transition: { duration: 0.4, delay: 0.25 } });
  }, [hienSai, hienDung, chon?.id, p.id, ctl]);

  const vien = hienDung ? GREEN : hienSai ? RED : "var(--border)";
  const canh = hienDung ? GREEN_DARK : hienSai ? RED_DARK : "var(--border)";
  return (
    <motion.div animate={ctl}>
      <button
        type="button"
        onClick={onPick}
        disabled={!!chon}
        className="hw-3d hw-opt w-full flex items-center gap-3 px-3.5 py-3.5 text-[15px] font-semibold text-left"
        style={
          {
            borderRadius: 20,
            background: hienDung
              ? "color-mix(in srgb, #22A06B 16%, var(--bg-elevated))"
              : hienSai
                ? "color-mix(in srgb, #E5484D 14%, var(--bg-elevated))"
                : "var(--bg-elevated)",
            border: `2px solid ${vien}`,
            "--edge": canh,
            "--key": key.c,
            color: "var(--text-primary)",
            opacity: mo ? 0.4 : 1,
            minHeight: 62,
          } as React.CSSProperties
        }
      >
        <span
          className="shrink-0 w-8 h-8 rounded-xl flex items-center justify-center text-sm font-extrabold"
          style={{
            background: hienDung ? GREEN : hienSai ? RED : `linear-gradient(135deg, ${key.c}, ${key.d})`,
            color: hienDung || hienSai ? "#fff" : key.t,
          }}
        >
          {hienDung ? <Check size={17} strokeWidth={3} /> : hienSai ? <X size={17} strokeWidth={3} /> : n + 1}
        </span>
        {p.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={p.imageUrl} alt="" className="flex-1 min-w-0 w-full" style={{ height: 110, objectFit: "cover", borderRadius: 14 }} />
        ) : (
          <span className="flex-1 min-w-0">{p.label}</span>
        )}
      </button>
    </motion.div>
  );
}

// ─── Gõ từ: mỗi chữ một ô ─────────────────────────────────────────────────────


function Typing({
  cau,
  chon,
  color,
  onSubmit,
}: {
  cau: CauHoi;
  chon: { ok: boolean; given?: string } | null;
  color: { c: string; d: string };
  onSubmit: (value: string) => void;
}) {
  const mau = useMemo(() => [...cau.dapAn.trim()], [cau.dapAn]);
  const soChu = mau.filter((ch) => LA_CHU.test(ch)).length;
  const [chu, setChu] = useState("");
  const [focus, setFocus] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const ctl = useAnimationControls();

  useEffect(() => {
    input.current?.focus({ preventScroll: true });
  }, []);
  useEffect(() => {
    if (chon && !chon.ok) void ctl.start({ x: [0, -10, 9, -7, 5, -2, 0], transition: { duration: 0.45 } });
  }, [chon, ctl]);

  /** Ghép chữ HV gõ vào khuôn đáp án (dấu cách, gạch nối… tự điền). */
  function dien(letters: string): string {
    let i = 0;
    return mau.map((ch) => (LA_CHU.test(ch) ? (letters[i++] ?? "") : ch)).join("");
  }
  function nop() {
    if (!chu || chon) return;
    onSubmit(dien(chu));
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
                const val = chu[li] ?? "";
                const cur = focus && !chon && li === Math.min(chu.length, soChu - 1);
                const lech = sai && val.toLowerCase() !== dapChu[li].toLowerCase();
                const vien = chon?.ok ? GREEN : lech ? RED : sai ? GREEN : cur ? color.c : val ? color.c : "var(--border)";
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
        <div className="flex justify-center">
          <BigButton onClick={nop} disabled={!chu} color={color}>
            <Check size={18} strokeWidth={3} /> Kiểm tra
          </BigButton>
        </div>
      )}
    </div>
  );
}

// ─── Tấm phản hồi dính đáy ────────────────────────────────────────────────────

function Feedback({
  ok,
  word,
  given,
  ipa,
  nghia,
  onNext,
  onListen,
}: {
  ok: boolean;
  word: string;
  /** Chữ HV gõ (dạng gõ, khi sai) — tô đỏ chỗ khác đáp án. */
  given?: string;
  ipa: string | null;
  nghia?: string;
  onNext: () => void;
  onListen: () => void;
}) {
  const c = ok ? GREEN : RED;
  const d = ok ? GREEN_DARK : RED_DARK;
  const g = given ? [...given] : null;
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
        {ok && (
          <motion.span
            className="absolute left-0 top-0 h-1"
            style={{ background: c }}
            initial={{ width: "100%" }}
            animate={{ width: "0%" }}
            transition={{ duration: 0.95, ease: "linear" }}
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
                {ok ? "Chính xác!" : "Chưa đúng"}
                {!ok && <RotateCcw size={15} aria-label="sẽ hỏi lại" />}
              </p>
              <p className="text-[15px] mt-0.5 leading-snug" style={{ color: "var(--text-primary)" }}>
                <b>
                  {g
                    ? [...word].map((ch, i) => {
                        const k = [...word].slice(0, i).filter((x) => LA_CHU.test(x)).length;
                        const typed = g.filter((x) => LA_CHU.test(x));
                        const lech = LA_CHU.test(ch) && (typed[k] ?? "").toLowerCase() !== ch.toLowerCase();
                        return (
                          <span key={i} style={lech ? { color: RED_DARK, textDecoration: "underline", textDecorationThickness: 2 } : undefined}>
                            {ch}
                          </span>
                        );
                      })
                    : word}
                </b>
                {ipa && (
                  <span className="font-mono text-xs ml-1.5" style={{ color: "var(--text-muted)" }}>
                    {ipa}
                  </span>
                )}
                {nghia && <span style={{ color: "var(--text-secondary)" }}> · {nghia}</span>}
              </p>
            </div>
            <button
              type="button"
              onClick={onListen}
              aria-label={`Nghe ${word}`}
              className="shrink-0 w-10 h-10 rounded-full flex items-center justify-center"
              style={{ background: "var(--bg-elevated)", color: d, border: `1.5px solid color-mix(in srgb, ${c} 40%, transparent)` }}
            >
              <Volume2 size={18} />
            </button>
          </div>
          <BigButton onClick={onNext} color={{ c, d }} autoFocus={!ok} full>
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
