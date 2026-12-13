"use client";

/** Bước Học: lật từng thẻ. Vuốt trái/phải trên điện thoại, Space/←/→ trên máy tính. */

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, type PanInfo } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, Hand, RotateCw, Volume2 } from "lucide-react";
import FlipCard from "@/components/vocab/FlipCard";
import { playWord } from "@/lib/vocab/audio";
import type { CardRow } from "@/lib/vocab/client";
import { BigButton, GREEN, GREEN_DARK } from "@/components/vocab/kit/ui";

export default function LearnStage({
  cards,
  flipped,
  startAt,
  onFlip,
  onFinish,
}: {
  cards: CardRow[];
  flipped: Set<string>;
  startAt: number;
  onFlip: (wordKey: string) => void;
  onFinish: () => void;
}) {
  const [[idx, dir], setPos] = useState<[number, number]>([startAt, 0]);
  const [mat, setMat] = useState(false);
  const dragged = useRef(0);
  const card = cards[idx];
  const n = cards.filter((c) => flipped.has(c.wordKey)).length;
  const all = n === cards.length;
  const daLat = flipped.has(card.wordKey);

  const lat = useCallback(() => {
    if (Date.now() - dragged.current < 250) return; // vừa vuốt xong, không tính là bấm
    setMat((f) => !f);
    onFlip(card.wordKey);
  }, [card, onFlip]);
  const toi = useCallback(
    (i: number) => {
      if (i >= cards.length) {
        if (all) onFinish();
        return;
      }
      if (i < 0 || i === idx) return;
      setPos([i, i > idx ? 1 : -1]);
      setMat(false);
    },
    [cards.length, all, onFinish, idx],
  );

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const t = e.target as HTMLElement;
      if (t?.tagName === "INPUT" || t?.tagName === "TEXTAREA") return;
      if (e.key === " ") {
        e.preventDefault();
        lat();
      } else if (e.key === "ArrowRight") toi(idx + 1);
      else if (e.key === "ArrowLeft") toi(idx - 1);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lat, toi, idx]);

  function onDragEnd(_: unknown, info: PanInfo) {
    const x = info.offset.x;
    // Chạm thật trên điện thoại hay lệch ngón vài px — framer đã coi là kéo.
    // Chỉ chặn cú bấm khi thật sự vuốt, kẻo chạm nhẹ không lật được thẻ.
    if (Math.abs(x) > 12) dragged.current = Date.now();
    const v = info.velocity.x;
    if (x < -80 || v < -500) toi(idx + 1);
    else if (x > 80 || v > 500) toi(idx - 1);
  }

  return (
    <div>
      <div
        className="flex items-center justify-between text-xs mb-2"
        style={{ color: "var(--text-muted)" }}
      >
        <span className="font-semibold">
          Thẻ{" "}
          <span
            className="tabular-nums"
            style={{ color: "var(--text-primary)" }}
          >
            {idx + 1}
          </span>
          /{cards.length}
        </span>
        <span
          className="font-semibold tabular-nums"
          style={{ color: all ? GREEN : undefined }}
        >
          {all && (
            <Check
              size={12}
              strokeWidth={3}
              className="inline -mt-0.5 mr-0.5"
            />
          )}
          Đã lật {n}/{cards.length}
        </span>
      </div>

      {/* Dãy chấm: mỗi chấm một thẻ — xanh = đã lật, dài = đang xem. */}
      <div
        className="flex flex-wrap gap-1.5 mb-4"
        role="tablist"
        aria-label="Các thẻ"
      >
        {cards.map((c, i) => {
          const ok = flipped.has(c.wordKey);
          const on = i === idx;
          return (
            <motion.button
              key={c.id}
              type="button"
              role="tab"
              aria-selected={on}
              aria-label={`Thẻ ${i + 1}${ok ? " (đã lật)" : ""}`}
              onClick={() => toi(i)}
              initial={false}
              animate={{ width: on ? 22 : 10 }}
              transition={{ type: "spring", stiffness: 500, damping: 34 }}
              className="relative h-2.5 rounded-full"
              style={{
                background: ok
                  ? GREEN
                  : on
                    ? "var(--accent-primary)"
                    : "var(--border)",
                outline: on && ok ? "2px solid var(--accent-primary)" : "none",
                outlineOffset: 1,
              }}
            >
              {ok && (
                <motion.span
                  initial={{ scale: 1, opacity: 0.7 }}
                  animate={{ scale: 2.6, opacity: 0 }}
                  transition={{ duration: 0.5, ease: "easeOut" }}
                  className="absolute inset-0 rounded-full pointer-events-none"
                  style={{ background: GREEN }}
                />
              )}
            </motion.button>
          );
        })}
      </div>

      <div className="relative" style={{ height: card.imageUrl ? 380 : 310 }}>
        <AnimatePresence initial={false} custom={dir} mode="popLayout">
          <motion.div
            key={card.id}
            custom={dir}
            variants={{
              enter: (d: number) => ({
                x: d === 0 ? 0 : d > 0 ? 120 : -120,
                opacity: 0,
                rotate: d * 2,
              }),
              center: { x: 0, opacity: 1, rotate: 0 },
              exit: (d: number) => ({
                x: d > 0 ? -120 : 120,
                opacity: 0,
                rotate: -d * 2,
              }),
            }}
            initial="enter"
            animate="center"
            exit="exit"
            transition={{ type: "spring", stiffness: 380, damping: 34 }}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.55}
            onDragEnd={onDragEnd}
            className="absolute inset-0 touch-pan-y"
          >
            <FlipCard
              cardKey={card.id}
              enter={false}
              flipped={mat}
              onFlip={lat}
              height={card.imageUrl ? 380 : 310}
              overlay={
                <button
                  type="button"
                  onClick={() =>
                    playWord(card.word, card.audioUrl ?? undefined)
                  }
                  aria-label={`Nghe ${card.word}`}
                  className="w-11 h-11 rounded-full flex items-center justify-center transition-transform hover:scale-105 active:scale-95"
                  style={{
                    background: "var(--bg-secondary)",
                    color: "var(--text-primary)",
                    border: "1px solid var(--border)",
                  }}
                >
                  <Volume2 size={18} />
                </button>
              }
              front={
                <>
                  <span
                    className="hand"
                    style={{
                      fontSize: "2.6rem",
                      color: "var(--accent-primary)",
                      lineHeight: 1.1,
                    }}
                  >
                    {card.word}
                  </span>
                  {card.ipa && (
                    <span
                      className="font-mono text-sm"
                      style={{ color: "var(--text-muted)" }}
                    >
                      {card.ipa}
                    </span>
                  )}
                  {card.pos && (
                    <span
                      className="text-xs italic px-2 py-0.5 rounded-full"
                      style={{
                        color: "var(--text-muted)",
                        background: "var(--bg-secondary)",
                      }}
                    >
                      {card.pos}
                    </span>
                  )}
                  {!daLat && (
                    <span className="mt-4" style={{ color: "var(--text-muted)" }} aria-hidden>
                      <Hand size={18} />
                    </span>
                  )}
                </>
              }
              back={
                <>
                  <span
                    className="text-[1.6rem] font-bold leading-snug"
                    style={{ color: "var(--text-primary)" }}
                  >
                    {card.meaningVi || (
                      <span style={{ color: "var(--text-muted)" }}>
                        (chưa có nghĩa)
                      </span>
                    )}
                  </span>
                  {card.imageUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={card.imageUrl}
                      alt=""
                      className="rounded-xl"
                      style={{ maxHeight: 150, objectFit: "contain" }}
                    />
                  )}
                  {card.example && (
                    <span
                      className="text-sm italic px-3 py-2 rounded-xl max-w-md"
                      style={{
                        background: "var(--bg-secondary)",
                        color: "var(--text-primary)",
                      }}
                    >
                      “{card.example}”
                    </span>
                  )}
                </>
              }
            />
            <AnimatePresence>
              {daLat && (
                <motion.span
                  key="ok"
                  initial={{ scale: 0, rotate: -30 }}
                  animate={{ scale: 1, rotate: 0 }}
                  exit={{ scale: 0 }}
                  transition={{ type: "spring", stiffness: 600, damping: 18 }}
                  className="absolute top-3 left-3 w-8 h-8 rounded-full flex items-center justify-center pointer-events-none"
                  style={{
                    background: GREEN,
                    color: "#fff",
                    boxShadow: "0 4px 10px -4px rgba(34,160,107,.7)",
                  }}
                >
                  <Check size={16} strokeWidth={3} />
                </motion.span>
              )}
            </AnimatePresence>
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="flex items-center gap-3 mt-6">
        <button
          type="button"
          onClick={() => toi(idx - 1)}
          disabled={idx === 0}
          aria-label="Thẻ trước"
          className="hw-3d shrink-0 w-14 h-14 rounded-full flex items-center justify-center"
          style={{
            background: "var(--bg-elevated)",
            color: "var(--text-primary)",
            border: "2px solid var(--border)",
            opacity: idx === 0 ? 0.4 : 1,
          }}
        >
          <ArrowLeft size={20} />
        </button>
        <div className="flex-1">
          {idx + 1 < cards.length ? (
            <BigButton onClick={() => toi(idx + 1)} full>
              Thẻ sau <ArrowRight size={18} />
            </BigButton>
          ) : all ? (
            <BigButton onClick={onFinish} color={{ c: GREEN, d: GREEN_DARK }} pulse full>
              Xong phần Học <ArrowRight size={18} />
            </BigButton>
          ) : (
            <BigButton onClick={() => toi(cards.findIndex((c) => !flipped.has(c.wordKey)))} full>
              Còn {cards.length - n} thẻ <ArrowRight size={18} />
            </BigButton>
          )}
        </div>
      </div>
      <AnimatePresence>
        {all && idx + 1 < cards.length && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mt-3">
            <BigButton onClick={onFinish} color={{ c: GREEN, d: GREEN_DARK }} full>
              <Check size={17} strokeWidth={3} /> Xong phần Học
            </BigButton>
          </motion.div>
        )}
      </AnimatePresence>

      <p className="hidden sm:flex items-center justify-center gap-3 mt-5 text-xs" style={{ color: "var(--text-muted)" }}>
        <kbd className="hw-kbd">Space</kbd>
        <RotateCw size={13} />
        <span className="w-2" />
        <kbd className="hw-kbd">←</kbd>
        <kbd className="hw-kbd">→</kbd>
      </p>
      {idx === 0 && n === 0 && (
        <p className="sm:hidden flex items-center justify-center gap-1.5 mt-4 text-xs" style={{ color: "var(--text-muted)" }}>
          <Hand size={14} /> Chạm để lật · vuốt để chuyển
        </p>
      )}
    </div>
  );
}
