"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { WordLookupOff } from "@/components/shared/WordLookupProvider";
import FlipCard from "@/components/vocab/FlipCard";
import { LevelBadge, SpeakButton, fmtIpa } from "@/components/vocab/home/shared";
import { recordVocabReview } from "@/lib/vocab/review-client";
import { playWord } from "@/lib/vocab/audio";
import { taoChoTrong } from "@/lib/vocab/cloze";
import { finishGame, type CardRow, type GameFinishResult, type ProgressRow, type WordRow } from "@/lib/vocab/client";
import { setSoundOn, sfx, useSoundOn } from "@/lib/vocab/sfx";

/**
 * Phiên ôn từ vựng kiểu trò chơi.
 *
 *  - Từ MỚI gặp lần đầu: thẻ học (xem cả hai mặt), rồi cuối phiên hỏi lại thật.
 *  - Từ ĐÃ GẶP: luôn phải trả lời thật — không còn tự bấm "Nhớ rồi".
 *  - Trộn dạng bài theo độ quen, không lặp một dạng hai câu liền.
 *  - Đúng liên tiếp → combo; mỗi câu đúng 10 XP × min(combo, 3) (server tính lại).
 *  - Sai → hiện đáp án, từ quay lại cuối phiên (lần học lại không ghi tiến độ).
 *  - "quick": chơi 60 giây, được bao nhiêu câu tính bấy nhiêu.
 */

export interface SessionWord {
  wordKey: string;
  word: string;
  meaningVi: string | null;
  ipa: string | null;
  pos: string | null;
  example: string | null;
  audioUrl: string | null;
  imageUrl: string | null;
  level: string | null;
  repCount: number;
  seenCount: number;
}

export function fromWordRow(w: WordRow): SessionWord {
  return {
    wordKey: w.wordKey, word: w.word, meaningVi: w.meaningVi, ipa: w.ipa, pos: w.pos, example: w.example,
    audioUrl: w.audioUrl, imageUrl: w.imageUrl, level: w.level, repCount: w.repCount, seenCount: w.seenCount,
  };
}

export function fromCard(c: CardRow, p: ProgressRow | undefined, level?: string | null): SessionWord {
  return {
    wordKey: c.wordKey, word: c.word, meaningVi: c.meaningVi, ipa: c.ipa, pos: c.pos, example: c.example,
    audioUrl: c.audioUrl, imageUrl: c.imageUrl, level: level ?? null, repCount: p?.repCount ?? 0, seenCount: p?.seenCount ?? 0,
  };
}

type Kind = "learn" | "mcq" | "cloze" | "listen" | "type" | "listenType";

const STAGE: Record<Kind, string> = {
  learn: "Từ mới · xem kỹ rồi bấm Tiếp",
  mcq: "Trắc nghiệm · chọn nghĩa",
  cloze: "Điền vào câu",
  listen: "Nghe · chọn từ",
  type: "Gõ từ · nhìn nghĩa",
  listenType: "Nghe · gõ lại từ",
};

const QUICK_SECONDS = 60;
const NORMAL_SIZE = 10;

interface Item {
  w: SessionWord;
  kind: Kind;
  /** Lượt hỏi lại sau khi sai / sau khi học từ mới: không ghi tiến độ lần nữa */
  retry: boolean;
  /** Đáp án nhiễu đã chọn sẵn để không đổi khi render lại */
  opts?: string[];
  cloze?: string | null;
}

/** Đọc đồng hồ ngoài component — chỉ dùng trong handler/interval, không trong render. */
const bayGio = () => Date.now();

const chuan = (s: string) => s.trim().toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, " ");

function tron<T>(a: T[]): T[] {
  const b = [...a];
  for (let i = b.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [b[i], b[j]] = [b[j], b[i]];
  }
  return b;
}

export default function SessionRunner({
  words,
  pool,
  title,
  onExit,
  exitLabel = "← Về sổ từ vựng",
  preset = "normal",
}: {
  words: SessionWord[];
  pool?: SessionWord[];
  title: string;
  onExit: () => void;
  exitLabel?: string;
  preset?: "normal" | "quick";
}) {
  const soundOn = useSoundOn();
  const [kho] = useState(() => (pool && pool.length > words.length ? pool : words));
  const coNghia = useMemo(() => kho.filter((w) => w.meaningVi), [kho]);

  /** Chọn dạng bài cho một từ, tránh trùng dạng câu trước. */
  const taoCau = useCallback(
    (w: SessionWord, truoc: Kind | null, retry = false): Item => {
      const khac = kho.filter((x) => x.wordKey !== w.wordKey);
      const nghiaKhac = tron(coNghia.filter((x) => x.wordKey !== w.wordKey && x.meaningVi !== w.meaningVi)).map((x) => x.meaningVi!);
      const tuKhac = tron(khac).map((x) => x.word);
      const cloze = w.example ? taoChoTrong(w.example, w.word) : null;
      const duoc: Kind[] = [];
      if (w.meaningVi && nghiaKhac.length >= 3) duoc.push("mcq");
      if (cloze && tuKhac.length >= 3) duoc.push("cloze");
      if (tuKhac.length >= 3) duoc.push("listen");
      if (w.meaningVi) duoc.push("type");
      duoc.push("listenType");
      // Độ khó tăng theo số lần đã ôn đúng
      const uuTien: Kind[] = retry
        ? ["mcq", "listen", "cloze"]
        : w.repCount <= 2
          ? ["mcq", "cloze", "listen"]
          : w.repCount <= 4
            ? ["cloze", "type", "listen", "mcq"]
            : ["type", "listenType", "cloze"];
      const chon = uuTien.filter((k) => duoc.includes(k) && k !== truoc);
      const kind = chon.length ? chon[Math.floor(Math.random() * Math.min(chon.length, 2))] : duoc.find((k) => k !== truoc) ?? "type";
      const opts =
        kind === "mcq" ? tron([w.meaningVi!, ...nghiaKhac.slice(0, 3)]) : kind === "cloze" || kind === "listen" ? tron([w.word, ...tuKhac.slice(0, 3)]) : undefined;
      return { w, kind, retry, opts, cloze };
    },
    [kho, coNghia]
  );

  const [queue, setQueue] = useState<Item[]>(() => {
    const ds = preset === "quick" ? words.slice(0, 40) : words.slice(0, NORMAL_SIZE);
    let truoc: Kind | null = null;
    const out: Item[] = [];
    for (const w of ds) {
      if (w.seenCount === 0 && w.repCount === 0) {
        out.push({ w, kind: "learn", retry: false });
        continue;
      }
      const it = taoCau(w, truoc);
      truoc = it.kind;
      out.push(it);
    }
    // Từ mới: học xong thì cuối phiên hỏi lại thật (lượt này có ghi tiến độ)
    for (const it of out.filter((x) => x.kind === "learn")) out.push(taoCau(it.w, null));
    return out;
  });
  const [pos, setPos] = useState(0);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [results, setResults] = useState<boolean[]>([]);
  const [sai, setSai] = useState<SessionWord[]>([]);
  const [xpLocal, setXpLocal] = useState(0);
  const [gain, setGain] = useState<{ xp: number; combo: number } | null>(null);
  const [dung_, setDung_] = useState(false);
  const [ketQua, setKetQua] = useState<GameFinishResult | null>(null);
  const [loiGui, setLoiGui] = useState(false);
  const [start] = useState(bayGio);
  const [now, setNow] = useState(start);
  const daGui = useRef(false);

  const item = queue[pos];
  const conGiay = preset === "quick" ? Math.max(0, QUICK_SECONDS - Math.floor((now - start) / 1000)) : null;
  // Xong khi: bấm dừng, hết câu, hoặc hết 60 giây — suy ra luôn, không cần effect
  const done = dung_ || pos >= queue.length || (conGiay !== null && conGiay <= 0);

  // Đồng hồ cho chế độ 60 giây
  useEffect(() => {
    if (preset !== "quick" || done) return;
    const t = setInterval(() => setNow(bayGio()), 250);
    return () => clearInterval(t);
  }, [preset, done]);

  const ketThuc = useCallback(() => setDung_(true), []);

  // Gửi kết quả một lần khi xong
  useEffect(() => {
    if (!done || daGui.current) return;
    daGui.current = true;
    sfx.finish();
    if (results.length === 0) return;
    finishGame({ kind: "session", results, preset })
      .then(setKetQua)
      .catch(() => setLoiGui(true));
  }, [done, results, preset]);

  /** Ghi một câu trả lời: tiến độ SRS (lượt đầu), combo, XP, hàng đợi. */
  const traLoi = useCallback(
    async (dung: boolean, answerMs?: number) => {
      if (!item) return;
      if (item.kind === "learn") {
        setPos((p) => p + 1);
        return;
      }
      if (!item.retry) {
        const quizType =
          item.kind === "mcq" ? "word-to-meaning" : item.kind === "cloze" ? "cloze-to-word" : item.kind === "listen" ? "listen-to-word" : item.kind === "type" ? "meaning-to-typing" : "listen-to-typing";
        void recordVocabReview({ outcome: { kind: "quiz", word: item.w.word, correct: dung, answerMs, quizType } });
        setResults((r) => [...r, dung]);
        if (dung) {
          const c = combo + 1;
          const xp = 10 * Math.min(c, 3);
          setCombo(c);
          setBestCombo((b) => Math.max(b, c));
          setXpLocal((x) => x + xp);
          setGain({ xp, combo: c });
          if (c >= 2) sfx.combo(c);
          else sfx.correct();
        } else {
          setCombo(0);
          setGain(null);
          sfx.wrong();
          setSai((s) => (s.some((x) => x.wordKey === item.w.wordKey) ? s : [...s, item.w]));
        }
      } else {
        if (dung) sfx.correct();
        else sfx.wrong();
      }
      if (!dung && queue.filter((q) => q.w.wordKey === item.w.wordKey).length < 3) {
        setQueue((q) => [...q, taoCau(item.w, q[q.length - 1]?.kind ?? null, true)]);
      }
    },
    [item, combo, queue, taoCau]
  );

  const tiep = useCallback(() => {
    setGain(null);
    setPos((p) => p + 1);
  }, []);

  // ── Tổng kết ──────────────────────────────────────────────────────────────
  if (done || !item) {
    const dung = results.filter(Boolean).length;
    const xp = ketQua?.xp ?? xpLocal;
    return (
      <div className="max-w-xl mx-auto flex flex-col gap-4 text-center">
        <style>{CSS}</style>
        <p className="hand text-3xl mt-4" style={{ color: "var(--text-primary)" }}>
          {preset === "quick" ? "Hết giờ!" : "Xong phiên!"}
        </p>
        <p className="text-5xl font-extrabold vs-pop" style={{ color: "var(--accent-primary)" }}>+{xp} XP</p>
        {ketQua?.capped && <p className="text-xs" style={{ color: "var(--text-muted)" }}>Đã chạm trần XP game hôm nay — vẫn ôn tiếp được, chỉ không cộng thêm XP.</p>}
        <div className="flex gap-2 justify-center flex-wrap">
          {ketQua?.record && <span className="vs-chip" style={{ background: "#3A2A1F", color: "#F0A36B" }}>Kỷ lục mới: combo ×{bestCombo}</span>}
          {ketQua && ketQua.streak > 0 && <span className="vs-chip" style={{ background: "rgba(217,119,63,.16)", color: "var(--accent-primary)" }}>Chuỗi {ketQua.streak} ngày</span>}
        </div>
        <div className="grid grid-cols-3 gap-2">
          <Stat so={`${dung}/${results.length}`} nhan="Đúng" />
          <Stat so={`×${bestCombo}`} nhan="Combo cao nhất" />
          <Stat so={ketQua?.rank ? `#${ketQua.rank}` : "—"} nhan="Hạng tuần" />
        </div>
        {ketQua && (
          <div
            className="rounded-2xl px-4 py-3 text-sm font-semibold text-left"
            style={
              ketQua.todayXp >= ketQua.goal
                ? { background: "rgba(74,124,89,.15)", color: "var(--accent-green)" }
                : { background: "var(--bg-elevated)", color: "var(--text-primary)", border: "1px solid var(--border)" }
            }
          >
            {ketQua.todayXp >= ketQua.goal
              ? `Đã đạt mục tiêu hôm nay (${ketQua.goal} XP). Mai ôn tiếp để giữ chuỗi!`
              : `Hôm nay ${ketQua.todayXp}/${ketQua.goal} XP — còn ${ketQua.goal - ketQua.todayXp} XP là đạt mục tiêu.`}
          </div>
        )}
        {loiGui && <p className="text-xs" style={{ color: "var(--text-muted)" }}>Chưa gửi được XP (mất mạng?). Tiến độ từng từ vẫn được giữ.</p>}
        {sai.length > 0 && (
          <div className="rounded-2xl p-4 text-left text-sm flex flex-col gap-1" style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)", color: "var(--text-primary)" }}>
            <p className="font-bold mb-1">Cần chú ý</p>
            {sai.map((w) => (
              <p key={w.wordKey}>
                <b style={{ fontFamily: "Lora, serif" }}>{w.word}</b> — {w.meaningVi ?? "—"}
              </p>
            ))}
          </div>
        )}
        <button type="button" onClick={onExit} className="rounded-xl font-bold" style={{ minHeight: 52, background: "var(--accent-primary)", color: "#fff" }}>
          {exitLabel}
        </button>
      </div>
    );
  }

  // ── Trong phiên ───────────────────────────────────────────────────────────
  const soTu = new Set(queue.map((q) => q.w.wordKey)).size;
  const xong = new Set(queue.slice(0, pos).filter((q) => q.kind !== "learn").map((q) => q.w.wordKey)).size;

  return (
    <div className="max-w-xl mx-auto flex flex-col gap-3">
      <style>{CSS}</style>
      <WordLookupOff />
      <div className="flex items-center gap-2">
        <button type="button" onClick={ketThuc} aria-label="Dừng phiên" className="w-11 h-11 rounded-xl flex items-center justify-center" style={{ color: "var(--text-primary)" }}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
        <div className="flex-1 h-2.5 rounded-full overflow-hidden" style={{ background: "var(--border)" }}>
          <div
            className="h-full transition-all"
            style={{
              width: conGiay !== null ? `${(conGiay / QUICK_SECONDS) * 100}%` : `${(xong / Math.max(1, soTu)) * 100}%`,
              background: conGiay !== null && conGiay <= 10 ? "#9A3B12" : "var(--accent-primary)",
            }}
          />
        </div>
        {conGiay !== null && <span className="text-sm font-extrabold tabular-nums w-9 text-right">{conGiay}s</span>}
        <span className="vs-chip" style={combo >= 2 ? { background: "#D9773F", color: "#fff" } : { background: "var(--bg-secondary)", color: "var(--text-muted)" }}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2c1 4 5 5.5 5 10a5 5 0 01-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3-1-5 1-8.5z" /></svg>×{combo}
        </span>
        <button
          type="button"
          onClick={() => setSoundOn(!soundOn)}
          aria-label={soundOn ? "Tắt âm thanh" : "Bật âm thanh"}
          className="w-10 h-10 rounded-xl flex items-center justify-center"
          style={{ border: "1px solid var(--border)", color: "var(--text-primary)" }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M4 10v4h4l5 4V6L8 10H4z" />
            {soundOn ? <path d="M16 9a4 4 0 010 6M19 6a8 8 0 010 12" /> : <path d="M17 9l5 6M22 9l-5 6" />}
          </svg>
        </button>
      </div>
      <div className="flex items-center justify-between text-xs font-extrabold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>
        <span>{item.retry ? "Hỏi lại" : STAGE[item.kind]}</span>
        <span style={{ color: "var(--accent-primary)" }}>{xpLocal} XP</span>
      </div>

      <div className="relative">
        {gain && (
          <span key={`${pos}-g`} className="vs-gain">
            +{gain.xp} XP{gain.combo >= 2 ? ` · ×${Math.min(gain.combo, 3)}` : ""}
          </span>
        )}
        {item.kind === "learn" && <LearnEx key={pos} w={item.w} onNext={() => traLoi(true)} />}
        {(item.kind === "mcq" || item.kind === "cloze" || item.kind === "listen") && (
          <ChoiceEx key={pos} item={item} onAnswer={traLoi} onNext={tiep} />
        )}
        {(item.kind === "type" || item.kind === "listenType") && <TypeEx key={pos} item={item} onAnswer={traLoi} onNext={tiep} />}
      </div>
      <p className="text-center text-xs" style={{ color: "var(--text-muted)" }}>{title}</p>
    </div>
  );
}

const CSS = `
.vs-chip{display:inline-flex;align-items:center;gap:3px;padding:5px 10px;border-radius:99px;font-weight:800;font-size:13px}
.vs-gain{position:absolute;top:-14px;right:10px;z-index:3;padding:6px 12px;border-radius:99px;background:#3F7A4F;color:#fff;font-weight:800;font-size:14px;animation:vs-pop .4s ease-out}
.vs-pop{animation:vs-pop .45s ease-out}
.vs-shake{animation:vs-shake .3s}
@keyframes vs-pop{0%{transform:scale(.6);opacity:0}60%{transform:scale(1.12);opacity:1}100%{transform:scale(1)}}
@keyframes vs-shake{0%,100%{transform:none}25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}
@media (prefers-reduced-motion: reduce){.vs-gain,.vs-pop,.vs-shake{animation:none}}
`;

function Stat({ so, nhan }: { so: string; nhan: string }) {
  return (
    <div className="rounded-2xl py-3" style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)", color: "var(--text-primary)" }}>
      <p className="text-2xl font-extrabold">{so}</p>
      <p className="text-xs" style={{ color: "var(--text-muted)" }}>{nhan}</p>
    </div>
  );
}

// ── Dạng bài ───────────────────────────────────────────────────────────────

type Answer = (dung: boolean, answerMs?: number) => void;

function useKeys(handler: (e: KeyboardEvent) => void) {
  const ref = useRef(handler);
  useEffect(() => {
    ref.current = handler;
  });
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
      ref.current(e);
    };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, []);
}

function AnswerPanel({ w, dung }: { w: SessionWord; dung: boolean }) {
  return (
    <div
      className="rounded-2xl px-4 py-3 flex flex-col gap-1"
      style={dung ? { background: "rgba(74,124,89,.15)", color: "var(--accent-green)" } : { background: "rgba(196,98,45,.14)", color: "#8E3F14" }}
    >
      <p className="font-extrabold">{dung ? "Chính xác!" : "Chưa đúng — đáp án:"}</p>
      <p className="flex items-center gap-2 flex-wrap" style={{ color: "var(--text-primary)" }}>
        <b className="text-lg" style={{ fontFamily: "Lora, serif" }}>{w.word}</b>
        {fmtIpa(w.ipa) && <span className="text-sm" style={{ color: "var(--text-muted)" }}>{fmtIpa(w.ipa)}</span>}
        <span>= {w.meaningVi ?? "—"}</span>
        <SpeakButton word={w.word} audioUrl={w.audioUrl} size={34} />
      </p>
      {!dung && <p className="text-xs">Từ này sẽ quay lại cuối phiên.</p>}
    </div>
  );
}

function LearnEx({ w, onNext }: { w: SessionWord; onNext: () => void }) {
  const [flipped, setFlipped] = useState(false);
  useKeys((e) => {
    if (e.key === " ") {
      e.preventDefault();
      setFlipped((f) => !f);
    } else if (e.key === "Enter") {
      e.preventDefault();
      onNext();
    }
  });
  return (
    <div className="flex flex-col gap-3">
      <FlipCard
        cardKey={w.wordKey}
        flipped={flipped}
        onFlip={() => setFlipped((f) => !f)}
        height={w.imageUrl ? 330 : 280}
        overlay={<SpeakButton word={w.word} audioUrl={w.audioUrl} size={44} />}
        front={
          <>
            <span className="text-xs font-extrabold px-2 py-0.5 rounded-full" style={{ background: "rgba(217,119,63,.16)", color: "var(--accent-primary)" }}>TỪ MỚI</span>
            <span className="hand" style={{ fontSize: "2.4rem", color: "var(--accent-primary)", lineHeight: 1.1 }}>{w.word}</span>
            {fmtIpa(w.ipa) && <span className="font-mono text-sm" style={{ color: "var(--text-muted)" }}>{fmtIpa(w.ipa)}</span>}
            <LevelBadge level={w.level} prefix />
            <span className="text-xs mt-2" style={{ color: "var(--text-muted)" }}>Chạm để xem nghĩa</span>
          </>
        }
        back={
          <>
            <span className="text-2xl font-bold" style={{ color: "var(--text-primary)" }}>{w.meaningVi || "(chưa có nghĩa)"}</span>
            {w.example && (
              <span className="text-sm italic px-3 py-2 rounded-lg" style={{ background: "var(--bg-secondary)", color: "var(--text-primary)" }}>“{w.example}”</span>
            )}
          </>
        }
      />
      <button type="button" onClick={onNext} className="rounded-xl font-bold" style={{ minHeight: 52, background: "var(--accent-primary)", color: "#fff" }}>
        Đã nhớ mặt từ · Tiếp
      </button>
      <p className="text-xs text-center" style={{ color: "var(--text-muted)" }}>Cuối phiên sẽ hỏi lại từ này.</p>
    </div>
  );
}

function ChoiceEx({ item, onAnswer, onNext }: { item: Item; onAnswer: Answer; onNext: () => void }) {
  const { w, kind } = item;
  const opts = item.opts ?? [];
  const dungIdx = opts.indexOf(kind === "mcq" ? w.meaningVi! : w.word);
  const [t0] = useState(() => Date.now());
  const [chon, setChon] = useState<number | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    if (kind === "listen") playWord(w.word, w.audioUrl ?? undefined).catch(() => undefined);
    return () => clearTimeout(timer.current);
  }, [kind, w]);

  const pick = (i: number) => {
    if (chon !== null) return;
    setChon(i);
    const dung = i === dungIdx;
    onAnswer(dung, Date.now() - t0);
    // Đúng thì tự sang câu sau cho nhịp nhanh; sai thì dừng để đọc đáp án
    if (dung) timer.current = setTimeout(onNext, 850);
  };
  useKeys((e) => {
    const n = Number(e.key);
    if (chon === null && n >= 1 && n <= opts.length) pick(n - 1);
    else if (chon !== null && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      clearTimeout(timer.current);
      onNext();
    }
  });

  return (
    <div className="flex flex-col gap-2.5">
      <div className="rounded-2xl px-4 py-6 text-center flex flex-col items-center gap-2" style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)", minHeight: 150, justifyContent: "center" }}>
        {kind === "mcq" && (
          <>
            <span className="text-3xl font-bold" style={{ fontFamily: "Lora, serif", color: "var(--text-primary)" }}>{w.word}</span>
            <span className="flex items-center gap-2 text-sm" style={{ color: "var(--text-muted)" }}>
              {fmtIpa(w.ipa)} <SpeakButton word={w.word} audioUrl={w.audioUrl} size={34} />
            </span>
          </>
        )}
        {kind === "cloze" && <span className="text-lg font-semibold leading-relaxed" style={{ color: "var(--text-primary)" }}>{item.cloze}</span>}
        {kind === "listen" && (
          <>
            <button
              type="button"
              onClick={() => playWord(w.word, w.audioUrl ?? undefined)}
              aria-label="Nghe lại"
              className="w-20 h-20 rounded-full flex items-center justify-center"
              style={{ background: "#3A2A1F", color: "#F0A36B" }}
            >
              <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 10v4h4l5 4V6L8 10H4z" /><path d="M16 9a4 4 0 010 6M19 6a8 8 0 010 12" /></svg>
            </button>
            <span className="text-sm" style={{ color: "var(--text-muted)" }}>Bạn nghe thấy từ nào?</span>
          </>
        )}
      </div>
      {opts.map((o, i) => {
        const st =
          chon === null
            ? { border: "1px solid var(--border)", background: "var(--bg-elevated)", color: "var(--text-primary)" }
            : i === dungIdx
              ? { border: "2px solid var(--accent-green)", background: "rgba(74,124,89,.15)", color: "var(--text-primary)", fontWeight: 700 }
              : i === chon
                ? { border: "2px solid var(--accent-red, #B94040)", background: "rgba(185,64,64,.1)", color: "var(--text-primary)" }
                : { border: "1px solid var(--border)", background: "var(--bg-elevated)", color: "var(--text-muted)" };
        return (
          <button
            key={i}
            type="button"
            onClick={() => pick(i)}
            className={`rounded-xl px-4 text-left flex items-center gap-3 ${chon === i && i !== dungIdx ? "vs-shake" : ""}`}
            style={{ minHeight: 54, ...st }}
          >
            <span className="text-xs font-extrabold opacity-55 w-3">{i + 1}</span>
            <span className={`flex-1 ${kind === "mcq" ? "" : "font-semibold"}`} style={kind === "mcq" ? undefined : { fontFamily: "Lora, serif" }}>{o}</span>
          </button>
        );
      })}
      {chon !== null && chon !== dungIdx && (
        <>
          <AnswerPanel w={w} dung={false} />
          <button type="button" autoFocus onClick={onNext} className="rounded-xl font-bold" style={{ minHeight: 52, background: "var(--accent-primary)", color: "#fff" }}>
            Tiếp (Enter)
          </button>
        </>
      )}
    </div>
  );
}

function TypeEx({ item, onAnswer, onNext }: { item: Item; onAnswer: Answer; onNext: () => void }) {
  const { w, kind } = item;
  const listen = kind === "listenType";
  const [t0] = useState(() => Date.now());
  const [val, setVal] = useState("");
  const [kq, setKq] = useState<null | boolean>(null);
  const [goiY, setGoiY] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (listen) playWord(w.word, w.audioUrl ?? undefined).catch(() => undefined);
    inputRef.current?.focus();
  }, [listen, w]);

  const kiemTra = () => {
    if (kq !== null) return onNext();
    if (!val.trim()) return;
    const dung = chuan(val) === chuan(w.word);
    setKq(dung);
    onAnswer(dung, Date.now() - t0);
  };
  const goiYText = w.word.split(" ").map((p) => p[0] + " _".repeat(Math.max(0, p.length - 1))).join("   ");

  return (
    <div className="flex flex-col gap-2.5">
      <div className="rounded-2xl px-4 py-6 text-center flex flex-col items-center gap-2" style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)", minHeight: 150, justifyContent: "center" }}>
        {listen ? (
          <>
            <button
              type="button"
              onClick={() => playWord(w.word, w.audioUrl ?? undefined)}
              aria-label="Nghe lại"
              className="w-20 h-20 rounded-full flex items-center justify-center"
              style={{ background: "#3A2A1F", color: "#F0A36B" }}
            >
              <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 10v4h4l5 4V6L8 10H4z" /><path d="M16 9a4 4 0 010 6M19 6a8 8 0 010 12" /></svg>
            </button>
            <span className="text-sm" style={{ color: "var(--text-muted)" }}>Nghe rồi gõ lại từ</span>
          </>
        ) : (
          <>
            <span className="text-2xl font-bold" style={{ color: "var(--text-primary)" }}>{w.meaningVi}</span>
            {w.pos && <span className="text-xs" style={{ color: "var(--text-muted)" }}>{w.pos}</span>}
          </>
        )}
        {goiY && kq === null && <span className="font-mono tracking-wider" style={{ color: "var(--text-primary)" }}>{goiYText}</span>}
      </div>
      <label htmlFor="session-answer" className="sr-only">Đáp án</label>
      <input
        id="session-answer"
        ref={inputRef}
        value={val}
        onChange={(e) => kq === null && setVal(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            kiemTra();
          }
        }}
        readOnly={kq !== null}
        autoComplete="off"
        autoCapitalize="off"
        autoCorrect="off"
        spellCheck={false}
        placeholder={listen ? "Gõ từ bạn nghe được…" : "Gõ từ tiếng Anh…"}
        className={`rounded-xl px-4 text-lg outline-none ${kq === false ? "vs-shake" : ""}`}
        style={{
          minHeight: 56,
          background: "var(--bg-elevated)",
          color: "var(--text-primary)",
          border: kq === null ? "1.5px solid var(--border)" : kq ? "2px solid var(--accent-green)" : "2px solid var(--accent-red, #B94040)",
        }}
      />
      {kq !== null && <AnswerPanel w={w} dung={kq} />}
      <div className="flex gap-2">
        {kq === null && !goiY && (
          <button type="button" onClick={() => setGoiY(true)} className="rounded-xl px-4 text-sm font-semibold" style={{ minHeight: 52, border: "1px solid var(--border)", color: "var(--text-primary)" }}>
            Gợi ý
          </button>
        )}
        <button
          type="button"
          onClick={kiemTra}
          disabled={kq === null && !val.trim()}
          className="flex-1 rounded-xl font-bold disabled:opacity-50"
          style={{ minHeight: 52, background: "var(--accent-primary)", color: "#fff" }}
        >
          {kq === null ? "Kiểm tra (Enter)" : "Tiếp (Enter)"}
        </button>
      </div>
    </div>
  );
}
