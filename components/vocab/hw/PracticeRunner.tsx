"use client";

/**
 * Luyện nhớ — một hoạt động. Hỏi đủ mọi từ ra được dạng này; sai thì đưa từ
 * về cuối hàng hỏi lại tới khi đúng. Chỉ phần hình/hiệu ứng ở đây là mới,
 * luật chấm và hàng đợi giữ như cũ.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { RotateCcw } from "lucide-react";
import { playWord } from "@/lib/vocab/audio";
import { sfx } from "@/lib/vocab/sfx";
import { hangKeTiep, sauTraLoi } from "@/lib/vocab/lap-lai";
import { O_TRONG } from "@/lib/vocab/cloze";
import { cauChoThe, chamGo, laDangGo, laDienTu, type CauHoi, type QuizType } from "@/lib/vocab/quiz";
import type { CardRow, WordFormRow } from "@/lib/vocab/client";
import type { ModeState } from "@/lib/vocab/hw-pack";
import { GREEN, ModeIcon, RED, SHADOW, modeColor } from "@/components/vocab/kit/ui";
import { FeedbackSheet, ListenButton, OptionTile, TypeSlots } from "@/components/vocab/kit/answer";

/** Đọc đồng hồ ngoài component — chỉ gọi trong handler, không trong render. */
const bayGio = () => Date.now();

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
  onShow,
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
  /** Câu mới vừa hiện (để đo thời gian trả lời cho cuộc đua) */
  onShow?: (wordKey: string) => void;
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
    /** Chen từ này lại sau bao nhiêu từ; null = xong, bỏ khỏi hàng */
    sau: number | null;
  } | null>(null);
  /** Số lần mỗi từ còn phải gặp lại (lib/vocab/lap-lai.ts) */
  const [lap, setLap] = useState<Record<string, number>>({});
  const lapRef = useRef(lap);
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

  const onShowRef = useRef(onShow);
  useEffect(() => {
    onShowRef.current = onShow;
  });
  useEffect(() => {
    if (cau) onShowRef.current?.(cau.wordKey);
  }, [cau, luot]);

  // Dạng nghe: tự đọc khi câu hiện ra.
  useEffect(() => {
    if (cau?.de.nghe) nghe();
  }, [cau, nghe]);

  useEffect(() => () => clearTimeout(auto.current), []);

  function traLoi(ok: boolean, id: string, given?: string) {
    if (!cau || chonRef.current) return;
    const k = cau.wordKey;
    const r = sauTraLoi(lapRef.current[k] ?? 0, ok);
    lapRef.current = { ...lapRef.current, [k]: r.con };
    setLap(lapRef.current);
    const c = { id, ok, given, sau: r.sau };
    chonRef.current = c;
    luc.current = bayGio();
    setChon(c);
    // Từ chỉ xong khi đúng VÀ hết lượt gặp lại — thanh tiến độ tăng lúc đó
    const xongTu = r.sau === null;
    const next: ModeState = {
      first: k in ms.first ? ms.first : { ...ms.first, [k]: ok },
      cleared: xongTu ? [...ms.cleared.filter((x) => x !== k), k] : ms.cleared,
      done: false,
    };
    setMs(next);
    onAnswer(k, ok, next);
    if (ok) {
      if ((streak + 1) % 5 === 0) sfx.combo(Math.min(4, (streak + 1) / 5 + 1));
      else sfx.correct();
      // đọc từ cho nhớ mặt âm
      if (!cau.de.nghe) setTimeout(nghe, 250);
      auto.current = setTimeout(() => tiep(next), 950);
    } else sfx.wrong();
  }

  function tiep(s: ModeState = ms) {
    clearTimeout(auto.current);
    if (!cau || !chonRef.current) return;
    const { sau } = chonRef.current;
    chonRef.current = null;
    // Sai / còn lượt gặp lại: chen lại sau vài từ; xong: bỏ khỏi hàng.
    const q = hangKeTiep(queue, sau);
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
          if (bayGio() - luc.current > 250) tiepRef.current();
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
              {(lap[cau.wordKey] ?? 0) > 0 && (
                <span className="inline-flex items-center gap-0.5 ml-1 pl-1.5" style={{ borderLeft: "1px solid rgba(255,255,255,.5)" }} title="Từ đã sai — sẽ gặp lại thêm vài lần">
                  <RotateCcw size={11} /> còn {lap[cau.wordKey]}
                </span>
              )}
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
            <TypeSlots key={cau.id} answer={cau.dapAn} chon={chon} color={col} onSubmit={(v) => traLoi(chamGo(v, cau.dapAn), "typed", v)} />
          ) : (
            <div className={`grid gap-3 ${anh ? "grid-cols-2" : "grid-cols-1 sm:grid-cols-2"}`}>
              {cau.phuongAn!.map((p, i) => (
                <OptionTile
                  key={p.id}
                  n={i}
                  label={p.label}
                  imageUrl={p.imageUrl}
                  state={!chon ? "idle" : p.dung ? "right" : chon.id === p.id ? "wrong" : "dim"}
                  picked={chon?.id === p.id}
                  color={col}
                  onPick={() => traLoi(p.dung, p.id)}
                />
              ))}
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      <AnimatePresence>
        {chon && (
          <FeedbackSheet
            key={`fb-${luot}`}
            autoMs={950}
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
