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

type Kind = "learn" | "mcq" | "cloze" | "listen" | "type" | "listenType";

const TEN_DANG: Record<Kind, string> = {
  learn: "Từ mới",
  mcq: "Chọn nghĩa",
  cloze: "Điền vào câu",
  listen: "Nghe · chọn từ",
  type: "Gõ từ",
  listenType: "Nghe · gõ từ",
};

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

/** Tách phần khác nhau giữa hai chuỗi (giữ đầu và đuôi chung) để tô màu. */
function tachKhac(a: string, b: string): [string, string, string] {
  let p = 0;
  while (p < a.length && p < b.length && a[p] === b[p]) p++;
  let s = 0;
  while (s < a.length - p && s < b.length - p && a[a.length - 1 - s] === b[b.length - 1 - s]) s++;
  return [a.slice(0, p), a.slice(p, a.length - s), a.slice(a.length - s)];
}

// ── Bộ máy chọn câu ─────────────────────────────────────────────────────────

function khoiTao(ds: SessionWord[]): Record<string, Track> {
  const tracks: Record<string, Track> = {};
  ds.forEach((w, i) => {
    if (tracks[w.wordKey]) return;
    const moi = w.seenCount === 0 && w.repCount === 0;
    tracks[w.wordKey] = {
      w,
      order: i,
      stage: !moi && w.repCount >= THUOC_LAU ? 1 : 0,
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
  const size = props.preset === "quick" ? QUICK_SIZE : NORMAL_SIZE;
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
  return <PhienOn key={vong.id} {...props} words={vong.list} onMore={onMore} onRetry={onRetry} />;
}

function PhienOn({
  words,
  pool,
  title,
  onExit,
  exitLabel = "← Về sổ từ vựng",
  preset = "normal",
  onMore,
  onRetry,
}: {
  words: SessionWord[];
  pool?: SessionWord[];
  title: string;
  onExit: () => void;
  exitLabel?: string;
  preset?: "normal" | "quick";
  onMore: (() => void) | null;
  onRetry: (list: SessionWord[]) => void;
}) {
  const soundOn = useSoundOn();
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
      const nhanDien: Kind[] = [];
      if (w.meaningVi && nghiaKhac.length >= 3) nhanDien.push("mcq");
      if (cloze && tuKhac.length >= 3) nhanDien.push("cloze");
      if (tuKhac.length >= 3) nhanDien.push("listen");
      const go: Kind[] = w.meaningVi ? ["type", "type", "listenType"] : ["listenType"];
      const ung = t.stage === 0 && nhanDien.length ? nhanDien : go;
      const khacTruoc = ung.filter((k) => k !== truoc);
      const ds = khacTruoc.length ? khacTruoc : ung;
      const kind = ds[Math.floor(Math.random() * ds.length)];
      const opts =
        kind === "mcq" ? tron([w.meaningVi!, ...nghiaKhac.slice(0, 3)]) : kind === "cloze" || kind === "listen" ? tron([w.word, ...tuKhac.slice(0, 3)]) : undefined;
      return { ...base, kind, opts, cloze };
    },
    [kho, coNghia]
  );

  const [eng, setEng] = useState<Engine>(() => {
    const tracks = khoiTao(words);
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
          item.kind === "mcq" ? "word-to-meaning" : item.kind === "cloze" ? "cloze-to-word" : item.kind === "listen" ? "listen-to-word" : item.kind === "type" ? "meaning-to-typing" : "listen-to-typing";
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
          moi.stage = 0;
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
    [item, eng.tracks, combo]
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
    const xp = ketQua?.xp ?? xpLocal + (thuocHet && tracks.length >= BONUS_MIN_WORDS ? 20 : 0);
    const tieuDe = thuocHet ? `Thuộc hết ${tracks.length} từ!` : preset === "quick" ? `Hết giờ! Thuộc ${dem.thuoc} từ` : `Đã thuộc ${dem.thuoc}/${tracks.length} từ`;
    return (
      <div className="max-w-xl mx-auto flex flex-col gap-4 text-center" style={{ color: "var(--text-primary)" }}>
        <style>{CSS}</style>
        <p className="hand text-3xl mt-4">{tieuDe}</p>
        <p className="text-5xl font-extrabold vs-pop" style={{ color: "var(--accent-primary)" }}>+{xp} XP</p>
        {ketQua?.capped && <p className="text-xs" style={{ color: "var(--text-muted)" }}>Đã chạm trần XP game hôm nay — vẫn ôn tiếp được, chỉ không cộng thêm XP.</p>}
        <div className="flex gap-2 justify-center flex-wrap">
          {thuocHet && tracks.length >= BONUS_MIN_WORDS && <span className="vs-chip" style={{ background: "#3A2A1F", color: "#F0A36B" }}>+20 thưởng thuộc hết</span>}
          {ketQua?.record && <span className="vs-chip" style={{ background: "#3A2A1F", color: "#F0A36B" }}>Kỷ lục mới: combo ×{bestCombo}</span>}
          {ketQua && ketQua.streak > 0 && <span className="vs-chip" style={{ background: "rgba(217,119,63,.16)", color: "#8E3F14" }}>Chuỗi {ketQua.streak} ngày</span>}
        </div>
        <div className="grid grid-cols-3 gap-2">
          <Stat so={`${dungDau}/${results.length}`} nhan="đúng ngay lần đầu" />
          <Stat so={`${soCau}`} nhan="câu đã làm" />
          <Stat so={`×${bestCombo}`} nhan="combo cao nhất" />
        </div>

        {kho_.length > 0 && (
          <div className="rounded-2xl px-4 py-3 text-left flex flex-col" style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)" }}>
            <p className="text-xs font-extrabold uppercase tracking-wider mb-1" style={{ color: "var(--text-muted)" }}>Từ khó nhất phiên này</p>
            {kho_.map((t, i) => (
              <div key={t.w.wordKey} className="flex items-center gap-2 py-2" style={{ borderTop: i ? "1px solid var(--border)" : undefined, minHeight: 44 }}>
                <span className="flex-1 min-w-0">
                  <b style={{ fontFamily: "Lora, serif" }}>{t.w.word}</b> <span style={{ color: "var(--text-muted)" }}>— {t.w.meaningVi ?? "—"}</span>
                </span>
                <span className="shrink-0 text-xs font-extrabold px-2 py-0.5 rounded-full" style={t.wrong >= 2 ? { background: "rgba(185,64,64,.14)", color: "#8F2B2B" } : { background: "rgba(217,119,63,.16)", color: "#8E3F14" }}>
                  sai {t.wrong} lần
                </span>
              </div>
            ))}
          </div>
        )}
        {kho_.length > 0 && (
          <button type="button" onClick={() => onRetry(kho_.map((t) => t.w))} className="rounded-xl font-extrabold" style={{ minHeight: 52, border: "1.5px solid var(--accent-primary)", color: "var(--accent-primary)" }}>
            Ôn lại {kho_.length} từ khó này
          </button>
        )}
        {doDang.length > 0 && (
          <div className="rounded-2xl px-4 py-3 text-left text-sm flex flex-col gap-1" style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)" }}>
            <p className="font-bold">Cần chú ý · chưa thuộc xong</p>
            {doDang.map((t) => (
              <p key={t.w.wordKey}>
                <b style={{ fontFamily: "Lora, serif" }}>{t.w.word}</b> — {t.w.meaningVi ?? "—"}
              </p>
            ))}
          </div>
        )}

        {ketQua && (
          <div className="rounded-2xl px-4 py-3 text-sm font-semibold text-left" style={{ background: "#3A2A1F", color: "#FBF4EA" }}>
            {ketQua.todayXp >= ketQua.goal ? `Đã đạt mục tiêu hôm nay (${ketQua.goal} XP).` : `Hôm nay ${ketQua.todayXp}/${ketQua.goal} XP — còn ${ketQua.goal - ketQua.todayXp} XP là đạt mục tiêu.`}
            {ketQua.rank ? <span style={{ color: "#E2D2BE" }}> · Hạng {ketQua.rank} tuần này</span> : null}
          </div>
        )}
        {loiGui && <p className="text-xs" style={{ color: "var(--text-muted)" }}>Chưa gửi được XP (mất mạng?). Tiến độ từng từ vẫn được giữ.</p>}

        {onMore && (
          <button type="button" onClick={onMore} className="rounded-xl font-bold" style={{ minHeight: 52, background: "var(--accent-primary)", color: "#fff" }}>
            {preset === "quick" ? "Chơi tiếp 1 phút" : "Ôn tiếp 10 từ"}
          </button>
        )}
        <button
          type="button"
          onClick={onExit}
          className="rounded-xl font-bold"
          style={onMore ? { minHeight: 48, border: "1px solid var(--border)" } : { minHeight: 52, background: "var(--accent-primary)", color: "#fff" }}
        >
          {exitLabel}
        </button>
      </div>
    );
  }

  // ── Trong phiên ───────────────────────────────────────────────────────────
  const t = eng.tracks[item.key];
  const nhanBuoc =
    item.kind === "learn" ? (item.relearn ? "Xem lại thẻ" : "Từ mới · xem kỹ") : item.stage === 0 ? `Bước 1 · ${TEN_DANG[item.kind]}` : `Bước 2 · ${TEN_DANG[item.kind]}`;
  // Tính theo trạng thái lúc ra câu, không theo trạng thái sau khi đã chấm
  const sau = item.wrong + 1 >= XEM_LAI_SAU && !item.daXemLai ? "lát nữa xem lại thẻ rồi hỏi tiếp." : "sẽ hỏi lại sau 2 câu.";
  const ghiChuSai = item.stage > 0 ? `Từ này tụt về Chưa thuộc — ${sau}` : sau.charAt(0).toUpperCase() + sau.slice(1);
  const n = Math.max(1, tracks.length);

  return (
    <div className="max-w-xl mx-auto flex flex-col gap-3" style={{ color: "var(--text-primary)" }}>
      <style>{CSS}</style>
      <WordLookupOff />
      <div className="flex items-center gap-2">
        <button type="button" onClick={dungPhien} aria-label="Dừng phiên" className="w-11 h-11 rounded-xl flex items-center justify-center">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" /></svg>
        </button>
        <p className="flex-1 font-extrabold truncate">{title}</p>
        {conGiay !== null && (
          <span className="text-sm font-extrabold tabular-nums" style={{ color: conGiay <= 10 ? "#9A3B12" : undefined }}>
            {conGiay}s
          </span>
        )}
        <span className="vs-chip" style={combo >= 2 ? { background: "#D9773F", color: "#fff" } : { background: "var(--bg-secondary)", color: "var(--text-muted)" }}>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2c1 4 5 5.5 5 10a5 5 0 01-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3-1-5 1-8.5z" /></svg>×{combo}
        </span>
        <button
          type="button"
          onClick={() => setSoundOn(!soundOn)}
          aria-label={soundOn ? "Tắt âm thanh" : "Bật âm thanh"}
          className="w-10 h-10 rounded-xl flex items-center justify-center"
          style={{ border: "1px solid var(--border)" }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M4 10v4h4l5 4V6L8 10H4z" />
            {soundOn ? <path d="M16 9a4 4 0 010 6M19 6a8 8 0 010 12" /> : <path d="M17 9l5 6M22 9l-5 6" />}
          </svg>
        </button>
      </div>

      <div className="flex flex-col gap-1.5" aria-label={`Chưa thuộc ${dem.chua}, đang quen ${dem.quen}, đã thuộc ${dem.thuoc}`}>
        <div className="flex h-3 rounded-full overflow-hidden" style={{ background: "var(--border)" }}>
          <div className="h-full transition-all" style={{ width: `${(dem.thuoc / n) * 100}%`, background: "var(--accent-green)" }} />
          <div className="h-full transition-all" style={{ width: `${(dem.quen / n) * 100}%`, background: "#2F5D80" }} />
        </div>
        <div className="flex justify-between text-xs font-bold">
          <span className="flex items-center gap-1.5"><i className="vs-dot" style={{ background: "var(--border)", border: "1px solid var(--text-muted)" }} />Chưa thuộc {dem.chua}</span>
          <span className="flex items-center gap-1.5" style={{ color: "#2F5D80" }}><i className="vs-dot" style={{ background: "#2F5D80" }} />Đang quen {dem.quen}</span>
          <span className="flex items-center gap-1.5" style={{ color: "var(--accent-green)" }}><i className="vs-dot" style={{ background: "var(--accent-green)" }} />Đã thuộc {dem.thuoc}</span>
        </div>
      </div>

      <div className="flex items-center gap-2 flex-wrap">
        <span className="vs-chip uppercase tracking-wider" style={item.stage === 0 || item.kind === "learn" ? { background: "var(--bg-secondary)", color: "var(--text-muted)", fontSize: 11 } : { background: "rgba(47,93,128,.14)", color: "#2F5D80", fontSize: 11 }}>
          {nhanBuoc}
        </span>
        {item.wrong > 0 && item.kind !== "learn" && (
          <span className="vs-chip" style={{ background: "rgba(217,119,63,.16)", color: "#8E3F14", fontSize: 12 }}>Hỏi lại · đã sai {item.wrong} lần</span>
        )}
        <span className="ml-auto text-sm font-extrabold" style={{ color: "var(--accent-primary)" }}>{xpLocal} XP</span>
      </div>

      <div className="relative">
        {gain && (
          <span key={`${item.id}-g`} className="vs-gain">
            +{gain.xp} XP{gain.combo >= 2 ? ` · ×${Math.min(gain.combo, 3)}` : ""}
          </span>
        )}
        {item.kind === "learn" && t && <LearnEx key={item.id} w={t.w} onNext={tiep} />}
        {(item.kind === "mcq" || item.kind === "cloze" || item.kind === "listen") && t && (
          <ChoiceEx key={item.id} item={item} w={t.w} ghiChuSai={ghiChuSai} onAnswer={traLoi} onNext={tiep} />
        )}
        {(item.kind === "type" || item.kind === "listenType") && t && (
          <TypeEx key={item.id} item={item} w={t.w} ghiChuSai={ghiChuSai} onAnswer={traLoi} onNext={tiep} />
        )}
      </div>
    </div>
  );
}

const CSS = `
.vs-chip{display:inline-flex;align-items:center;gap:3px;padding:5px 10px;border-radius:99px;font-weight:800;font-size:13px}
.vs-dot{display:inline-block;width:10px;height:10px;border-radius:3px}
.vs-gain{position:absolute;top:-14px;right:10px;z-index:3;padding:6px 12px;border-radius:99px;background:#3F7A4F;color:#fff;font-weight:800;font-size:14px;animation:vs-pop .4s ease-out}
.vs-pop{animation:vs-pop .45s ease-out}
.vs-shake{animation:vs-shake .3s}
@keyframes vs-pop{0%{transform:scale(.6);opacity:0}60%{transform:scale(1.12);opacity:1}100%{transform:scale(1)}}
@keyframes vs-shake{0%,100%{transform:none}25%{transform:translateX(-6px)}75%{transform:translateX(6px)}}
@media (prefers-reduced-motion: reduce){.vs-gain,.vs-pop,.vs-shake{animation:none}}
`;

function Stat({ so, nhan }: { so: string; nhan: string }) {
  return (
    <div className="rounded-2xl py-3 px-1" style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)" }}>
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

function DapAn({ w }: { w: SessionWord }) {
  return (
    <p className="flex items-center gap-2 flex-wrap" style={{ color: "var(--text-primary)" }}>
      <b className="text-lg" style={{ fontFamily: "Lora, serif" }}>{w.word}</b>
      {fmtIpa(w.ipa) && <span className="text-sm" style={{ color: "var(--text-muted)" }}>{fmtIpa(w.ipa)}</span>}
      <span>= {w.meaningVi ?? "—"}</span>
      <SpeakButton word={w.word} audioUrl={w.audioUrl} size={34} />
    </p>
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
      <p className="text-xs text-center" style={{ color: "var(--text-muted)" }}>Lát nữa sẽ hỏi lại từ này.</p>
    </div>
  );
}

function ChoiceEx({ item, w, ghiChuSai, onAnswer, onNext }: { item: Item; w: SessionWord; ghiChuSai: string; onAnswer: Answer; onNext: () => void }) {
  const { kind } = item;
  const opts = item.opts ?? [];
  const dungIdx = opts.indexOf(kind === "mcq" ? w.meaningVi! : w.word);
  const [t0] = useState(bayGio);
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
    onAnswer(dung, bayGio() - t0);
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
            <span className="text-3xl font-bold" style={{ fontFamily: "Lora, serif" }}>{w.word}</span>
            <span className="flex items-center gap-2 text-sm" style={{ color: "var(--text-muted)" }}>
              {fmtIpa(w.ipa)} <SpeakButton word={w.word} audioUrl={w.audioUrl} size={34} />
            </span>
            <span className="text-sm font-semibold">Nghĩa của từ này là?</span>
          </>
        )}
        {kind === "cloze" && <span className="text-lg font-semibold leading-relaxed">{item.cloze}</span>}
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
            ? { border: "1px solid var(--border)", background: "var(--bg-elevated)" }
            : i === dungIdx
              ? { border: "2px solid var(--accent-green)", background: "rgba(74,124,89,.15)", fontWeight: 700 }
              : i === chon
                ? { border: "2px solid var(--accent-red, #B94040)", background: "rgba(185,64,64,.1)" }
                : { border: "1px solid var(--border)", background: "var(--bg-elevated)", color: "var(--text-muted)" };
        return (
          <button
            key={i}
            type="button"
            onClick={() => pick(i)}
            className={`rounded-xl px-4 text-left flex items-center gap-3 ${chon === i && i !== dungIdx ? "vs-shake" : ""}`}
            style={{ minHeight: 54, color: "var(--text-primary)", ...st }}
          >
            <span className="text-xs font-extrabold opacity-55 w-3">{i + 1}</span>
            <span className={`flex-1 ${kind === "mcq" ? "" : "font-semibold"}`} style={kind === "mcq" ? undefined : { fontFamily: "Lora, serif" }}>{o}</span>
          </button>
        );
      })}
      {chon !== null && chon !== dungIdx && (
        <>
          <div className="rounded-2xl px-4 py-3 flex flex-col gap-1" style={{ background: "rgba(196,98,45,.14)", color: "#8E3F14" }}>
            <p className="font-extrabold">Chưa đúng — đáp án:</p>
            <DapAn w={w} />
            <p className="text-xs">{ghiChuSai}</p>
          </div>
          <button type="button" autoFocus onClick={onNext} className="rounded-xl font-bold" style={{ minHeight: 52, background: "var(--accent-primary)", color: "#fff" }}>
            Câu tiếp (Enter)
          </button>
        </>
      )}
    </div>
  );
}

function TypeEx({ item, w, ghiChuSai, onAnswer, onNext }: { item: Item; w: SessionWord; ghiChuSai: string; onAnswer: Answer; onNext: () => void }) {
  const listen = item.kind === "listenType";
  const [t0] = useState(bayGio);
  const [val, setVal] = useState("");
  // null: chưa trả lời · "dung" · "sai" (gõ sai) · "bo" (bấm Không biết)
  const [kq, setKq] = useState<null | "dung" | "sai" | "bo">(null);
  const [lai, setLai] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const laiRef = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    if (listen) playWord(w.word, w.audioUrl ?? undefined).catch(() => undefined);
    inputRef.current?.focus();
    return () => clearTimeout(timer.current);
  }, [listen, w]);

  const goLaiDung = chuan(lai) === chuan(w.word);

  const kiemTra = () => {
    if (kq === "dung") {
      clearTimeout(timer.current);
      return onNext();
    }
    if (kq !== null) return;
    if (!val.trim()) return;
    const dung = chuan(val) === chuan(w.word);
    setKq(dung ? "dung" : "sai");
    onAnswer(dung, bayGio() - t0);
    if (dung) timer.current = setTimeout(onNext, 900);
    else setTimeout(() => laiRef.current?.focus(), 50);
  };
  const khongBiet = () => {
    if (kq !== null) return;
    setKq("bo");
    onAnswer(false, bayGio() - t0);
    setTimeout(() => laiRef.current?.focus(), 50);
  };

  const gan = kq === "sai" && lechMotChu(chuan(val), chuan(w.word));
  const [aDau, aGiua, aCuoi] = tachKhac(chuan(val), chuan(w.word));
  const [bDau, bGiua, bCuoi] = tachKhac(chuan(w.word), chuan(val));
  const sai = kq === "sai" || kq === "bo";

  return (
    <div className="flex flex-col gap-2.5">
      <div className="rounded-2xl px-4 py-6 flex flex-col gap-2" style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)", minHeight: 150, justifyContent: "center" }}>
        {listen ? (
          <div className="flex flex-col items-center gap-2">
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
          </div>
        ) : (
          <>
            <span className="text-xs font-bold" style={{ color: "var(--text-muted)" }}>Gõ từ tiếng Anh có nghĩa:</span>
            <span className="text-2xl font-bold">{w.meaningVi}</span>
            {item.cloze && <span className="text-[15px] leading-relaxed" style={{ fontFamily: "Lora, serif", color: "var(--text-muted)" }}>“{item.cloze}”</span>}
          </>
        )}
      </div>
      <label htmlFor="session-answer" className="sr-only">Câu trả lời</label>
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
        className={`rounded-xl px-4 text-lg outline-none ${sai ? "vs-shake" : ""}`}
        style={{
          minHeight: 56,
          background: "var(--bg-elevated)",
          color: "var(--text-primary)",
          border: kq === null ? "1.5px solid var(--border)" : kq === "dung" ? "2px solid var(--accent-green)" : "2px solid var(--accent-red, #B94040)",
        }}
      />

      {kq === null && (
        <div className="grid grid-cols-2 gap-2">
          <button type="button" onClick={khongBiet} className="rounded-xl font-semibold" style={{ minHeight: 52, border: "1px solid var(--border)", color: "var(--text-muted)" }}>
            Không biết
          </button>
          <button type="button" onClick={kiemTra} disabled={!val.trim()} className="rounded-xl font-bold disabled:opacity-50" style={{ minHeight: 52, background: "var(--accent-primary)", color: "#fff" }}>
            Kiểm tra
          </button>
        </div>
      )}

      {kq === "dung" && (
        <>
          <div className="rounded-2xl px-4 py-3 flex flex-col gap-1" style={{ background: "rgba(74,124,89,.15)", color: "var(--accent-green)" }}>
            <p className="font-extrabold">Chính xác!</p>
            <DapAn w={w} />
          </div>
          <button type="button" onClick={kiemTra} className="rounded-xl font-bold" style={{ minHeight: 52, background: "var(--accent-primary)", color: "#fff" }}>
            Câu tiếp (Enter)
          </button>
        </>
      )}

      {sai && (
        <>
          <div className="rounded-2xl px-4 py-3 flex flex-col gap-1.5" style={{ background: "rgba(196,98,45,.12)", color: "#8E3F14" }}>
            <p className="font-extrabold">{kq === "bo" ? "Đáp án là:" : gan ? "Gần đúng — sai 1 chữ" : "Chưa đúng"}</p>
            {kq === "sai" && (
              <p className="text-sm" style={{ color: "var(--text-muted)" }}>
                Bạn gõ:{" "}
                <span className="text-lg" style={{ fontFamily: "Lora, serif", color: "var(--text-primary)" }}>
                  {aDau}
                  {aGiua && <span style={{ background: "rgba(185,64,64,.22)", color: "#8F2B2B", textDecoration: "line-through" }}>{aGiua}</span>}
                  {aCuoi}
                </span>
              </p>
            )}
            <p className="text-sm" style={{ color: "var(--text-muted)" }}>
              Đáp án:{" "}
              <span className="text-lg font-bold" style={{ fontFamily: "Lora, serif", color: "var(--text-primary)" }}>
                {kq === "sai" ? (
                  <>
                    {bDau}
                    {bGiua && <span style={{ background: "rgba(63,122,79,.22)", color: "#2F5E3C" }}>{bGiua}</span>}
                    {bCuoi}
                  </>
                ) : (
                  w.word
                )}
              </span>{" "}
              <span style={{ color: "var(--text-primary)" }}>= {w.meaningVi ?? "—"}</span>
            </p>
            <p className="text-xs">{ghiChuSai}</p>
          </div>
          <label htmlFor="session-retype" className="text-sm font-extrabold">Gõ lại đáp án đúng để tiếp tục</label>
          <input
            id="session-retype"
            ref={laiRef}
            value={lai}
            onChange={(e) => setLai(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && goLaiDung) {
                e.preventDefault();
                onNext();
              }
            }}
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            placeholder={w.word}
            className="rounded-xl px-4 text-lg outline-none"
            style={{ minHeight: 56, background: "var(--bg-elevated)", color: "var(--text-primary)", border: goLaiDung ? "2px solid var(--accent-green)" : "2px solid #2F5D80" }}
          />
          <button type="button" onClick={onNext} disabled={!goLaiDung} className="rounded-xl font-bold disabled:opacity-45" style={{ minHeight: 52, background: "var(--accent-primary)", color: "#fff" }}>
            Câu tiếp (Enter)
          </button>
        </>
      )}
    </div>
  );
}
