"use client";

/**
 * Bài tập từ vựng dạng gói — HV mở MỘT link:
 *   1. Học: lật từng thẻ (tự chép vào vở). Lật hết → màn "Xong phần Học".
 *   2. Luyện nhớ: bấm "Bắt đầu" (từ đây không xem lại thẻ). Các hoạt động mở
 *      khoá lần lượt; mỗi hoạt động hỏi đủ mọi từ, sai thì hỏi lại ở cuối tới
 *      khi đúng. Xong hoạt động → màn tóm tắt → hoạt động kế.
 *   3. Xong hết → server tự tick mục BTVN, thêm bộ vào sổ. VDTV là link ngoài.
 *
 * Tiến độ lưu lên server (debounce + lúc rời trang) nên thoát giữa chừng mở
 * lại vào đúng chỗ. Xem lib/vocab/hw-pack.ts.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import MatchGame from "@/components/vocab/games/MatchGame";
import RainGame from "@/components/vocab/games/RainGame";
import { isGameMode, type GameMode } from "@/lib/vocab/review-run";
import { Countdown, RankBar, WaitingRoom, useRace } from "./Race";
import {
  fromCard,
  type SessionWord,
} from "@/components/vocab/session/SessionRunner";
import { WordLookupOff } from "@/components/shared/WordLookupProvider";
import type { QuizType } from "@/lib/vocab/quiz";
import type { CardRow, WordFormRow } from "@/lib/vocab/client";
import { normState, type PackState } from "@/lib/vocab/hw-pack";
import { ActivityRail, FocusBar, Header, Wrap, modeColor } from "@/components/vocab/kit/ui";
import LearnStage from "./LearnStage";
import PracticeRunner, { tron } from "./PracticeRunner";
import { Complete, LearnDone, ModeSummary } from "./Screens";

interface Xp {
  gained: number;
  totalXp: number;
  levelUp: boolean;
}

/** Chuỗi đúng liên tiếp: mốc mỗi 5 câu thì hiện lời khen. */
const MOC = 5;

/** Đọc đồng hồ ngoài component — chỉ gọi trong handler. */
const bayGio = () => Date.now();

interface Data {
  hwId: string;
  deckId: string;
  title: string;
  due: string;
  modes: QuizType[];
  cards: CardRow[];
  forms: WordFormRow[];
  state: PackState;
  done: boolean;
  vdtv: string | null;
  /** Gói "Giao ôn tập": bỏ lật thẻ */
  skipLearn?: boolean;
  /** Gói "Giao ôn tập": id cuộc đua — điểm từng câu gửi về đó */
  review?: string | null;
}

export default function VocabHomework({
  deckId,
  hwId,
  live = false,
}: {
  deckId: string;
  hwId: string | null;
  /** Vào bằng mã phòng trên lớp → có phòng chờ, cả lớp xuất phát cùng lúc */
  live?: boolean;
}) {
  const [data, setData] = useState<Data | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [state, setState] = useState<PackState | null>(null);
  const [done, setDone] = useState(false);
  const [saveErr, setSaveErr] = useState(false);
  /** Vừa xong hoạt động này — đang hiện màn tóm tắt. */
  const [justDone, setJustDone] = useState<QuizType | null>(null);
  /**
   * Đang hiện màn "Xong phần Học". Chỉ bật khi HV bấm "Xong phần Học →" (hoặc
   * mở lại bài đã lật hết) — không tự nhảy lúc vừa lật thẻ cuối, kẻo HV chưa
   * kịp đọc mặt sau.
   */
  const [learnDoneScreen, setLearnDoneScreen] = useState(false);
  /** Từ cho game ghép cặp (đã xáo); null = không chơi. */
  const [bonus, setBonus] = useState<SessionWord[] | null>(null);
  const [xp, setXp] = useState<Xp | null>(null);
  /** Chuỗi đúng liên tiếp trong lần mở trang này (sai thì về 0). */
  const [streak, setStreak] = useState(0);
  const [toast, setToast] = useState<number | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | undefined>(
    undefined,
  );

  const stateRef = useRef<PackState | null>(null);
  // ── Cuộc đua (gói "Giao ôn tập") ──
  const { rank, gui, xuatPhat } = useRace(data?.review ?? null, live);
  /** Lúc câu hiện tại hiện ra — đo thời gian trả lời */
  const lucHien = useRef(0);
  /** Kết quả lượt game vừa chơi, chờ HV bấm thoát để tính xong hoạt động */
  const ketQuaGame = useRef<{ seconds?: number; cleared?: number } | null>(null);
  const daBaoXong = useRef(false);
  const tatCaXong = !!data && !!state && state.started && data.modes.every((m) => state.modes[m]?.done);
  useEffect(() => {
    if (!tatCaXong || !data?.review || daBaoXong.current) return;
    daBaoXong.current = true;
    void gui({ kind: "done" });
  }, [tatCaXong, data?.review, gui]);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const dirty = useRef(false);

  useEffect(() => {
    let huy = false;
    fetch(
      `/api/vocab/hw/${encodeURIComponent(deckId)}${hwId ? `?hw=${encodeURIComponent(hwId)}` : ""}`,
      {
        cache: "no-store",
      },
    )
      .then(async (r) => {
        const d = (await r.json().catch(() => ({}))) as Data & {
          error?: string;
        };
        if (!r.ok) throw new Error(d.error ?? "Không mở được bài tập");
        return d;
      })
      .then((d) => {
        if (huy) return;
        const s = normState(d.state);
        // Gói ôn tập bỏ lật thẻ: vào thẳng Luyện nhớ
        if (d.skipLearn && !s.started) {
          s.learnDone = true;
          s.started = true;
        }
        stateRef.current = s;
        setData(d);
        setState(s);
        setDone(d.done);
        setLearnDoneScreen(d.cards.every((c) => s.flipped.includes(c.wordKey)));
      })
      .catch((e: Error) => !huy && setErr(e.message));
    return () => {
      huy = true;
    };
  }, [deckId, hwId]);

  const send = useCallback(
    async (keepalive = false) => {
      const s = stateRef.current;
      if (!s || !data || !dirty.current) return;
      dirty.current = false;
      try {
        const r = await fetch(
          `/api/vocab/hw/${encodeURIComponent(data.deckId)}`,
          {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ hw: data.hwId, state: s }),
            keepalive,
          },
        );
        if (!r.ok) throw new Error();
        const d = (await r.json()) as { done?: boolean; xp?: Xp | null };
        setSaveErr(false);
        if (d.done) setDone(true);
        if (d.xp) setXp(d.xp);
      } catch {
        dirty.current = true;
        if (!keepalive) setSaveErr(true);
      }
    },
    [data],
  );

  const commit = useCallback(
    (fn: (s: PackState) => PackState, immediate = false) => {
      const cur = stateRef.current;
      if (!cur) return;
      const next = fn(cur);
      stateRef.current = next;
      setState(next);
      dirty.current = true;
      clearTimeout(timer.current);
      if (immediate) void send();
      else timer.current = setTimeout(() => void send(), 1500);
    },
    [send],
  );

  // Rời trang / ẩn tab: gửi nốt phần chưa lưu.
  useEffect(() => {
    const flush = () => {
      if (dirty.current) void send(true);
    };
    const onVis = () => document.visibilityState === "hidden" && flush();
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", onVis);
    return () => {
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", onVis);
      flush();
    };
  }, [send]);

  useEffect(() => () => clearTimeout(toastTimer.current), []);

  const onStreak = useCallback((ok: boolean) => {
    setStreak((n) => {
      const m = ok ? n + 1 : 0;
      if (ok && m % MOC === 0) {
        setToast(m);
        clearTimeout(toastTimer.current);
        toastTimer.current = setTimeout(() => setToast(null), 1800);
      }
      return m;
    });
  }, []);

  if (err) {
    return (
      <Wrap>
        <div className="text-center py-12 space-y-3">
          <p className="text-4xl">📭</p>
          <p className="text-sm" style={{ color: "var(--text-primary)" }}>
            {err}
          </p>
          <Link
            href="/journal/vocab"
            className="inline-block text-sm font-semibold"
            style={{ color: "var(--accent-primary)" }}
          >
            ← Về Nhiệm vụ
          </Link>
        </div>
      </Wrap>
    );
  }
  if (!data || !state) {
    return (
      <Wrap>
        <div className="space-y-4 py-4">
          <div
            className="h-10 w-2/3 rounded-xl animate-pulse"
            style={{ background: "var(--border)" }}
          />
          <div
            className="h-72 rounded-3xl animate-pulse"
            style={{ background: "var(--border)" }}
          />
          <div
            className="h-14 rounded-2xl animate-pulse"
            style={{ background: "var(--border)" }}
          />
        </div>
      </Wrap>
    );
  }

  // Vào bằng mã trên lớp: chờ thầy bấm Bắt đầu rồi cả lớp cùng xuất phát
  if (data.review && live && (!rank || rank.status === "lobby")) {
    return (
      <Wrap>
        <WaitingRoom rank={rank} title={data.title} />
      </Wrap>
    );
  }

  const { cards, modes } = data;
  const flippedSet = new Set(state.flipped);
  const allFlipped = cards.every((c) => flippedSet.has(c.wordKey));
  const current = modes.find((m) => !state.modes[m]?.done) ?? null;
  const step = !state.started ? 1 : current || justDone ? 2 : 3;

  if (bonus) {
    return (
      <Wrap>
        <MatchGame words={bonus} bestMs={null} onExit={() => setBonus(null)} />
      </Wrap>
    );
  }

  let screen: string;
  let content: React.ReactNode;
  if (!state.started && allFlipped && learnDoneScreen) {
    // ─── Xong phần Học ──────────────────────────────────────────────────────
    screen = "learn-done";
    content = (
      <LearnDone
        total={cards.length}
        modes={modes}
        onStart={() =>
          commit((s) => ({ ...s, learnDone: true, started: true }), true)
        }
        onReview={() => setLearnDoneScreen(false)}
      />
    );
  } else if (!state.started) {
    // ─── Bước 1: Học ────────────────────────────────────────────────────────
    screen = "learn";
    content = (
      <LearnStage
        cards={cards}
        flipped={flippedSet}
        startAt={Math.max(
          0,
          cards.findIndex((c) => !flippedSet.has(c.wordKey)),
        )}
        onFlip={(k) =>
          !flippedSet.has(k) &&
          commit(
            (s) => ({ ...s, flipped: [...s.flipped, k] }),
            cards.every((c) => c.wordKey === k || flippedSet.has(c.wordKey)),
          )
        }
        onFinish={() => setLearnDoneScreen(true)}
      />
    );
  } else if (justDone) {
    // ─── Tóm tắt một hoạt động ──────────────────────────────────────────────
    screen = `sum-${justDone}`;
    content = (
      <ModeSummary
        mode={justDone}
        state={state}
        cards={cards}
        next={current}
        onNext={() => setJustDone(null)}
      />
    );
  } else if (current && isGameMode(current)) {
    // ─── Game trong gói ôn tập: chơi hết một lượt là xong ──────────────────
    const g: GameMode = current;
    screen = `game-${g}`;
    const tu = cards.map((c) => fromCard(c, undefined));
    const thoat = () => {
      const r = ketQuaGame.current;
      if (!r) return; // chưa chơi xong lượt nào
      ketQuaGame.current = null;
      const xong = modes.filter((m) => m !== g && state.modes[m]?.done).length + 1;
      if (data.review) void gui({ kind: "game", game: g, ...r, progress: Math.min(99, Math.round((xong / modes.length) * 100)) });
      commit((s) => ({ ...s, modes: { ...s.modes, [g]: { first: {}, cleared: [], done: true } } }), true);
    };
    content =
      g === "game-match" ? (
        <MatchGame words={tu} bestMs={null} onExit={thoat} onDone={(r) => (ketQuaGame.current = { seconds: r.seconds })} />
      ) : (
        <RainGame words={tu} best={null} onExit={thoat} onDone={(r) => (ketQuaGame.current = { cleared: r.cleared })} />
      );
  } else if (current) {
    // ─── Bước 2: Luyện nhớ ──────────────────────────────────────────────────
    const mode: QuizType = current;
    screen = `mode-${mode}`;
    content = (
      <>
        <WordLookupOff />
        <PracticeRunner
          mode={mode}
          index={modes.indexOf(mode)}
          total={modes.length}
          cards={cards}
          forms={data.forms}
          initial={state.modes[mode]}
          streak={streak}
          top={(pct, count) => focusTop(pct, count, mode)}
          onShow={() => {
            lucHien.current = bayGio();
          }}
          onAnswer={(k, ok, ms) => {
            onStreak(ok);
            if (data.review) {
              // Lần trả lời đầu của từ trong hoạt động này mới có điểm
              const first = !(k in (stateRef.current?.modes[mode]?.first ?? {}));
              const t = bayGio();
              const xong = modes.filter((m) => m !== mode && state.modes[m]?.done).length;
              const pct = Math.min(99, Math.round(((xong + ms.cleared.length / Math.max(1, cards.length)) / modes.length) * 100));
              void gui({ kind: "q", wordKey: k, ok, first, ms: lucHien.current ? t - lucHien.current : null, progress: pct });
            }
            commit((s) => ({
              ...s,
              modes: { ...s.modes, [mode]: ms },
              missed: ok
                ? s.missed
                : { ...s.missed, [k]: (s.missed[k] ?? 0) + 1 },
            }));
          }}
          onDone={(ms) => {
            commit(
              (s) => ({
                ...s,
                modes: { ...s.modes, [mode]: { ...ms, done: true } },
              }),
              true,
            );
            setJustDone(mode);
          }}
        />
      </>
    );
  } else {
    // ─── Hoàn thành ─────────────────────────────────────────────────────────
    screen = "complete";
    content = (
      <Complete
        state={state}
        modes={modes}
        done={done}
        xp={xp}
        vdtv={data.vdtv}
        canMatch={cards.filter((c) => c.meaningVi).length >= 6}
        onMatch={() => setBonus(tron(cards).map((c) => fromCard(c, undefined)))}
      />
    );
  }

  const practicing = state.started && (current || justDone);
  function focusTop(pct: number, count: string | undefined, mode: QuizType | null) {
    return (
      <>
        <FocusBar
          pct={pct}
          color={modeColor(mode ?? modes[0])}
          count={count}
          streak={streak}
          saveErr={saveErr}
          onRetry={() => void send()}
        />
        <div className="mb-5">
          <ActivityRail modes={modes} done={(m) => !!state!.modes[m]?.done} current={mode} />
        </div>
      </>
    );
  }
  const toastEl = (
    <AnimatePresence>
      {toast !== null && (
        <div key={toast} className="fixed inset-x-0 top-24 z-[80] flex justify-center pointer-events-none">
          <motion.div
            initial={{ opacity: 0, y: -16, scale: 0.8 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ type: "spring", stiffness: 420, damping: 20 }}
            className="px-5 py-2.5 rounded-full font-extrabold text-white text-base flex items-center gap-2"
            style={{ background: "linear-gradient(135deg,#FDBA74,#F97316)", boxShadow: "0 10px 24px -8px rgba(249,115,22,.7)" }}
          >
            🔥 {toast}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );

  if (practicing) {
    // Màn tập trung: phủ kín màn hình (che menu), chỉ còn câu hỏi + tiến độ.
    const doneCount = modes.filter((m) => state.modes[m]?.done).length;
    return (
      <MotionConfig reducedMotion="user">
        <Wrap>
          <div className="hw-focus journal-paper">
            <div className="mx-auto w-full px-4 pt-4" style={{ maxWidth: 680 }}>
              {data.review && rank && <RankBar rank={rank} />}
              {justDone && focusTop((doneCount / modes.length) * 100, undefined, null)}
              <AnimatePresence mode="wait" initial={false}>
                <motion.div
                  key={screen}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  {content}
                </motion.div>
              </AnimatePresence>
            </div>
            {toastEl}
            <Countdown key={xuatPhat} n={xuatPhat} />
          </div>
        </Wrap>
      </MotionConfig>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <Wrap>
        <Header
          title={data.title}
          due={data.due}
          step={step}
          vdtv={!!data.vdtv}
          saveErr={saveErr}
          onRetry={() => void send()}
        />
        {data.review && rank && <RankBar rank={rank} />}
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={screen}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
          >
            {content}
          </motion.div>
        </AnimatePresence>
      </Wrap>
    </MotionConfig>
  );
}
