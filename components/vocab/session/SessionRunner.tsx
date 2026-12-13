"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { WordLookupOff } from "@/components/shared/WordLookupProvider";
import FlipCard from "@/components/vocab/FlipCard";
import { LevelBadge, fmtIpa } from "@/components/vocab/home/shared";
import { recordVocabReview } from "@/lib/vocab/review-client";
import { playWord } from "@/lib/vocab/audio";
import { O_TRONG, taoChoTrong } from "@/lib/vocab/cloze";
import { finishGame, type CardRow, type GameFinishResult, type ProgressRow, type WordRow } from "@/lib/vocab/client";
import { sfx } from "@/lib/vocab/sfx";
import { DEFAULT_SETTINGS, type VocabSettings } from "@/lib/vocab/settings";
import { useVocabSettings } from "@/lib/vocab/useVocabSettings";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Flame, Hand, RotateCcw, Sparkles, Trophy, Volume2 } from "lucide-react";
import {
  BigButton,
  Confetti,
  CountUp,
  FocusBar,
  GREEN,
  GREEN_DARK,
  ModeIcon,
  ProgressRing,
  RED,
  RED_DARK,
  SHADOW,
  TimerChip,
  Wrap,
  modeColor,
} from "@/components/vocab/kit/ui";
import { FeedbackSheet, ListenButton, OptionTile, TypeSlots, optState, type Mau } from "@/components/vocab/kit/answer";

/**
 * Phiên ôn từ vựng kiểu Quizlet Learn.
 *
 *  - Mỗi từ phải ĐÚNG 2 LẦN mới thuộc: bước 1 nhận diện (trắc nghiệm / điền
 *    câu / nghe chọn), bước 2 nhớ lại (gõ từ). Từ đã thuộc lâu (ôn đúng ≥ 3
 *    lần theo lịch) vào thẳng bước 2, đúng 1 lần là xong.
 *  - Sai → tụt về "Chưa thuộc", hỏi lại sau 2 câu; đúng bước 1 thì bước 2
 *    đến sau khoảng 5 câu. Sai 3 lần → xem lại thẻ rồi hỏi tiếp.
 *  - Gõ sai / "Không biết" → phải gõ lại đáp án đúng mới qua câu.
 *  - Chỉ lần trả lời ĐẦU TIÊN mỗi từ ghi vào lịch ôn; các lần hỏi lại chỉ
 *    để luyện trong phiên.
 *  - XP: lần đầu 10 × combo (≤ 3); hỏi lại đúng 2 XP; thuộc hết phiên +20.
 *    Server tính lại.
 *  - "quick": 60 giây, điểm = số từ thuộc.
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

/** mcqVi = hướng Việt→Anh của câu chọn nghĩa: cho nghĩa, chọn từ. */
type Kind = "learn" | "mcq" | "mcqVi" | "cloze" | "listen" | "type" | "listenType";

/** Lời nhắc ngắn trên thẻ câu hỏi */
const TEN_DANG: Record<Kind, string> = {
  learn: "Từ mới",
  mcq: "Chọn nghĩa",
  mcqVi: "Chọn từ",
  cloze: "Chọn từ",
  listen: "Chọn từ",
  type: "Gõ từ",
  listenType: "Gõ từ",
};

/** Dạng câu ứng với dạng của Luyện nhớ — dùng chung màu và biểu tượng. */
const KIND_MODE: Record<Kind, string> = {
  learn: "learn",
  mcq: "word-to-meaning",
  mcqVi: "meaning-to-word",
  cloze: "cloze-to-word",
  listen: "listen-to-word",
  type: "meaning-to-typing",
  listenType: "listen-to-typing",
};

const mauDang = (k: Kind): Mau => (k === "learn" ? { c: GREEN, d: GREEN_DARK } : modeColor(KIND_MODE[k]));

type Cfg = VocabSettings["review"];
/** Cài đặt Ôn chụp lúc mở phiên — đổi giữa chừng không làm lệch phiên đang chạy. */
const CfgCtx = createContext<Cfg>(DEFAULT_SETTINGS.review);
const useCfg = () => useContext(CfgCtx);

const QUICK_SECONDS = 60;
const NORMAL_SIZE = 10;
const QUICK_SIZE = 40;
/** Từ ôn đúng từ chừng này lần trở lên coi như "đã thuộc lâu": chỉ cần bước gõ */
const THUOC_LAU = 3;
/** Sai bao nhiêu lần thì cho xem lại thẻ */
const XEM_LAI_SAU = 3;
/** Thưởng thuộc hết, chỉ cho phiên đủ lớn */
export const BONUS_MIN_WORDS = 5;

type Stage = 0 | 1 | 2;

interface Track {
  w: SessionWord;
  order: number;
  /** 0 chưa thuộc · 1 đang quen · 2 đã thuộc */
  stage: Stage;
  wrong: number;
  /** Đã ghi lần trả lời đầu vào lịch ôn */
  firstDone: boolean;
  /** Cần xem thẻ trước câu kế tiếp của từ này */
  learn: boolean;
  relearned: boolean;
  /** Số thứ tự câu sớm nhất được hỏi lại */
  due: number;
}

interface Item {
  id: number;
  key: string;
  kind: Kind;
  /** Mức của từ lúc ra câu */
  stage: Stage;
  wrong: number;
  relearn: boolean;
  /** Từ đã từng được xem lại thẻ (lúc ra câu) */
  daXemLai: boolean;
  opts?: string[];
  cloze?: string | null;
}

interface Engine {
  tracks: Record<string, Track>;
  step: number;
  cur: Item | null;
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

/** Khoảng cách sửa chữ (Levenshtein), dừng sớm khi đã quá 1. */
function lechMotChu(a: string, b: string): boolean {
  if (a === b || Math.abs(a.length - b.length) > 1 || b.length < 4) return false;
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  const tail = (x: string, y: string) => x === y;
  return (
    tail(a.slice(i + 1), b.slice(i + 1)) || // thay 1 chữ
    tail(a.slice(i), b.slice(i + 1)) || // thiếu 1 chữ
    tail(a.slice(i + 1), b.slice(i)) // thừa 1 chữ
  );
}

// ── Bộ máy chọn câu ─────────────────────────────────────────────────────────

/** Mức thấp nhất của từ: "đúng 1 lần là thuộc" thì mọi từ bắt đầu ngay bước cuối. */
const mucDay = (cfg: Cfg): Stage => (cfg.masterAfter === 1 ? 1 : 0);

function khoiTao(ds: SessionWord[], cfg: Cfg): Record<string, Track> {
  const tracks: Record<string, Track> = {};
  ds.forEach((w, i) => {
    if (tracks[w.wordKey]) return;
    const moi = w.seenCount === 0 && w.repCount === 0;
    tracks[w.wordKey] = {
      w,
      order: i,
      stage: cfg.masterAfter === 1 || (!moi && w.repCount >= THUOC_LAU) ? 1 : 0,
      wrong: 0,
      firstDone: false,
      learn: moi,
      relearned: false,
      due: i,
    };
  });
  return tracks;
}

function chonTu(tracks: Record<string, Track>, step: number, lastKey: string | null): Track | null {
  const con = Object.values(tracks)
    .filter((t) => t.stage < 2)
    .sort((a, b) => a.due - b.due || a.order - b.order);
  if (!con.length) return null;
  const khac = con.filter((t) => t.w.wordKey !== lastKey);
  return khac.find((t) => t.due <= step) ?? khac[0] ?? con[0];
}

export default function SessionRunner(props: {
  words: SessionWord[];
  pool?: SessionWord[];
  title: string;
  onExit: () => void;
  exitLabel?: string;
  preset?: "normal" | "quick";
}) {
  const live = useVocabSettings();
  const [cfg] = useState<Cfg>(() =>
    // Ôn nhanh 1 phút: không bấm giờ từng câu (đã có đồng hồ chung)
    props.preset === "quick" ? { ...live.review, timer: 0 } : live.review,
  );
  const size = props.preset === "quick" ? QUICK_SIZE : cfg.size === 0 ? Math.max(1, props.words.length) : cfg.size || NORMAL_SIZE;
  // Mỗi "vòng" là một phiên mới: ôn tiếp các từ còn lại, hoặc ôn lại từ khó
  const [vong, setVong] = useState(() => {
    const list = props.words.slice(0, size);
    return { id: 0, list, used: list.map((w) => w.wordKey) };
  });
  const conLai = props.words.filter((w) => !vong.used.includes(w.wordKey));
  const onMore = conLai.length
    ? () => {
        const list = conLai.slice(0, size);
        setVong((v) => ({ id: v.id + 1, list, used: [...v.used, ...list.map((w) => w.wordKey)] }));
      }
    : null;
  const onRetry = (list: SessionWord[]) => setVong((v) => ({ id: v.id + 1, list, used: v.used }));
  return (
    <CfgCtx.Provider value={cfg}>
      <PhienOn key={vong.id} {...props} words={vong.list} size={size} onMore={onMore} onRetry={onRetry} />
    </CfgCtx.Provider>
  );
}

function PhienOn({
  words,
  pool,
  onExit,
  exitLabel = "← Về sổ từ vựng",
  preset = "normal",
  size,
  onMore,
  onRetry,
}: {
  size: number;
  words: SessionWord[];
  pool?: SessionWord[];
  title: string;
  onExit: () => void;
  exitLabel?: string;
  preset?: "normal" | "quick";
  onMore: (() => void) | null;
  onRetry: (list: SessionWord[]) => void;
}) {
  const cfg = useCfg();
  const [kho] = useState(() => (pool && pool.length > words.length ? pool : words));
  const coNghia = useMemo(() => kho.filter((w) => w.meaningVi), [kho]);

  /** Ra một câu cho từ theo mức hiện tại, tránh trùng dạng câu trước. */
  const taoCau = useCallback(
    (t: Track, id: number, truoc: Kind | null): Item => {
      const w = t.w;
      const base = { id, key: w.wordKey, stage: t.stage, wrong: t.wrong, relearn: t.relearned && t.learn, daXemLai: t.relearned };
      if (t.learn) return { ...base, kind: "learn" };
      const nghiaKhac = tron(coNghia.filter((x) => x.wordKey !== w.wordKey && x.meaningVi !== w.meaningVi)).map((x) => x.meaningVi!);
      const tuKhac = tron(kho.filter((x) => x.wordKey !== w.wordKey && chuan(x.word) !== chuan(w.word))).map((x) => x.word);
      const cloze = w.example ? taoChoTrong(w.example, w.word) : null;
      const k = cfg.kinds;
      const coMcq = !!w.meaningVi && nghiaKhac.length >= 3;
      const coTu = tuKhac.length >= 3;
      const mcqKind = (): Kind => (cfg.direction === "vi-en" ? "mcqVi" : cfg.direction === "both" && Math.random() < 0.5 ? "mcqVi" : "mcq");
      const nhanDien: Kind[] = [];
      if (k.mcq && coMcq) nhanDien.push(mcqKind());
      if (k.cloze && cloze && coTu) nhanDien.push("cloze");
      if (k.listen && coTu) nhanDien.push("listen");
      const go: Kind[] = [];
      if (k.type && w.meaningVi) go.push("type", "type");
      if (k.listenType) go.push("listenType");
      // Không dạng nào bật ra được câu cho từ này (vd. chỉ bật Điền câu mà từ
      // không có ví dụ) → dùng dạng gõ/trắc nghiệm mặc định, kẻo kẹt phiên.
      const duPhong: Kind[] = w.meaningVi ? ["type"] : coTu ? ["listen"] : ["listenType"];
      const buocCuoi = t.stage >= 1;
      let ung: Kind[];
      if (!buocCuoi) ung = nhanDien.length ? nhanDien : go.length ? go : duPhong;
      else if (cfg.finalTyping) ung = go.length ? go : nhanDien.length ? nhanDien : duPhong;
      else ung = [...nhanDien, ...go].length ? [...nhanDien, ...go] : duPhong;
      const khacTruoc = ung.filter((x) => x !== truoc);
      const ds = khacTruoc.length ? khacTruoc : ung;
      const kind = ds[Math.floor(Math.random() * ds.length)];
      const opts =
        kind === "mcq"
          ? tron([w.meaningVi!, ...nghiaKhac.slice(0, 3)])
          : kind === "mcqVi" || kind === "cloze" || kind === "listen"
            ? tron([w.word, ...tuKhac.slice(0, 3)])
            : undefined;
      return { ...base, kind, opts, cloze };
    },
    [kho, coNghia, cfg]
  );

  const [eng, setEng] = useState<Engine>(() => {
    const tracks = khoiTao(words, cfg);
    const t = chonTu(tracks, 0, null);
    return { tracks, step: 0, cur: t ? taoCau(t, 0, null) : null };
  });
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);
  const [results, setResults] = useState<boolean[]>([]);
  const [extra, setExtra] = useState(0);
  const [soCau, setSoCau] = useState(0);
  const [xpLocal, setXpLocal] = useState(0);
  const [gain, setGain] = useState<{ xp: number; combo: number } | null>(null);
  const [dung_, setDung_] = useState(false);
  const [ketQua, setKetQua] = useState<GameFinishResult | null>(null);
  const [loiGui, setLoiGui] = useState(false);
  const [start] = useState(bayGio);
  const [now, setNow] = useState(start);
  const daGui = useRef(false);

  const tracks = Object.values(eng.tracks);
  const dem = { chua: 0, quen: 0, thuoc: 0 };
  for (const t of tracks) {
    if (t.stage === 2) dem.thuoc++;
    else if (t.stage === 1) dem.quen++;
    else dem.chua++;
  }
  const thuocHet = tracks.length > 0 && dem.thuoc === tracks.length;

  const item = eng.cur;
  const conGiay = preset === "quick" ? Math.max(0, QUICK_SECONDS - Math.floor((now - start) / 1000)) : null;
  // Xong khi: dừng, thuộc hết, hoặc hết 60 giây — suy ra luôn, không cần effect
  const done = dung_ || !item || (conGiay !== null && conGiay <= 0);

  useEffect(() => {
    if (preset !== "quick" || done) return;
    const t = setInterval(() => setNow(bayGio()), 250);
    return () => clearInterval(t);
  }, [preset, done]);

  // Gửi kết quả một lần khi xong
  useEffect(() => {
    if (!done || daGui.current) return;
    daGui.current = true;
    sfx.finish();
    if (results.length === 0) return;
    finishGame({ kind: "session", results, extra, allMastered: thuocHet, mastered: dem.thuoc, preset })
      .then(setKetQua)
      .catch(() => setLoiGui(true));
  }, [done, results, extra, thuocHet, dem.thuoc, preset]);

  function dungPhien() {
    const con = tracks.length - dem.thuoc;
    if (con > 0 && preset === "normal" && soCau > 0 && !window.confirm(`Thoát? Bạn còn ${con} từ chưa thuộc.`)) return;
    setDung_(true);
  }

  /** Ghi một câu trả lời: lịch ôn (lần đầu), combo, XP và mức của từ. */
  const traLoi = useCallback(
    (dung: boolean, answerMs?: number) => {
      if (!item) return;
      const t = eng.tracks[item.key];
      if (!t) return;
      if (item.kind === "learn") return;
      setSoCau((n) => n + 1);
      if (!t.firstDone) {
        const quizType =
          item.kind === "mcq" ? "word-to-meaning" : item.kind === "mcqVi" ? "meaning-to-word" : item.kind === "cloze" ? "cloze-to-word" : item.kind === "listen" ? "listen-to-word" : item.kind === "type" ? "meaning-to-typing" : "listen-to-typing";
        void recordVocabReview({ outcome: { kind: "quiz", word: t.w.word, correct: dung, answerMs, quizType } });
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
        }
      } else if (dung) {
        setExtra((n) => n + 1);
        setXpLocal((x) => x + 2);
        setGain({ xp: 2, combo: 0 });
        sfx.correct();
      } else sfx.wrong();

      setEng((e) => {
        const cu = e.tracks[item.key];
        const moi: Track = { ...cu, firstDone: true };
        if (dung) {
          moi.stage = (cu.stage + 1) as Stage;
          moi.due = e.step + 5;
        } else {
          moi.stage = mucDay(cfg);
          moi.wrong = cu.wrong + 1;
          moi.due = e.step + 3;
          if (moi.wrong >= XEM_LAI_SAU && !cu.relearned) {
            moi.learn = true;
            moi.relearned = true;
          }
        }
        return { ...e, tracks: { ...e.tracks, [item.key]: moi } };
      });
    },
    [item, eng.tracks, combo, cfg]
  );

  const tiep = useCallback(() => {
    setGain(null);
    setEng((e) => {
      if (!e.cur) return e;
      let tracks = e.tracks;
      const cu = tracks[e.cur.key];
      // Vừa xem thẻ: câu thật đến sau 2 câu khác
      if (e.cur.kind === "learn" && cu) tracks = { ...tracks, [cu.w.wordKey]: { ...cu, learn: false, due: e.step + 3 } };
      const step = e.step + 1;
      const t = chonTu(tracks, step, e.cur.key);
      return { tracks, step, cur: t ? taoCau(t, step, e.cur.kind) : null };
    });
  }, [taoCau]);

  // ── Tổng kết ──────────────────────────────────────────────────────────────
  if (done || !item) {
    const kho_ = tracks.filter((t) => t.wrong > 0).sort((a, b) => b.wrong - a.wrong);
    const doDang = tracks.filter((t) => t.stage < 2 && t.firstDone && t.wrong === 0);
    const dungDau = results.filter(Boolean).length;
    const thuong = thuocHet && tracks.length >= BONUS_MIN_WORDS;
    const xp = ketQua?.xp ?? xpLocal + (thuong ? 20 : 0);
    const pct = Math.round((dem.thuoc / Math.max(1, tracks.length)) * 100);
    const tieuDe = thuocHet ? "Thuộc hết! 🎉" : preset === "quick" ? "Hết giờ!" : pct >= 80 ? "Tốt lắm!" : "Cố thêm chút!";
    return (
      <Wrap>
        <div className="hw-focus journal-paper">
          <WordLookupOff />
          {(thuocHet || ketQua?.record) && <Confetti big={thuocHet} />}
          <div className="mx-auto px-4 pt-4 pb-16 flex flex-col items-center text-center gap-4" style={{ maxWidth: 560, color: "var(--text-primary)" }}>
            <div className="self-stretch flex justify-start">
              <button type="button" onClick={onExit} className="hw-icon-btn" aria-label="Thoát">
                <ArrowRight size={18} className="rotate-180" />
              </button>
            </div>

            {preset === "quick" ? (
              <motion.div
                initial={{ scale: 0.6, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: "spring", stiffness: 300, damping: 18 }}
                className="w-36 h-36 rounded-full flex flex-col items-center justify-center"
                style={{ background: `linear-gradient(135deg, ${GREEN}, ${GREEN_DARK})`, color: "#fff", boxShadow: `0 6px 0 ${GREEN_DARK}` }}
              >
                <span className="text-5xl font-extrabold leading-none">
                  <CountUp to={dem.thuoc} />
                </span>
                <span className="text-sm font-bold opacity-90">từ</span>
              </motion.div>
            ) : (
              <ProgressRing pct={pct} color={{ c: GREEN, d: GREEN_DARK }} />
            )}

            <div>
              <p className="text-2xl font-extrabold">{tieuDe}</p>
              {preset !== "quick" && (
                <p className="text-sm font-semibold mt-0.5" style={{ color: "var(--text-muted)" }}>
                  {dem.thuoc}/{tracks.length}
                </p>
              )}
            </div>

            <motion.div
              initial={{ y: 12, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.3 }}
              className="hw-3d flex items-center gap-2 px-6 py-3 rounded-full text-2xl font-extrabold"
              style={{ background: "linear-gradient(135deg, #FACC15, #F97316)", color: "#fff", "--edge": "#C2410C" } as React.CSSProperties}
            >
              <Sparkles size={22} /> <span>+<CountUp to={xp} /> XP</span>
            </motion.div>
            {ketQua?.capped && (
              <p className="text-xs -mt-2" style={{ color: "var(--text-muted)" }}>
                Đã chạm trần XP hôm nay
              </p>
            )}

            <div className="flex gap-2 justify-center flex-wrap">
              <Chip>✓ {dungDau}/{results.length}</Chip>
              <Chip>
                <Flame size={14} /> ×{bestCombo}
              </Chip>
              {thuong && <Chip tone="gold">+20 thưởng</Chip>}
              {ketQua?.record && (
                <Chip tone="gold">
                  <Trophy size={14} /> Kỷ lục
                </Chip>
              )}
              {ketQua && ketQua.streak > 0 && <Chip>📅 {ketQua.streak} ngày</Chip>}
            </div>

            {(kho_.length > 0 || doDang.length > 0) && (
              <div className="w-full flex flex-wrap justify-center gap-2">
                {kho_.slice(0, 8).map((t) => (
                  <WordChip key={t.w.wordKey} w={t.w} sai={t.wrong} />
                ))}
                {kho_.length > 8 && <Chip>+{kho_.length - 8}</Chip>}
                {preset !== "quick" &&
                  doDang.slice(0, Math.max(0, 8 - kho_.length)).map((t) => <WordChip key={t.w.wordKey} w={t.w} />)}
              </div>
            )}

            {ketQua && (
              <div className="w-full max-w-sm">
                <div className="flex justify-between text-xs font-bold mb-1" style={{ color: "var(--text-muted)" }}>
                  <span>
                    {Math.min(ketQua.todayXp, ketQua.goal)}/{ketQua.goal} XP
                  </span>
                  {ketQua.rank ? <span>Hạng {ketQua.rank}</span> : null}
                </div>
                <div className="h-2.5 rounded-full overflow-hidden" style={{ background: "var(--border)" }}>
                  <motion.div
                    className="h-full rounded-full"
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(100, (ketQua.todayXp / Math.max(1, ketQua.goal)) * 100)}%` }}
                    transition={{ duration: 0.9, delay: 0.4 }}
                    style={{ background: `linear-gradient(90deg, #FACC15, ${GREEN})` }}
                  />
                </div>
              </div>
            )}
            {loiGui && (
              <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                Chưa gửi được XP — tiến độ từng từ vẫn được giữ.
              </p>
            )}

            <div className="w-full flex flex-col items-center gap-3 mt-2">
              {kho_.length > 0 && (
                <BigButton onClick={() => onRetry(kho_.map((t) => t.w))} color={{ c: RED, d: RED_DARK }} pulse={!onMore}>
                  <RotateCcw size={18} /> Ôn lại {kho_.length} từ khó
                </BigButton>
              )}
              {onMore && (
                <BigButton onClick={onMore} pulse>
                  {preset === "quick" ? "Chơi tiếp 1 phút" : `Ôn tiếp ${size} từ`} <ArrowRight size={18} />
                </BigButton>
              )}
              <BigButton onClick={onExit} soft>
                {exitLabel.replace(/^←\s*/, "")}
              </BigButton>
            </div>
          </div>
        </div>
      </Wrap>
    );
  }

  // ── Trong phiên ───────────────────────────────────────────────────────────
  const t = eng.tracks[item.key];
  const n = Math.max(1, tracks.length);
  const mau = mauDang(item.kind);

  return (
    <Wrap>
      <div className="hw-focus journal-paper">
        <WordLookupOff />
        <div className="mx-auto px-4 pt-4 pb-64" style={{ maxWidth: 680, color: "var(--text-primary)" }}>
          <FocusBar
            pct={((dem.thuoc + dem.quen * 0.5) / n) * 100}
            color={mau}
            count={preset === "quick" ? undefined : `${dem.thuoc}/${n}`}
            extra={conGiay !== null ? <TimerChip s={conGiay} /> : undefined}
            streak={combo}
            exit={dungPhien}
          />

          <div className="relative">
            <AnimatePresence>
              {gain && (
                <motion.span
                  key={`${item.id}-g`}
                  initial={{ y: 8, opacity: 0, scale: 0.7 }}
                  animate={{ y: -6, opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ type: "spring", stiffness: 500, damping: 20 }}
                  className="absolute -top-3 right-3 z-10 px-3 py-1 rounded-full text-sm font-extrabold"
                  style={{ background: `linear-gradient(135deg, ${GREEN}, ${GREEN_DARK})`, color: "#fff" }}
                >
                  +{gain.xp}
                </motion.span>
              )}
            </AnimatePresence>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={item.id}
                initial={{ opacity: 0, x: 40 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -40 }}
                transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              >
                {item.kind === "learn" && t && <LearnEx w={t.w} onNext={tiep} />}
                {(item.kind === "mcq" || item.kind === "mcqVi" || item.kind === "cloze" || item.kind === "listen") && t && (
                  <ChoiceEx item={item} w={t.w} onAnswer={traLoi} onNext={tiep} />
                )}
                {(item.kind === "type" || item.kind === "listenType") && t && <TypeEx item={item} w={t.w} onAnswer={traLoi} onNext={tiep} />}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </div>
    </Wrap>
  );
}

function Chip({ children, tone }: { children: React.ReactNode; tone?: "gold" }) {
  return (
    <span
      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-sm font-extrabold tabular-nums"
      style={
        tone === "gold"
          ? { background: "linear-gradient(135deg, #FDE68A, #FACC15)", color: "#713F12" }
          : { background: "var(--bg-elevated)", border: "1px solid var(--border)", color: "var(--text-secondary)" }
      }
    >
      {children}
    </span>
  );
}

/** Từ cần xem lại: chạm để nghe. `sai` = số lần sai (tô đỏ). */
function WordChip({ w, sai }: { w: SessionWord; sai?: number }) {
  const red = !!sai;
  return (
    <button
      type="button"
      onClick={() => void playWord(w.word, w.audioUrl ?? undefined)}
      title={w.meaningVi ?? undefined}
      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-bold"
      style={
        red
          ? { background: "color-mix(in srgb, #E5484D 12%, var(--bg-elevated))", color: RED_DARK, border: "1.5px solid color-mix(in srgb, #E5484D 35%, transparent)" }
          : { background: "var(--bg-elevated)", color: "var(--text-secondary)", border: "1.5px solid var(--border)" }
      }
    >
      <Volume2 size={13} />
      {w.word}
      {red && (sai ?? 0) > 1 && <span className="text-[11px] font-extrabold opacity-75">×{sai}</span>}
    </button>
  );
}

// ── Dạng bài ───────────────────────────────────────────────────────────────

type Answer = (dung: boolean, answerMs?: number) => void;

function useKeys(handler: (e: KeyboardEvent) => void, inInputs = false) {
  const ref = useRef(handler);
  useEffect(() => {
    ref.current = handler;
  });
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (!inInputs && t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
      ref.current(e);
    };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [inInputs]);
}

/** Khung đề bài: bo 28px, phủ nhẹ màu dạng câu, nhãn ngắn ở trên. */
function DeBai({ item, children, vien, han }: { item: Item; children: React.ReactNode; vien?: boolean | null; han?: { giay: number; chay: boolean } }) {
  const mau = mauDang(item.kind);
  const cfg = useCfg();
  const soBuoc = cfg.masterAfter;
  const buoc = item.stage - mucDay(cfg);
  return (
    <motion.div
      className="relative px-5 pt-4 pb-6 mb-4 text-center overflow-hidden"
      animate={{
        boxShadow: vien === true ? `0 0 0 3px ${GREEN}, ${SHADOW}` : vien === false ? `0 0 0 3px ${RED}, ${SHADOW}` : `0 0 0 0px transparent, ${SHADOW}`,
      }}
      transition={{ duration: 0.2 }}
      style={{
        borderRadius: 28,
        background: `linear-gradient(180deg, color-mix(in srgb, ${mau.c} 10%, var(--bg-elevated)), var(--bg-elevated) 70%)`,
        border: "1px solid var(--border)",
        minHeight: 180,
      }}
    >
      <span
        className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold mb-3"
        style={{ background: `linear-gradient(135deg, ${mau.c}, ${mau.d})`, color: "#fff" }}
      >
        {item.kind === "learn" ? <Sparkles size={13} /> : <ModeIcon mode={KIND_MODE[item.kind]} size={13} />}
        {TEN_DANG[item.kind]}
        {item.kind !== "learn" && (
          soBuoc > 1 && (
            <span className="flex gap-0.5 ml-0.5" aria-label={`Bước ${buoc + 1}/${soBuoc}`}>
              {Array.from({ length: soBuoc }, (_, i) => (
                <i key={i} className="block w-2 h-2 rounded-full" style={i <= buoc ? { background: "#fff" } : { border: "1.5px solid rgba(255,255,255,.75)" }} />
              ))}
            </span>
          )
        )}
        {item.wrong > 0 && item.kind !== "learn" && <RotateCcw size={12} aria-label={`Hỏi lại, đã sai ${item.wrong} lần`} />}
      </span>
      {children}
      {han && <HanGio giay={han.giay} chay={han.chay} mau={mau} />}
    </motion.div>
  );
}

/** Vạch đếm ngược mỗi câu (chỉ để nhìn; hết giờ do setTimeout trong dạng bài lo). */
function HanGio({ giay, chay, mau }: { giay: number; chay: boolean; mau: Mau }) {
  // CSS animation thay vì framer: dừng đúng chỗ khi đã trả lời (paused), không nhảy về
  return (
    <div className="absolute left-0 right-0 bottom-0 h-1.5" style={{ background: "color-mix(in srgb, var(--border) 70%, transparent)" }} aria-hidden="true">
      <style>{"@keyframes hg-run{from{transform:scaleX(1)}to{transform:scaleX(0)}}"}</style>
      <div
        className="h-full w-full origin-left"
        style={{
          background: `linear-gradient(90deg, ${mau.c}, ${mau.d})`,
          animation: `hg-run ${giay}s linear forwards`,
          animationPlayState: chay ? "running" : "paused",
        }}
      />
    </div>
  );
}

/** Hết giờ thì gọi onHet — chỉ chạy khi bật bấm giờ và câu chưa trả lời. */
function useHanGio(chay: boolean, onHet: () => void) {
  const { timer } = useCfg();
  const ref = useRef(onHet);
  useEffect(() => {
    ref.current = onHet;
  });
  useEffect(() => {
    if (!timer || !chay) return;
    const id = setTimeout(() => ref.current(), timer * 1000);
    return () => clearTimeout(id);
  }, [timer, chay]);
  return timer ? { giay: timer, chay } : undefined;
}

const ipaNeu = (cfg: Cfg, w: SessionWord) => (cfg.showIpa ? fmtIpa(w.ipa) : null);

function TuLon({ w }: { w: SessionWord }) {
  const cfg = useCfg();
  return (
    <div className="py-2">
      <p className="hand" style={{ fontSize: "2.8rem", color: "var(--accent-primary)", lineHeight: 1.1 }}>
        {w.word}
      </p>
      {ipaNeu(cfg, w) && (
        <p className="font-mono text-sm mt-1.5" style={{ color: "var(--text-muted)" }}>
          {fmtIpa(w.ipa)}
        </p>
      )}
    </div>
  );
}

/** Đề của câu Việt→Anh: nghĩa (kèm ảnh nếu bật). */
function NghiaLon({ w }: { w: SessionWord }) {
  const cfg = useCfg();
  return (
    <div className="py-2 flex flex-col items-center gap-2">
      {cfg.showImage && w.imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={w.imageUrl} alt="" style={{ maxHeight: 120, objectFit: "contain", borderRadius: 16 }} />
      )}
      <p className="text-[1.6rem] font-bold leading-snug">{w.meaningVi}</p>
    </div>
  );
}

function CauDien({ text, mau }: { text: string; mau: Mau }) {
  return (
    <p className="text-left" style={{ fontSize: "1.12rem", lineHeight: 1.75, color: "var(--text-primary)" }}>
      {text.split(O_TRONG).map((doan, i) => (
        <span key={i}>
          {i > 0 && (
            <span className="font-bold px-2 mx-0.5 rounded-lg" style={{ color: mau.d, background: `color-mix(in srgb, ${mau.c} 14%, transparent)` }}>
              {O_TRONG}
            </span>
          )}
          {doan}
        </span>
      ))}
    </p>
  );
}

function LearnEx({ w, onNext }: { w: SessionWord; onNext: () => void }) {
  const cfg = useCfg();
  const [flipped, setFlipped] = useState(false);
  useEffect(() => {
    if (cfg.autoplay) void playWord(w.word, w.audioUrl ?? undefined).catch(() => undefined);
  }, [cfg.autoplay, w]);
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
    <div className="flex flex-col items-center gap-5">
      <div className="w-full">
        <FlipCard
          cardKey={w.wordKey}
          flipped={flipped}
          onFlip={() => setFlipped((f) => !f)}
          height={cfg.showImage && w.imageUrl ? 360 : 280}
          enter={false}
          overlay={
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                void playWord(w.word, w.audioUrl ?? undefined);
              }}
              aria-label={`Nghe ${w.word}`}
              className="w-11 h-11 rounded-full flex items-center justify-center"
              style={{ background: `linear-gradient(135deg, ${GREEN}, ${GREEN_DARK})`, color: "#fff", boxShadow: `0 3px 0 ${GREEN_DARK}` }}
            >
              <Volume2 size={20} />
            </button>
          }
          front={
            <>
              <span className="hand" style={{ fontSize: "2.4rem", color: "var(--accent-primary)", lineHeight: 1.1 }}>
                {w.word}
              </span>
              {ipaNeu(cfg, w) && (
                <span className="font-mono text-sm" style={{ color: "var(--text-muted)" }}>
                  {ipaNeu(cfg, w)}
                </span>
              )}
              <LevelBadge level={w.level} prefix />
              <Hand size={20} className="mt-3 opacity-40" aria-label="Chạm để lật" />
            </>
          }
          back={
            <>
              <span className="text-2xl font-bold" style={{ color: "var(--text-primary)" }}>
                {w.meaningVi || "—"}
              </span>
              {cfg.showImage && w.imageUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={w.imageUrl} alt="" style={{ maxHeight: 120, objectFit: "contain", borderRadius: 16 }} />
              )}
              {w.example && (
                <span className="text-sm italic px-3 py-2 rounded-2xl" style={{ background: "var(--bg-secondary)", color: "var(--text-primary)" }}>
                  “{w.example}”
                </span>
              )}
            </>
          }
        />
      </div>
      <BigButton onClick={onNext} color={{ c: GREEN, d: GREEN_DARK }} pulse={flipped}>
        Tiếp <ArrowRight size={18} />
      </BigButton>
    </div>
  );
}

function ChoiceEx({ item, w, onAnswer, onNext }: { item: Item; w: SessionWord; onAnswer: Answer; onNext: () => void }) {
  const { kind } = item;
  const opts = item.opts ?? [];
  const dungIdx = opts.indexOf(kind === "mcq" ? w.meaningVi! : w.word);
  const mau = mauDang(kind);
  const cfg = useCfg();
  const [t0] = useState(bayGio);
  const [chon, setChon] = useState<number | null>(null);
  const luc = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const nghe = useCallback(() => void playWord(w.word, w.audioUrl ?? undefined).catch(() => undefined), [w]);

  useEffect(() => {
    if (kind === "listen" || (kind === "mcq" && cfg.autoplay)) nghe();
    return () => clearTimeout(timer.current);
  }, [kind, nghe, cfg.autoplay]);

  const pick = (i: number) => {
    if (chon !== null) return;
    setChon(i);
    luc.current = bayGio();
    const dung = i === dungIdx;
    onAnswer(dung, bayGio() - t0);
    // Đúng thì tự sang câu sau cho nhịp nhanh; sai thì dừng để đọc đáp án
    if (dung) {
      if (kind !== "listen") setTimeout(nghe, 250);
      timer.current = setTimeout(onNext, 900);
    }
  };
  // Hết giờ = sai (chon = -1: hiện đáp án đúng, không ô nào bị tô đỏ)
  const han = useHanGio(chon === null, () => pick(-1));
  const next = () => {
    clearTimeout(timer.current);
    onNext();
  };
  useKeys((e) => {
    if (e.repeat) return;
    const n = Number(e.key);
    if (chon === null && n >= 1 && n <= opts.length) pick(n - 1);
    else if (chon !== null && (e.key === "Enter" || e.key === " ")) {
      e.preventDefault();
      if (bayGio() - luc.current > 250) next();
    }
  });

  return (
    <div>
      <DeBai item={item} vien={chon === null ? null : chon === dungIdx} han={han}>
        {kind === "mcq" && <TuLon w={w} />}
        {kind === "mcqVi" && <NghiaLon w={w} />}
        {kind === "cloze" && item.cloze && <CauDien text={item.cloze} mau={mau} />}
        {kind === "listen" && <ListenButton onPlay={nghe} color={mau} />}
      </DeBai>
      <div className="grid gap-3 grid-cols-1 sm:grid-cols-2">
        {opts.map((o, i) => (
          <OptionTile key={i} n={i} label={o} state={optState(i, dungIdx, chon)} picked={chon === i} color={mau} onPick={() => pick(i)} />
        ))}
      </div>
      <AnimatePresence>
        {chon !== null && (
          <FeedbackSheet
            ok={chon === dungIdx}
            title={chon === -1 ? "Hết giờ" : undefined}
            autoMs={900}
            word={w.word}
            ipa={ipaNeu(cfg, w)}
            nghia={w.meaningVi}
            onListen={nghe}
            onNext={next}
          />
        )}
      </AnimatePresence>
    </div>
  );
}

function TypeEx({ item, w, onAnswer, onNext }: { item: Item; w: SessionWord; onAnswer: Answer; onNext: () => void }) {
  const listen = item.kind === "listenType";
  const mau = mauDang(item.kind);
  const cfg = useCfg();
  const [t0] = useState(bayGio);
  const [val, setVal] = useState("");
  // null: chưa trả lời · "dung" · "sai" (gõ sai) · "bo" (bấm Không biết)
  const [kq, setKq] = useState<null | "dung" | "sai" | "bo">(null);
  const [lai, setLai] = useState("");
  const laiRef = useRef<HTMLInputElement>(null);
  const luc = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const nghe = useCallback(() => void playWord(w.word, w.audioUrl ?? undefined).catch(() => undefined), [w]);

  useEffect(() => {
    if (listen) nghe();
    return () => clearTimeout(timer.current);
  }, [listen, nghe]);

  const goLaiDung = chuan(lai) === chuan(w.word);
  const next = () => {
    clearTimeout(timer.current);
    onNext();
  };

  const nop = (v: string) => {
    if (kq !== null || !v.trim()) return;
    const dung = chuan(v) === chuan(w.word);
    setVal(v);
    setKq(dung ? "dung" : "sai");
    luc.current = bayGio();
    onAnswer(dung, bayGio() - t0);
    if (dung) {
      if (!listen) setTimeout(nghe, 250);
      timer.current = setTimeout(onNext, 950);
    } else setTimeout(() => laiRef.current?.focus(), 350);
  };
  const khongBiet = () => {
    if (kq !== null) return;
    setKq("bo");
    onAnswer(false, bayGio() - t0);
    setTimeout(() => laiRef.current?.focus(), 350);
  };
  // Enter sau khi đúng → câu sau (ô gõ đang khoá nên tự nghe phím ở đây)
  useKeys((e) => {
    if (kq === "dung" && e.key === "Enter" && bayGio() - luc.current > 250) {
      e.preventDefault();
      next();
    }
  }, true);

  const han = useHanGio(kq === null, khongBiet);
  const gan = kq === "sai" && lechMotChu(chuan(val), chuan(w.word));
  const sai = kq === "sai" || kq === "bo";

  return (
    <div>
      <DeBai item={item} vien={kq === null ? null : kq === "dung"} han={han}>
        {listen ? (
          <ListenButton onPlay={nghe} color={mau} />
        ) : (
          <div className="py-2 flex flex-col gap-2">
            {cfg.showImage && w.imageUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={w.imageUrl} alt="" className="mx-auto" style={{ maxHeight: 120, objectFit: "contain", borderRadius: 16 }} />
            )}
            <p className="text-[1.6rem] font-bold leading-snug">{w.meaningVi}</p>
            {item.cloze && (
              <p className="text-[15px] leading-relaxed" style={{ fontFamily: "Lora, serif", color: "var(--text-muted)" }}>
                “{item.cloze}”
              </p>
            )}
          </div>
        )}
      </DeBai>
      <TypeSlots
        answer={w.word}
        chon={kq === null ? null : { ok: kq === "dung", given: kq === "sai" ? val : "" }}
        color={mau}
        onSubmit={nop}
        secondary={
          <button
            type="button"
            onClick={khongBiet}
            className="hw-3d shrink-0 px-5 rounded-full font-bold text-sm"
            style={{ background: "var(--bg-elevated)", border: "2px solid var(--border)", color: "var(--text-muted)", "--edge": "var(--border)" } as React.CSSProperties}
          >
            Không biết
          </button>
        }
      />
      <AnimatePresence>
        {kq === "dung" && <FeedbackSheet ok autoMs={950} word={w.word} ipa={ipaNeu(cfg, w)} nghia={w.meaningVi} onListen={nghe} onNext={next} />}
        {sai && (
          <FeedbackSheet
            ok={false}
            title={kq === "bo" ? "Đáp án" : gan ? "Gần đúng" : undefined}
            word={w.word}
            given={kq === "sai" ? val : undefined}
            ipa={ipaNeu(cfg, w)}
            nghia={w.meaningVi}
            onListen={nghe}
            nextDisabled={!goLaiDung}
            onNext={next}
          >
            <label htmlFor="session-retype" className="sr-only">
              Gõ lại đáp án đúng
            </label>
            <input
              id="session-retype"
              ref={laiRef}
              value={lai}
              onChange={(e) => setLai(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  e.stopPropagation();
                  if (goLaiDung) next();
                }
              }}
              autoComplete="off"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              placeholder={`Gõ lại: ${w.word}`}
              className="w-full px-4 text-lg font-semibold outline-none"
              style={{
                minHeight: 52,
                borderRadius: 16,
                background: "var(--bg-elevated)",
                color: "var(--text-primary)",
                border: `2px solid ${goLaiDung ? GREEN : "var(--border)"}`,
              }}
            />
          </FeedbackSheet>
        )}
      </AnimatePresence>
    </div>
  );
}
