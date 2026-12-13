"use client";

/**
 * Luyện nhớ một bộ thẻ: chọn MỘT hoạt động (chọn nghĩa, nghe, điền câu, gõ
 * từ…) rồi chạy qua cả bộ — câu sai về cuối hàng hỏi lại tới khi đúng.
 *
 * Dùng lại phần chạy câu của BTVN (hw/PracticeRunner) và màn tóm tắt
 * (hw/Screens). Lần trả lời ĐẦU của mỗi từ ghi vào lịch ôn và tính XP như
 * phiên ôn; dấu ✓ từng hoạt động lưu trên máy (chỉ để nhắc đã làm).
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MotionConfig, motion } from "framer-motion";
import { ArrowLeft, Check, Lock, Sparkles } from "lucide-react";
import { WordLookupOff } from "@/components/shared/WordLookupProvider";
import PracticeRunner from "@/components/vocab/hw/PracticeRunner";
import { ModeSummary } from "@/components/vocab/hw/Screens";
import { BigButton, FocusBar, LABEL, ModeIcon, Wrap, modeColor } from "@/components/vocab/kit/ui";
import { finishGame, listWordForms, type CardRow, type GameFinishResult, type WordFormRow } from "@/lib/vocab/client";
import { recordVocabReview } from "@/lib/vocab/review-client";
import { cauChoThe, type QuizType } from "@/lib/vocab/quiz";
import { MODE_ORDER, emptyState, firstPct, type ModeState } from "@/lib/vocab/hw-pack";

/** Nhóm hoạt động trên màn chọn — dễ trước, khó sau. */
const NHOM: { ten: string; modes: QuizType[] }[] = [
  { ten: "Nhìn & chọn", modes: ["word-to-meaning", "meaning-to-word", "word-to-image", "image-to-word"] },
  { ten: "Nghe", modes: ["listen-to-word", "listen-to-meaning", "listen-to-image"] },
  { ten: "Trong câu", modes: ["cloze-to-word", "wordform-to-word"] },
  { ten: "Gõ từ", modes: ["meaning-to-typing", "image-to-typing", "cloze-to-typing", "listen-to-typing"] },
];

const LY_DO: Partial<Record<QuizType, string>> = {
  "word-to-image": "Cần thẻ có ảnh",
  "image-to-word": "Cần thẻ có ảnh",
  "image-to-typing": "Cần thẻ có ảnh",
  "listen-to-image": "Cần thẻ có ảnh",
  "cloze-to-word": "Cần câu ví dụ",
  "cloze-to-typing": "Cần câu ví dụ",
  "wordform-to-word": "Chưa có dạng từ",
};

type Diem = Record<string, number>;
const khoa = (deckId: string) => `vocab:practice:${deckId}`;

function docDiem(deckId: string): Diem {
  try {
    return JSON.parse(localStorage.getItem(khoa(deckId)) ?? "{}") as Diem;
  } catch {
    return {};
  }
}

export default function DeckPractice({ deckId, title, cards, onExit }: { deckId: string; title: string; cards: CardRow[]; onExit: () => void }) {
  const [forms, setForms] = useState<WordFormRow[]>([]);
  // Màn này chỉ mở sau một cú bấm (không render ở server) nên đọc máy ngay được
  const [diem, setDiem] = useState<Diem>(() => docDiem(deckId));
  const [mode, setMode] = useState<QuizType | null>(null);
  /** Hoạt động vừa xong → màn tóm tắt */
  const [xong, setXong] = useState<{ mode: QuizType; ms: ModeState; missed: Record<string, number> } | null>(null);
  const [xp, setXp] = useState<GameFinishResult | null>(null);
  const [streak, setStreak] = useState(0);
  const missed = useRef<Record<string, number>>({});
  const daTraLoi = useRef<Set<string>>(new Set());
  /** Mỗi lần chạy một hoạt động là một lượt mới (key cho PracticeRunner). */
  const [luot, setLuot] = useState(0);

  useEffect(() => {
    listWordForms(deckId)
      .then((r) => setForms(r.forms ?? []))
      .catch(() => undefined);
  }, [deckId]);

  const soTu = useMemo(() => {
    const m: Partial<Record<QuizType, number>> = {};
    for (const t of MODE_ORDER) m[t] = cards.length < 2 ? 0 : cards.filter((c) => cauChoThe(c, t, cards, forms) !== null).length;
    return m;
  }, [cards, forms]);

  const batDau = useCallback((t: QuizType) => {
    missed.current = {};
    daTraLoi.current = new Set();
    setXong(null);
    setXp(null);
    setStreak(0);
    setLuot((n) => n + 1);
    setMode(t);
  }, []);

  const onDone = useCallback(
    (ms: ModeState) => {
      if (!mode) return;
      const pct = firstPct(ms) ?? 0;
      const moi = { ...docDiem(deckId), [mode]: pct };
      try {
        localStorage.setItem(khoa(deckId), JSON.stringify(moi));
      } catch {
        /* không lưu được dấu ✓ cũng không sao */
      }
      setDiem(moi);
      setXong({ mode, ms, missed: missed.current });
      setMode(null);
      // XP ngang một phiên Ôn: tính tối đa 10 từ, kẻo bộ lớn chạm trần ngày ngay một hoạt động
      const kq = Object.values(ms.first).slice(0, 10);
      if (kq.length) finishGame({ kind: "session", results: kq, preset: "normal" }).then(setXp).catch(() => undefined);
    },
    [mode, deckId],
  );

  // ── Đang làm một hoạt động ────────────────────────────────────────────────
  if (mode) {
    const col = modeColor(mode);
    return (
      <MotionConfig reducedMotion="user">
        <Wrap>
          <div className="hw-focus journal-paper">
            <WordLookupOff />
            <div className="mx-auto w-full px-4 pt-4" style={{ maxWidth: 680 }}>
              <PracticeRunner
                key={luot}
                mode={mode}
                index={0}
                total={1}
                cards={cards}
                forms={forms}
                initial={undefined}
                streak={streak}
                top={(pct, count) => (
                  <FocusBar
                    pct={pct}
                    color={col}
                    count={count}
                    streak={streak}
                    exit={() => {
                      if (window.confirm("Thoát hoạt động này? Phần đã làm vẫn được tính vào lịch ôn.")) setMode(null);
                    }}
                  />
                )}
                onAnswer={(k, ok) => {
                  setStreak((n) => (ok ? n + 1 : 0));
                  if (!ok) missed.current = { ...missed.current, [k]: (missed.current[k] ?? 0) + 1 };
                  // Chỉ lần trả lời đầu của từ mới vào lịch ôn
                  if (!daTraLoi.current.has(k)) {
                    daTraLoi.current.add(k);
                    const c = cards.find((x) => x.wordKey === k);
                    if (c) void recordVocabReview({ outcome: { kind: "quiz", word: c.word, correct: ok, quizType: mode } });
                  }
                }}
                onDone={onDone}
              />
            </div>
          </div>
        </Wrap>
      </MotionConfig>
    );
  }

  // ── Tóm tắt một hoạt động ─────────────────────────────────────────────────
  if (xong) {
    const tiepTheo = MODE_ORDER.find((t) => t !== xong.mode && (soTu[t] ?? 0) > 0 && diem[t] === undefined) ?? null;
    const state = { ...emptyState(), learnDone: true, started: true, modes: { [xong.mode]: { ...xong.ms, done: true } }, missed: xong.missed };
    return (
      <MotionConfig reducedMotion="user">
        <Wrap>
          <div className="hw-focus journal-paper">
            <div className="mx-auto w-full px-4 pt-6 pb-16" style={{ maxWidth: 560 }}>
              <ModeSummary mode={xong.mode} state={state} cards={cards} next={tiepTheo} onNext={() => (tiepTheo ? batDau(tiepTheo) : setXong(null))} />
              <div className="flex flex-col items-center gap-3 mt-5">
                {xp && xp.xp > 0 && (
                  <span className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full font-extrabold" style={{ background: "linear-gradient(135deg, #FACC15, #F97316)", color: "#fff" }}>
                    <Sparkles size={16} /> +{xp.xp} XP
                  </span>
                )}
                <BigButton onClick={() => setXong(null)} soft>
                  Chọn hoạt động khác
                </BigButton>
              </div>
            </div>
          </div>
        </Wrap>
      </MotionConfig>
    );
  }

  // ── Chọn hoạt động ────────────────────────────────────────────────────────
  const daLam = MODE_ORDER.filter((t) => diem[t] !== undefined && (soTu[t] ?? 0) > 0).length;
  const coThe = MODE_ORDER.filter((t) => (soTu[t] ?? 0) > 0).length;
  return (
    <div className="flex flex-col gap-5 max-w-3xl" style={{ color: "var(--text-primary)" }}>
      <div className="flex items-center gap-2">
        <button type="button" onClick={onExit} className="text-sm font-semibold flex items-center gap-1" style={{ minHeight: 44, color: "var(--text-muted)" }}>
          <ArrowLeft size={16} /> {title}
        </button>
      </div>
      <div>
        <h1 className="hand leading-tight" style={{ fontSize: "clamp(1.6rem, 1.2rem + 1.5vw, 2.2rem)" }}>
          Luyện nhớ
        </h1>
        <p className="text-sm mt-1" style={{ color: "var(--text-muted)" }}>
          Chọn một hoạt động · chạy qua cả {cards.length} từ, sai thì hỏi lại tới khi đúng · đã làm {daLam}/{coThe}
        </p>
      </div>

      {NHOM.map((g) => (
        <section key={g.ten}>
          <p className="text-xs font-extrabold uppercase tracking-wider mb-2" style={{ color: "var(--text-muted)" }}>
            {g.ten}
          </p>
          <div className="grid gap-3 grid-cols-2 sm:grid-cols-4">
            {g.modes.map((t, i) => {
              const n = soTu[t] ?? 0;
              const col = modeColor(t);
              const p = diem[t];
              const tat = n === 0;
              return (
                <motion.button
                  key={t}
                  type="button"
                  disabled={tat}
                  onClick={() => batDau(t)}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.03 }}
                  className="relative p-3.5 flex flex-col gap-1.5 text-left disabled:opacity-50"
                  style={{ minHeight: 112, borderRadius: 22, background: "var(--bg-elevated)", border: `1.5px solid ${p !== undefined ? col.c : "var(--border)"}` }}
                >
                  <span className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: tat ? "var(--border)" : `linear-gradient(135deg, ${col.c}, ${col.d})`, color: "#fff" }}>
                    {tat ? <Lock size={16} /> : <ModeIcon mode={t} size={18} />}
                  </span>
                  <span className="font-extrabold text-sm leading-snug">{LABEL[t]}</span>
                  <span className="text-xs" style={{ color: "var(--text-muted)" }}>
                    {tat ? (LY_DO[t] ?? "Chưa đủ thẻ") : `${n} từ`}
                  </span>
                  {p !== undefined && !tat && (
                    <span className="absolute top-3 right-3 inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-[11px] font-extrabold" style={{ background: col.c, color: "#fff" }}>
                      <Check size={11} strokeWidth={3} /> {p}%
                    </span>
                  )}
                </motion.button>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
}
