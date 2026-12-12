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

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import FlipCard from "@/components/vocab/FlipCard";
import MatchGame from "@/components/vocab/games/MatchGame";
import { fromCard, type SessionWord } from "@/components/vocab/session/SessionRunner";
import { WordLookupOff } from "@/components/shared/WordLookupProvider";
import { playWord } from "@/lib/vocab/audio";
import { O_TRONG } from "@/lib/vocab/cloze";
import { QUIZ_TYPES, cauChoThe, chamGo, laDangGo, laDienTu, type CauHoi, type QuizType } from "@/lib/vocab/quiz";
import type { CardRow, WordFormRow } from "@/lib/vocab/client";
import { PRACTICE_NAME, firstPct, normState, type ModeState, type PackState } from "@/lib/vocab/hw-pack";

const GREEN = "var(--accent-green, #4A7C59)";
const RED = "var(--accent-red, #B94040)";
const LABEL: Record<string, string> = Object.fromEntries(QUIZ_TYPES.map((t) => [t.id, t.nhan]));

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
}

function tron<T>(a: T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

function ddmm(day: string) {
  return `${day.slice(8, 10)}/${day.slice(5, 7)}`;
}

export default function VocabHomework({ deckId, hwId }: { deckId: string; hwId: string | null }) {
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

  const stateRef = useRef<PackState | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const dirty = useRef(false);

  useEffect(() => {
    let huy = false;
    fetch(`/api/vocab/hw/${encodeURIComponent(deckId)}${hwId ? `?hw=${encodeURIComponent(hwId)}` : ""}`, {
      cache: "no-store",
    })
      .then(async (r) => {
        const d = (await r.json().catch(() => ({}))) as Data & { error?: string };
        if (!r.ok) throw new Error(d.error ?? "Không mở được bài tập");
        return d;
      })
      .then((d) => {
        if (huy) return;
        const s = normState(d.state);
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
        const r = await fetch(`/api/vocab/hw/${encodeURIComponent(data.deckId)}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ hw: data.hwId, state: s }),
          keepalive,
        });
        if (!r.ok) throw new Error();
        const d = (await r.json()) as { done?: boolean };
        setSaveErr(false);
        if (d.done) setDone(true);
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

  if (err) {
    return (
      <Wrap>
        <div className="text-center py-12 space-y-3">
          <p className="text-3xl">📭</p>
          <p className="text-sm" style={{ color: "var(--text-primary)" }}>{err}</p>
          <Link href="/journal/missions" className="inline-block text-sm font-semibold" style={{ color: "var(--accent-primary)" }}>
            ← Về Nhiệm vụ
          </Link>
        </div>
      </Wrap>
    );
  }
  if (!data || !state) {
    return (
      <Wrap>
        <div className="space-y-3 py-6">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-16 rounded-xl animate-pulse" style={{ background: "var(--border)" }} />
          ))}
        </div>
      </Wrap>
    );
  }

  const { cards, modes } = data;
  const flippedSet = new Set(state.flipped);
  const allFlipped = cards.every((c) => flippedSet.has(c.wordKey));
  const current = modes.find((m) => !state.modes[m]?.done) ?? null;
  const step = !state.started ? 1 : current || justDone ? 2 : 3;

  const header = (
    <Header title={data.title} due={data.due} step={step} vdtv={!!data.vdtv} saveErr={saveErr} onRetry={() => void send()} />
  );

  // ─── Bước 1: Học ──────────────────────────────────────────────────────────
  if (!state.started) {
    if (allFlipped && learnDoneScreen) {
      return (
        <Wrap>
          {header}
          <div className="text-center py-8 space-y-4">
            <p className="text-5xl">🎉</p>
            <div>
              <p className="text-lg font-bold" style={{ color: GREEN }}>
                Xong phần Học · {cards.length}/{cards.length} thẻ
              </p>
              <p className="text-sm mt-1" style={{ color: "var(--text-muted)" }}>
                Chép nốt các từ vào vở nếu chưa xong nhé.
              </p>
            </div>
            <button
              onClick={() => commit((s) => ({ ...s, learnDone: true, started: true }), true)}
              className="w-full max-w-sm py-3.5 rounded-xl font-bold text-base"
              style={{ background: "var(--accent-primary)", color: "#fff" }}
            >
              Bắt đầu {PRACTICE_NAME} →
            </button>
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>
              {modes.length} hoạt động · bắt đầu rồi sẽ không xem lại thẻ được nữa
            </p>
            <button
              onClick={() => setLearnDoneScreen(false)}
              className="text-sm px-4 py-2 rounded-xl"
              style={{ color: "var(--text-primary)", background: "var(--bg-elevated)", border: "1px solid var(--border)" }}
            >
              Lật lại thẻ
            </button>
          </div>
        </Wrap>
      );
    }
    return (
      <Wrap>
        {header}
        <LearnStage
          cards={cards}
          flipped={flippedSet}
          startAt={Math.max(0, cards.findIndex((c) => !flippedSet.has(c.wordKey)))}
          onFlip={(k) => !flippedSet.has(k) && commit((s) => ({ ...s, flipped: [...s.flipped, k] }), cards.every((c) => c.wordKey === k || flippedSet.has(c.wordKey)))}
          onFinish={() => setLearnDoneScreen(true)}
        />
      </Wrap>
    );
  }

  // ─── Màn tóm tắt một hoạt động ────────────────────────────────────────────
  if (justDone) {
    const m = state.modes[justDone];
    const pct = firstPct(m);
    const sai = Object.entries(m?.first ?? {}).filter(([, ok]) => !ok).map(([k]) => cards.find((c) => c.wordKey === k));
    const idx = modes.indexOf(justDone);
    return (
      <Wrap>
        {header}
        <div className="text-center py-8 space-y-4">
          <p className="text-4xl">✅</p>
          <div>
            <p className="text-xs font-semibold" style={{ color: "var(--text-muted)" }}>
              Hoạt động {idx + 1}/{modes.length}
            </p>
            <p className="text-lg font-bold" style={{ color: "var(--text-primary)" }}>{LABEL[justDone]}</p>
            {pct !== null && (
              <p className="text-sm mt-1" style={{ color: pct >= 80 ? GREEN : "var(--text-secondary)" }}>
                Đúng ngay lần đầu {pct}% ({Object.values(m!.first).filter(Boolean).length}/{Object.keys(m!.first).length})
              </p>
            )}
          </div>
          {sai.length > 0 && (
            <div className="text-left rounded-xl p-3 mx-auto max-w-sm" style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)" }}>
              <p className="text-xs font-bold mb-1.5" style={{ color: "var(--text-muted)" }}>CẦN CHÚ Ý</p>
              <ul className="text-sm space-y-0.5">
                {sai.map((c) => c && (
                  <li key={c.wordKey} style={{ color: "var(--text-primary)" }}>
                    <b>{c.word}</b> — {c.meaningVi}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <button
            onClick={() => setJustDone(null)}
            className="w-full max-w-sm py-3.5 rounded-xl font-bold text-base"
            style={{ background: "var(--accent-primary)", color: "#fff" }}
          >
            {current ? `Tiếp: ${LABEL[current]} →` : "Xem kết quả →"}
          </button>
        </div>
      </Wrap>
    );
  }

  // ─── Bước 2: Luyện nhớ ────────────────────────────────────────────────────
  if (current) {
    return (
      <Wrap>
        <WordLookupOff />
        {header}
        <ModeDots modes={modes} state={state} current={current} />
        <PracticeRunner
          key={current}
          mode={current}
          index={modes.indexOf(current)}
          total={modes.length}
          cards={cards}
          forms={data.forms}
          initial={state.modes[current]}
          onAnswer={(k, ok, ms) =>
            commit((s) => ({
              ...s,
              modes: { ...s.modes, [current]: ms },
              missed: ok ? s.missed : { ...s.missed, [k]: (s.missed[k] ?? 0) + 1 },
            }))
          }
          onDone={(ms) => {
            commit((s) => ({ ...s, modes: { ...s.modes, [current]: { ...ms, done: true } } }), true);
            setJustDone(current);
          }}
        />
      </Wrap>
    );
  }

  // ─── Hoàn thành ───────────────────────────────────────────────────────────
  if (bonus) {
    return (
      <Wrap>
        <MatchGame words={bonus} bestMs={null} onExit={() => setBonus(null)} />
      </Wrap>
    );
  }
  const canMatch = cards.filter((c) => c.meaningVi).length >= 6;
  return (
    <Wrap>
      {header}
      <div className="text-center py-6 space-y-4">
        <p className="text-5xl">🏆</p>
        <div>
          <p className="text-lg font-bold" style={{ color: GREEN }}>Hoàn thành Học + {PRACTICE_NAME}!</p>
          <p className="text-sm mt-1" style={{ color: "var(--text-muted)" }}>
            {done ? "Bài đã được tự đánh dấu xong ở Nhiệm vụ. " : "Đang lưu kết quả… "}
            Bộ đã được thêm vào sổ từ vựng để ôn tiếp.
          </p>
        </div>
        <div className="rounded-xl p-3 mx-auto max-w-sm text-left space-y-1" style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)" }}>
          {modes.map((m) => {
            const pct = firstPct(state.modes[m]);
            return (
              <div key={m} className="flex justify-between text-sm" style={{ color: "var(--text-primary)" }}>
                <span>✓ {LABEL[m]}</span>
                <span className="tabular-nums" style={{ color: "var(--text-muted)" }}>{pct === null ? "—" : `${pct}%`}</span>
              </div>
            );
          })}
          <p className="text-[11px] pt-1" style={{ color: "var(--text-muted)" }}>% = đúng ngay lần đầu</p>
        </div>
        {data.vdtv && (
          <div className="space-y-1">
            <a
              href={data.vdtv}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-block w-full max-w-sm py-3 rounded-xl font-bold text-sm"
              style={{ background: "var(--accent-primary)", color: "#fff" }}
            >
              Bước 3: Làm VDTV ↗
            </a>
            <p className="text-xs" style={{ color: "var(--text-muted)" }}>Làm xong nhớ tick mục VDTV ở Nhiệm vụ.</p>
          </div>
        )}
        {canMatch && (
          <button
            onClick={() => setBonus(tron(cards).map((c) => fromCard(c, undefined)))}
            className="w-full max-w-sm py-3 rounded-xl font-bold text-sm"
            style={{ background: "rgba(74,124,89,.14)", color: GREEN }}
          >
            ⏱ Chơi ghép cặp tính giờ <span className="font-normal">(không bắt buộc)</span>
          </button>
        )}
        <div>
          <Link href="/journal/missions" className="inline-block text-sm font-semibold py-2" style={{ color: "var(--accent-primary)" }}>
            ← Về Nhiệm vụ
          </Link>
        </div>
      </div>
    </Wrap>
  );
}

// ─── Khung & tiêu đề ─────────────────────────────────────────────────────────

function Wrap({ children }: { children: React.ReactNode }) {
  return <div style={{ maxWidth: 640, margin: "0 auto" }} className="py-2">{children}</div>;
}

function Header({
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
    <div className="mb-4 space-y-2">
      <div className="flex items-center gap-2">
        <Link href="/journal/missions" className="text-sm px-2 py-1 rounded-lg" style={{ color: "var(--text-muted)", background: "var(--bg-elevated)" }}>
          ←
        </Link>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold" style={{ color: "var(--text-muted)" }}>Bài tập · hạn {ddmm(due)}</p>
          <p className="font-bold text-sm truncate" style={{ color: "var(--text-primary)" }}>{title}</p>
        </div>
      </div>
      <div className="flex items-center gap-1.5 text-xs">
        {steps.map((s, i) => {
          const n = i + 1;
          const on = n === step;
          const ok = n < step;
          return (
            <span key={s} className="flex items-center gap-1.5">
              {i > 0 && <span style={{ color: "var(--text-muted)" }}>›</span>}
              <span
                className="px-2 py-0.5 rounded-full font-semibold"
                style={{
                  background: on ? "var(--accent-primary)" : ok ? "rgba(74,124,89,.14)" : "var(--bg-elevated)",
                  color: on ? "#fff" : ok ? GREEN : "var(--text-muted)",
                }}
              >
                {ok ? "✓ " : `${n}. `}
                {s}
              </span>
            </span>
          );
        })}
      </div>
      {saveErr && (
        <p className="text-xs px-3 py-2 rounded-lg" style={{ background: "rgba(185,64,64,.1)", color: RED }}>
          Chưa lưu được tiến độ (mạng?).{" "}
          <button onClick={onRetry} className="underline font-semibold">Thử lại</button>
        </p>
      )}
    </div>
  );
}

function ModeDots({ modes, state, current }: { modes: QuizType[]; state: PackState; current: QuizType }) {
  return (
    <div className="flex gap-1 mb-3" aria-hidden>
      {modes.map((m) => (
        <div
          key={m}
          className="h-1.5 flex-1 rounded-full"
          title={LABEL[m]}
          style={{
            background: state.modes[m]?.done ? GREEN : m === current ? "var(--accent-primary)" : "var(--border)",
          }}
        />
      ))}
    </div>
  );
}

// ─── Học: lật thẻ ────────────────────────────────────────────────────────────

function LearnStage({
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
  const [idx, setIdx] = useState(startAt);
  const [mat, setMat] = useState(false);
  const card = cards[idx];
  const n = cards.filter((c) => flipped.has(c.wordKey)).length;
  const all = n === cards.length;

  const lat = useCallback(() => {
    setMat((f) => !f);
    onFlip(card.wordKey);
  }, [card, onFlip]);
  const toi = useCallback(
    (i: number) => {
      if (i >= cards.length) {
        if (all) onFinish();
        return;
      }
      if (i < 0) return;
      setIdx(i);
      setMat(false);
    },
    [cards.length, all, onFinish],
  );

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.target as HTMLElement)?.tagName === "INPUT") return;
      if (e.key === " ") {
        e.preventDefault();
        lat();
      } else if (e.key === "ArrowRight") toi(idx + 1);
      else if (e.key === "ArrowLeft") toi(idx - 1);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lat, toi, idx]);

  return (
    <div>
      <div className="flex justify-between text-xs mb-1.5" style={{ color: "var(--text-muted)" }}>
        <span>Thẻ {idx + 1}/{cards.length}</span>
        <span style={{ color: all ? GREEN : undefined }}>Đã lật {n}/{cards.length}</span>
      </div>
      <div className="h-1.5 rounded-full overflow-hidden mb-4" style={{ background: "var(--border)" }}>
        <div className="h-full transition-all" style={{ width: `${(n / cards.length) * 100}%`, background: all ? GREEN : "var(--accent-primary)" }} />
      </div>

      <FlipCard
        cardKey={card.id}
        flipped={mat}
        onFlip={lat}
        height={card.imageUrl ? 360 : 300}
        overlay={
          <button
            type="button"
            onClick={() => playWord(card.word, card.audioUrl ?? undefined)}
            aria-label={`Nghe ${card.word}`}
            className="w-11 h-11 rounded-full flex items-center justify-center"
            style={{ background: "var(--bg-secondary)", color: "var(--text-primary)", border: "1px solid var(--border)" }}
          >
            🔊
          </button>
        }
        front={
          <>
            <span className="hand" style={{ fontSize: "2.4rem", color: "var(--accent-primary)", lineHeight: 1.1 }}>
              {card.word}
            </span>
            {card.ipa && <span className="font-mono text-sm" style={{ color: "var(--text-muted)" }}>{card.ipa}</span>}
            {card.pos && <span className="text-xs italic" style={{ color: "var(--text-muted)" }}>{card.pos}</span>}
            <span className="text-xs mt-3" style={{ color: "var(--text-muted)" }}>
              {flipped.has(card.wordKey) ? "✓ Đã lật" : "Bấm thẻ hoặc Space để lật"}
            </span>
          </>
        }
        back={
          <>
            <span className="text-2xl font-bold" style={{ color: "var(--text-primary)" }}>
              {card.meaningVi || <span style={{ color: "var(--text-muted)" }}>(chưa có nghĩa)</span>}
            </span>
            {card.imageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={card.imageUrl} alt="" className="rounded-lg" style={{ maxHeight: 140, objectFit: "contain" }} />
            )}
            {card.example && (
              <span className="text-sm italic px-3 py-2 rounded-lg" style={{ background: "var(--bg-secondary)", color: "var(--text-primary)" }}>
                “{card.example}”
              </span>
            )}
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 mt-4">
        <button
          onClick={() => toi(idx - 1)}
          disabled={idx === 0}
          className="py-3 rounded-xl font-bold text-sm"
          style={{ background: "var(--bg-elevated)", color: "var(--text-primary)", border: "1px solid var(--border)", opacity: idx === 0 ? 0.4 : 1 }}
        >
          ← Thẻ trước
        </button>
        {idx + 1 < cards.length ? (
          <button onClick={() => toi(idx + 1)} className="py-3 rounded-xl font-bold text-sm" style={{ background: "var(--accent-primary)", color: "#fff" }}>
            Thẻ sau →
          </button>
        ) : all ? (
          <button onClick={onFinish} className="py-3 rounded-xl font-bold text-sm" style={{ background: GREEN, color: "#fff" }}>
            Xong phần Học →
          </button>
        ) : (
          <button
            onClick={() => toi(cards.findIndex((c) => !flipped.has(c.wordKey)))}
            className="py-3 rounded-xl font-bold text-sm"
            style={{ background: "var(--accent-primary)", color: "#fff" }}
          >
            Còn {cards.length - n} thẻ chưa lật →
          </button>
        )}
      </div>
      {all && idx + 1 < cards.length && (
        <button onClick={onFinish} className="w-full mt-3 py-2.5 rounded-xl font-bold text-sm" style={{ background: "rgba(74,124,89,.14)", color: GREEN }}>
          ✓ Đã lật hết — Xong phần Học
        </button>
      )}
    </div>
  );
}

// ─── Luyện nhớ: một hoạt động ────────────────────────────────────────────────

function PracticeRunner({
  mode,
  index,
  total,
  cards,
  forms,
  initial,
  onAnswer,
  onDone,
}: {
  mode: QuizType;
  index: number;
  total: number;
  cards: CardRow[];
  forms: WordFormRow[];
  initial: ModeState | undefined;
  onAnswer: (wordKey: string, correct: boolean, ms: ModeState) => void;
  onDone: (ms: ModeState) => void;
}) {
  /** Từ ra được câu dạng này — thẻ thiếu ảnh/ví dụ thì bỏ qua ở dạng đó. */
  const eligible = useMemo(
    () => cards.filter((c) => cauChoThe(c, mode, cards, forms) !== null).map((c) => c.wordKey),
    [cards, forms, mode],
  );
  const [ms, setMs] = useState<ModeState>(() => initial ?? { first: {}, cleared: [], done: false });
  const [queue, setQueue] = useState<string[]>(() => {
    const cleared = new Set(initial?.cleared ?? []);
    return tron(
      cards
        .filter((c) => cauChoThe(c, mode, cards, forms) !== null && !cleared.has(c.wordKey))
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
  const [chon, setChon] = useState<{ id: string; ok: boolean; given?: string } | null>(null);
  const [nhap, setNhap] = useState("");
  const oNhap = useRef<HTMLInputElement>(null);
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

  // Dạng nghe: tự đọc khi câu hiện ra.
  useEffect(() => {
    if (cau?.de.nghe) {
      const c = cards.find((x) => x.wordKey === cau.wordKey);
      void playWord(cau.word, c?.audioUrl ?? undefined);
    }
    if (cau && laDangGo(cau.type)) oNhap.current?.focus();
  }, [cau, cards]);

  useEffect(() => () => clearTimeout(auto.current), []);

  function traLoi(ok: boolean, id: string, given?: string) {
    if (!cau || chon) return;
    const k = cau.wordKey;
    setChon({ id, ok, given });
    const next: ModeState = {
      first: k in ms.first ? ms.first : { ...ms.first, [k]: ok },
      cleared: ok ? [...ms.cleared.filter((x) => x !== k), k] : ms.cleared,
      done: false,
    };
    setMs(next);
    onAnswer(k, ok, next);
    if (!cau.de.nghe && ok) {
      // đọc từ cho nhớ mặt âm
      const c = cards.find((x) => x.wordKey === k);
      void playWord(cau.word, c?.audioUrl ?? undefined);
    }
    if (ok) auto.current = setTimeout(() => tiep(next, ok), 900);
  }

  function tiep(s: ModeState = ms, ok = chon?.ok ?? false) {
    clearTimeout(auto.current);
    if (!cau) return;
    const [head, ...rest] = queue;
    // Sai: đưa về cuối hàng; đúng: bỏ khỏi hàng.
    const q = ok ? rest : [...rest, head];
    setQueue(q);
    setChon(null);
    setNhap("");
    if (q.length === 0) {
      setCau(null);
      xong(s);
      return;
    }
    setCau(taoCau(q[0]));
  }

  if (!cau) return null;
  const dangGo = laDangGo(cau.type);
  const cleared = ms.cleared.filter((k) => eligible.includes(k)).length;

  return (
    <div>
      <div className="flex items-baseline justify-between mb-2">
        <p className="text-sm font-bold" style={{ color: "var(--text-primary)" }}>
          {LABEL[mode]}
        </p>
        <p className="text-xs" style={{ color: "var(--text-muted)" }}>
          Hoạt động {index + 1}/{total} · đúng {cleared}/{eligible.length} từ
        </p>
      </div>
      <div className="h-1.5 rounded-full overflow-hidden mb-4" style={{ background: "var(--border)" }}>
        <div className="h-full transition-all" style={{ width: `${(cleared / Math.max(1, eligible.length)) * 100}%`, background: GREEN }} />
      </div>

      <div className="rounded-2xl p-5 mb-4 text-center" style={{ background: "var(--bg-elevated)", border: "1.5px solid var(--border)", minHeight: 150 }}>
        {cau.de.nghe && (
          <button
            onClick={() => {
              const c = cards.find((x) => x.wordKey === cau.wordKey);
              void playWord(cau.word, c?.audioUrl ?? undefined);
            }}
            className="px-5 py-3 rounded-xl text-lg font-bold"
            style={{ background: "var(--bg-secondary)", color: "var(--text-primary)" }}
          >
            🔊 Nghe lại
          </button>
        )}
        {cau.de.anh && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={cau.de.anh} alt="" className="mx-auto rounded-lg" style={{ maxHeight: 180, objectFit: "contain" }} />
        )}
        {cau.de.chu && laDienTu(cau.type) ? (
          <p className="text-left" style={{ fontSize: "1.1rem", lineHeight: 1.7, color: "var(--text-primary)" }}>
            {cau.de.chu.split(O_TRONG).map((doan, i) => (
              <span key={i}>
                {i > 0 && (
                  <span className="font-bold px-1 mx-0.5 rounded" style={{ color: "var(--accent-primary)", background: "var(--bg-secondary)", borderBottom: "2px solid var(--accent-primary)" }}>
                    {O_TRONG}
                  </span>
                )}
                {doan}
              </span>
            ))}
          </p>
        ) : cau.de.chu ? (
          <p className="hand" style={{ fontSize: "2rem", color: "var(--accent-primary)", lineHeight: 1.2 }}>{cau.de.chu}</p>
        ) : null}
      </div>

      {dangGo ? (
        <div className="space-y-3">
          <input
            ref={oNhap}
            value={nhap}
            onChange={(e) => setNhap(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== "Enter") return;
              if (chon) tiep();
              else if (nhap.trim()) traLoi(chamGo(nhap, cau.dapAn), "typed", nhap.trim());
            }}
            disabled={!!chon}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            placeholder="Gõ từ tiếng Anh…"
            className="w-full px-3 py-3 rounded-xl text-base outline-none text-center"
            style={{
              background: "var(--bg-primary)",
              border: `1.5px solid ${chon ? (chon.ok ? GREEN : RED) : "var(--border)"}`,
              color: "var(--text-primary)",
            }}
          />
          {!chon && (
            <button
              onClick={() => nhap.trim() && traLoi(chamGo(nhap, cau.dapAn), "typed", nhap.trim())}
              disabled={!nhap.trim()}
              className="w-full py-2.5 rounded-xl font-bold text-sm"
              style={{ background: "var(--accent-primary)", color: "#fff", opacity: nhap.trim() ? 1 : 0.5 }}
            >
              Kiểm tra
            </button>
          )}
        </div>
      ) : (
        <div className="grid gap-2" style={{ gridTemplateColumns: cau.phuongAn?.[0]?.imageUrl ? "1fr 1fr" : "1fr" }}>
          {cau.phuongAn!.map((p) => {
            const hienDung = !!chon && p.dung;
            const hienSai = !!chon && chon.id === p.id && !p.dung;
            return (
              <button
                key={p.id}
                onClick={() => traLoi(p.dung, p.id)}
                disabled={!!chon}
                className="px-3 py-3 rounded-xl text-sm font-semibold text-left"
                style={{
                  background: hienDung ? "rgba(74,124,89,.18)" : hienSai ? "rgba(185,64,64,.14)" : "var(--bg-elevated)",
                  border: `1.5px solid ${hienDung ? GREEN : hienSai ? RED : "var(--border)"}`,
                  color: "var(--text-primary)",
                }}
              >
                {p.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={p.imageUrl} alt="" className="w-full rounded" style={{ height: 110, objectFit: "cover" }} />
                ) : (
                  p.label
                )}
                {hienDung && " ✓"}
              </button>
            );
          })}
        </div>
      )}

      {chon && (
        <div className="mt-4">
          <p className="text-sm mb-2" style={{ color: "var(--text-primary)" }}>
            <b style={{ color: chon.ok ? GREEN : RED }}>{chon.ok ? "Đúng!" : "Chưa đúng — từ này sẽ hỏi lại."}</b>{" "}
            {cau.word}
            {cau.nghia && ` — ${cau.nghia}`}
          </p>
          <button onClick={() => tiep()} className="w-full py-2.5 rounded-xl font-bold text-sm" style={{ background: "var(--accent-primary)", color: "#fff" }}>
            Câu tiếp →
          </button>
        </div>
      )}
    </div>
  );
}
