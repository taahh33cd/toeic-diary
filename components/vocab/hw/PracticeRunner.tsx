"use client";

/**
 * Luyện nhớ — một hoạt động. Hỏi đủ mọi từ ra được dạng này; sai thì đưa từ
 * về cuối hàng hỏi lại tới khi đúng. Chỉ phần hình/hiệu ứng ở đây là mới,
 * luật chấm và hàng đợi giữ như cũ.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion, useAnimationControls } from "framer-motion";
import { ArrowRight, Check, Flame, Volume2, X } from "lucide-react";
import { playWord } from "@/lib/vocab/audio";
import { sfx } from "@/lib/vocab/sfx";
import { O_TRONG } from "@/lib/vocab/cloze";
import {
  cauChoThe,
  chamGo,
  laDangGo,
  laDienTu,
  type CauHoi,
  type QuizType,
} from "@/lib/vocab/quiz";
import type { CardRow, WordFormRow } from "@/lib/vocab/client";
import type { ModeState } from "@/lib/vocab/hw-pack";
import { GREEN, LABEL, RED, SHADOW } from "./ui";

export function tron<T>(a: T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

function yeuCau(mode: QuizType): string {
  if (mode.endsWith("-typing")) return "Gõ từ tiếng Anh";
  if (mode.endsWith("-meaning")) return "Chọn nghĩa đúng";
  if (mode.endsWith("-image")) return "Chọn hình đúng";
  return "Chọn từ đúng";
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

  return (
    <div>
      {/* Tiến độ toàn phần Luyện nhớ + chuỗi đúng */}
      <div className="flex items-center gap-3 mb-1.5">
        <div
          className="relative flex-1 h-3 rounded-full overflow-hidden"
          style={{ background: "var(--border)" }}
        >
          <motion.div
            className="absolute inset-y-0 left-0 rounded-full"
            initial={false}
            animate={{ width: `${Math.max(3, overall)}%` }}
            transition={{ type: "spring", stiffness: 120, damping: 22 }}
            style={{
              background: `linear-gradient(90deg, var(--accent-primary), ${GREEN})`,
            }}
          >
            <span
              className="absolute inset-x-1.5 top-[3px] h-[3px] rounded-full"
              style={{ background: "rgba(255,255,255,.35)" }}
            />
          </motion.div>
        </div>
        <StreakBadge n={streak} />
      </div>
      <p
        className="text-xs mb-4 flex justify-between"
        style={{ color: "var(--text-muted)" }}
      >
        <span>
          <b style={{ color: "var(--text-secondary)" }}>{LABEL[mode]}</b> · hoạt
          động {index + 1}/{total}
        </span>
        <span className="tabular-nums">
          đúng {cleared}/{eligible.length} từ
        </span>
      </p>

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
            className="relative rounded-3xl px-5 pt-4 pb-6 mb-4 text-center overflow-hidden"
            animate={{
              boxShadow: chon
                ? chon.ok
                  ? `0 0 0 3px ${GREEN}, ${SHADOW}`
                  : `0 0 0 3px ${RED}, ${SHADOW}`
                : `0 0 0 0px transparent, ${SHADOW}`,
            }}
            transition={{ duration: 0.2 }}
            style={{
              background: "var(--bg-elevated)",
              border: "1px solid var(--border)",
              minHeight: 170,
            }}
          >
            <p
              className="text-[11px] font-bold uppercase tracking-wider mb-3"
              style={{ color: "var(--text-muted)" }}
            >
              {yeuCau(cau.type)}
            </p>
            {cau.de.nghe && <ListenButton onPlay={nghe} />}
            {cau.de.anh && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={cau.de.anh}
                alt=""
                className="mx-auto rounded-2xl"
                style={{ maxHeight: 190, objectFit: "contain" }}
              />
            )}
            {cau.de.chu && laDienTu(cau.type) ? (
              <p
                className="text-left"
                style={{
                  fontSize: "1.12rem",
                  lineHeight: 1.75,
                  color: "var(--text-primary)",
                }}
              >
                {cau.de.chu.split(O_TRONG).map((doan, i) => (
                  <span key={i}>
                    {i > 0 && (
                      <span
                        className="font-bold px-1.5 mx-0.5 rounded-md"
                        style={{
                          color: "var(--accent-primary)",
                          background: "var(--bg-secondary)",
                          borderBottom: "2px solid var(--accent-primary)",
                        }}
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
                <p
                  className="hand"
                  style={{
                    fontSize: "2.7rem",
                    color: "var(--accent-primary)",
                    lineHeight: 1.1,
                  }}
                >
                  {cau.de.chu}
                </p>
                {card?.ipa && (
                  <p
                    className="font-mono text-sm mt-1.5"
                    style={{ color: "var(--text-muted)" }}
                  >
                    {card.ipa}
                  </p>
                )}
              </div>
            ) : cau.de.chu ? (
              <p
                className="py-3 text-[1.6rem] font-bold leading-snug"
                style={{ color: "var(--text-primary)" }}
              >
                {cau.de.chu}
              </p>
            ) : null}
          </motion.div>

          {dangGo ? (
            <Typing
              key={cau.id}
              cau={cau}
              chon={chon}
              onSubmit={(v) => traLoi(chamGo(v, cau.dapAn), "typed", v)}
            />
          ) : (
            <div
              className={`grid gap-2.5 ${cau.phuongAn?.[0]?.imageUrl ? "grid-cols-2" : "grid-cols-1 sm:grid-cols-2"}`}
            >
              {cau.phuongAn!.map((p, i) => (
                <OptionTile
                  key={p.id}
                  n={i + 1}
                  p={p}
                  chon={chon}
                  onPick={() => traLoi(p.dung, p.id)}
                />
              ))}
            </div>
          )}

          <AnimatePresence>
            {chon && (
              <Feedback
                key="fb"
                ok={chon.ok}
                word={cau.word}
                ipa={card?.ipa ?? null}
                nghia={cau.nghia}
                onNext={() => tiep()}
                onListen={nghe}
              />
            )}
          </AnimatePresence>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

// ─── Chuỗi đúng ───────────────────────────────────────────────────────────────

function StreakBadge({ n }: { n: number }) {
  const hot = n >= 3;
  return (
    <motion.span
      key={n}
      initial={{ scale: n > 0 ? 1.35 : 1 }}
      animate={{ scale: 1 }}
      transition={{ type: "spring", stiffness: 500, damping: 15 }}
      className="flex items-center gap-1 px-2.5 h-8 rounded-full text-sm font-bold tabular-nums"
      title="Chuỗi đúng liên tiếp"
      style={{
        background: hot ? "rgba(227,120,40,.14)" : "var(--bg-elevated)",
        color: hot ? "#D9622B" : "var(--text-muted)",
        border: `1px solid ${hot ? "rgba(227,120,40,.35)" : "var(--border)"}`,
      }}
    >
      <Flame
        size={15}
        fill={hot ? "#F08A3C" : "none"}
        strokeWidth={hot ? 1.5 : 2}
      />
      {n}
    </motion.span>
  );
}

// ─── Nút nghe ─────────────────────────────────────────────────────────────────

function ListenButton({ onPlay }: { onPlay: () => void }) {
  const [ripple, setRipple] = useState(1);
  return (
    <div className="flex flex-col items-center gap-2 py-3">
      <motion.button
        type="button"
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.92 }}
        onClick={() => {
          setRipple((r) => r + 1);
          onPlay();
        }}
        aria-label="Nghe lại"
        className="relative w-24 h-24 rounded-full flex items-center justify-center"
        style={{
          background: "var(--accent-primary)",
          color: "#fff",
          boxShadow:
            "0 6px 0 rgba(0,0,0,.14), 0 14px 30px -12px rgba(43,33,24,.5)",
        }}
      >
        {[0, 1].map((i) => (
          <motion.span
            key={`${ripple}-${i}`}
            className="absolute inset-0 rounded-full pointer-events-none"
            style={{ border: "3px solid var(--accent-primary)" }}
            initial={{ scale: 1, opacity: 0.6 }}
            animate={{ scale: 1.7, opacity: 0 }}
            transition={{ duration: 1.1, delay: i * 0.3, ease: "easeOut" }}
          />
        ))}
        <Volume2 size={40} />
      </motion.button>
      <span className="text-xs" style={{ color: "var(--text-muted)" }}>
        Chạm để nghe lại
      </span>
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
  const ctl = useAnimationControls();
  useEffect(() => {
    if (hienSai)
      void ctl.start({
        x: [0, -10, 9, -7, 5, -2, 0],
        transition: { duration: 0.45 },
      });
    else if (hienDung && chon?.id === p.id)
      void ctl.start({ scale: [1, 1.06, 1], transition: { duration: 0.35 } });
    else if (hienDung)
      void ctl.start({
        scale: [1, 1.03, 1],
        transition: { duration: 0.4, delay: 0.25 },
      });
  }, [hienSai, hienDung, chon?.id, p.id, ctl]);

  const border = hienDung ? GREEN : hienSai ? RED : "var(--border)";
  return (
    <motion.button
      type="button"
      animate={ctl}
      whileHover={chon ? undefined : { y: -3 }}
      whileTap={chon ? undefined : { y: 1, scale: 0.98 }}
      onClick={onPick}
      disabled={!!chon}
      className="relative flex items-center gap-3 px-3.5 py-3.5 rounded-2xl text-[15px] font-semibold text-left"
      style={{
        background: hienDung
          ? "rgba(74,124,89,.15)"
          : hienSai
            ? "rgba(185,64,64,.12)"
            : "var(--bg-elevated)",
        border: `2px solid ${border}`,
        borderBottomWidth: 4,
        color: "var(--text-primary)",
        opacity: mo ? 0.45 : 1,
        transition: "opacity .2s, background .2s, border-color .2s",
        minHeight: 58,
      }}
    >
      <span
        className="shrink-0 w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold"
        style={{
          background: hienDung ? GREEN : hienSai ? RED : "var(--bg-primary)",
          color: hienDung || hienSai ? "#fff" : "var(--text-muted)",
          border: hienDung || hienSai ? "none" : "1px solid var(--border)",
        }}
      >
        {hienDung ? (
          <Check size={15} strokeWidth={3} />
        ) : hienSai ? (
          <X size={15} strokeWidth={3} />
        ) : (
          n
        )}
      </span>
      {p.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={p.imageUrl}
          alt=""
          className="flex-1 min-w-0 w-full rounded-xl"
          style={{ height: 110, objectFit: "cover" }}
        />
      ) : (
        <span className="flex-1 min-w-0">{p.label}</span>
      )}
    </motion.button>
  );
}

// ─── Gõ từ: mỗi chữ một ô ─────────────────────────────────────────────────────

function Typing({
  cau,
  chon,
  onSubmit,
}: {
  cau: CauHoi;
  chon: { ok: boolean; given?: string } | null;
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
    if (chon && !chon.ok)
      void ctl.start({
        x: [0, -10, 9, -7, 5, -2, 0],
        transition: { duration: 0.45 },
      });
  }, [chon, ctl]);

  /** Ghép chữ HV gõ vào khuôn đáp án (dấu cách, gạch nối… tự điền). */
  function dien(letters: string): string {
    let i = 0;
    return mau
      .map((ch) => (LA_CHU.test(ch) ? (letters[i++] ?? "") : ch))
      .join("");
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
  const size = dai > 13 ? 24 : dai > 10 ? 28 : dai > 8 ? 32 : 38;
  const sai = !!chon && !chon.ok;
  const dapChu = mau.filter((ch) => LA_CHU.test(ch));

  return (
    <div className="space-y-3">
      <motion.div
        animate={ctl}
        className="relative"
        onClick={() => input.current?.focus()}
      >
        <div className="flex flex-wrap justify-center gap-x-4 gap-y-2 py-1">
          {nhom.map((g, gi) => (
            <div key={gi} className="flex gap-1">
              {g.map(({ ch, li }, i) => {
                if (li === null) {
                  return (
                    <span
                      key={i}
                      className="flex items-end justify-center font-bold"
                      style={{
                        width: size * 0.45,
                        height: size + 8,
                        color: "var(--text-muted)",
                      }}
                    >
                      {ch}
                    </span>
                  );
                }
                const val = chu[li] ?? "";
                const cur =
                  focus && !chon && li === Math.min(chu.length, soChu - 1);
                const lech =
                  sai && val.toLowerCase() !== dapChu[li].toLowerCase();
                const vien = chon?.ok
                  ? GREEN
                  : lech
                    ? RED
                    : sai
                      ? GREEN
                      : cur
                        ? "var(--accent-primary)"
                        : val
                          ? "var(--text-secondary)"
                          : "var(--border)";
                return (
                  <motion.span
                    key={i}
                    initial={false}
                    animate={{ y: val && !chon ? [0, -3, 0] : 0 }}
                    transition={{ duration: 0.18 }}
                    className="flex items-center justify-center rounded-lg font-bold uppercase"
                    style={{
                      width: size,
                      height: size + 8,
                      fontSize: size * 0.5,
                      background: chon?.ok
                        ? "rgba(74,124,89,.14)"
                        : lech
                          ? "rgba(185,64,64,.12)"
                          : "var(--bg-elevated)",
                      border: `2px solid ${vien}`,
                      borderBottomWidth: 3,
                      color: lech ? RED : "var(--text-primary)",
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
            if (!chon)
              setChu(
                [...e.target.value]
                  .filter((ch) => LA_CHU.test(ch))
                  .slice(0, soChu)
                  .join(""),
              );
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
      <p className="text-center text-xs" style={{ color: "var(--text-muted)" }}>
        {soChu} chữ cái
        {mau.length > soChu ? " · dấu cách, gạch nối tự điền" : ""}
      </p>
      {sai && chon?.given && (
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-center text-sm"
          style={{ color: "var(--text-secondary)" }}
        >
          Đáp án:{" "}
          {mau.map((ch, i) => {
            const k = mau.slice(0, i).filter((x) => LA_CHU.test(x)).length;
            const lech =
              LA_CHU.test(ch) &&
              (chu[k] ?? "").toLowerCase() !== ch.toLowerCase();
            return (
              <b
                key={i}
                style={{
                  color: lech ? RED : GREEN,
                  textDecoration: lech ? "underline" : "none",
                }}
              >
                {ch}
              </b>
            );
          })}
        </motion.p>
      )}
      {!chon && (
        <motion.button
          whileTap={{ scale: 0.98 }}
          onClick={nop}
          disabled={!chu}
          className="w-full py-3.5 rounded-2xl font-bold text-[15px]"
          style={{
            background: "var(--accent-primary)",
            color: "#fff",
            opacity: chu ? 1 : 0.45,
            boxShadow: chu ? "0 3px 0 rgba(0,0,0,.14)" : "none",
          }}
        >
          Kiểm tra
        </motion.button>
      )}
    </div>
  );
}

// ─── Thanh phản hồi ───────────────────────────────────────────────────────────

function Feedback({
  ok,
  word,
  ipa,
  nghia,
  onNext,
  onListen,
}: {
  ok: boolean;
  word: string;
  ipa: string | null;
  nghia?: string;
  onNext: () => void;
  onListen: () => void;
}) {
  const color = ok ? GREEN : RED;
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 12 }}
      transition={{ type: "spring", stiffness: 420, damping: 32 }}
      className="mt-4 rounded-2xl p-4 relative overflow-hidden"
      style={{
        background: ok ? "rgba(74,124,89,.12)" : "rgba(185,64,64,.10)",
        border: `1.5px solid ${ok ? "rgba(74,124,89,.4)" : "rgba(185,64,64,.35)"}`,
      }}
    >
      <div className="flex items-start gap-3">
        <motion.span
          initial={{ scale: 0, rotate: -45 }}
          animate={{ scale: 1, rotate: 0 }}
          transition={{
            type: "spring",
            stiffness: 600,
            damping: 16,
            delay: 0.05,
          }}
          className="shrink-0 w-9 h-9 rounded-full flex items-center justify-center"
          style={{ background: color, color: "#fff" }}
        >
          {ok ? (
            <Check size={20} strokeWidth={3} />
          ) : (
            <X size={20} strokeWidth={3} />
          )}
        </motion.span>
        <div className="min-w-0 flex-1">
          <p className="font-bold" style={{ color }}>
            {ok ? "Chính xác!" : "Chưa đúng — từ này sẽ hỏi lại"}
          </p>
          <p
            className="text-sm mt-0.5"
            style={{ color: "var(--text-primary)" }}
          >
            <b>{word}</b>
            {ipa && (
              <span
                className="font-mono text-xs ml-1.5"
                style={{ color: "var(--text-muted)" }}
              >
                {ipa}
              </span>
            )}
            {nghia && <span> — {nghia}</span>}
          </p>
        </div>
        <button
          type="button"
          onClick={onListen}
          aria-label={`Nghe ${word}`}
          className="shrink-0 w-9 h-9 rounded-full flex items-center justify-center"
          style={{
            background: "var(--bg-elevated)",
            color: "var(--text-secondary)",
            border: "1px solid var(--border)",
          }}
        >
          <Volume2 size={16} />
        </button>
      </div>
      <motion.button
        whileTap={{ scale: 0.98 }}
        onClick={onNext}
        autoFocus={!ok}
        className="mt-3 w-full py-3 rounded-xl font-bold text-[15px] flex items-center justify-center gap-2"
        style={{
          background: color,
          color: "#fff",
          boxShadow: "0 3px 0 rgba(0,0,0,.14)",
        }}
      >
        Tiếp tục <ArrowRight size={17} />
        <kbd
          className="hidden sm:inline-flex hw-kbd"
          style={{
            background: "rgba(255,255,255,.18)",
            color: "#fff",
            borderColor: "rgba(255,255,255,.3)",
          }}
        >
          Enter
        </kbd>
      </motion.button>
      {ok && (
        <motion.span
          className="absolute left-0 bottom-0 h-1"
          style={{ background: GREEN }}
          initial={{ width: "100%" }}
          animate={{ width: "0%" }}
          transition={{ duration: 0.95, ease: "linear" }}
        />
      )}
    </motion.div>
  );
}
