"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { WordLookupOff } from "@/components/shared/WordLookupProvider";
import { recordVocabReview } from "@/lib/vocab/review-client";
import { finishGame, getSynonymRound, reportSynonym, type GameFinishResult, type SynonymQuestion } from "@/lib/vocab/client";
import { sfx } from "@/lib/vocab/sfx";
import { Khung } from "./MatchGame";

const SECONDS = 60;

/** Đọc đồng hồ ngoài component — chỉ dùng trong handler/interval, không trong render. */
const bayGio = () => Date.now();

/**
 * Săn từ đồng nghĩa (paraphrase Part 7): câu kiểu email/thông báo TOEIC có
 * một từ trong sổ của bạn, chọn từ thay được mà giữ nguyên nghĩa.
 * Câu hỏi AI soạn một lần mỗi từ, dùng chung cả trung tâm.
 */
export default function SynonymGame({ onExit }: { onExit: () => void }) {
  const [qs, setQs] = useState<SynonymQuestion[] | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const [i, setI] = useState(0);
  const [pick, setPick] = useState<string | null>(null);
  const [correct, setCorrect] = useState(0);
  const [xpLocal, setXpLocal] = useState(0);
  const [t0, setT0] = useState(0);
  const [left, setLeft] = useState(SECONDS);
  const [done, setDone] = useState(false);
  const [kq, setKq] = useState<GameFinishResult | null>(null);
  const [loi, setLoi] = useState(false);
  const [now, setNow] = useState(0);
  const [baoCao, setBaoCao] = useState<Set<string>>(() => new Set());
  const daGui = useRef(false);

  /** Nhận một lượt câu hỏi mới và đặt lại trạng thái chơi. */
  const nhan = useCallback((r: { questions: SynonymQuestion[]; message?: string }) => {
    setQs(r.questions);
    setMsg(r.message ?? null);
    setI(0);
    setPick(null);
    setCorrect(0);
    setXpLocal(0);
    setDone(false);
    setKq(null);
    setLoi(false);
    daGui.current = false;
    const t = bayGio();
    setT0(t);
    setNow(t);
    setLeft(SECONDS);
  }, []);
  const loiTai = useCallback((e: unknown) => {
    setQs([]);
    setMsg(e instanceof Error ? e.message : "Không tải được câu hỏi");
  }, []);

  useEffect(() => {
    getSynonymRound().then(nhan).catch(loiTai);
  }, [nhan, loiTai]);

  function tai() {
    setQs(null);
    setMsg(null);
    getSynonymRound().then(nhan).catch(loiTai);
  }

  const playing = !!qs && qs.length >= 3 && !done;
  const conGiay = playing ? Math.max(0, Math.ceil(SECONDS - Math.max(0, now - t0) / 1000)) : left;


  const ketThuc = useCallback(
    (soDung: number) => {
      if (daGui.current || !qs) return;
      daGui.current = true;
      const conLai = Math.max(0, SECONDS - (bayGio() - t0) / 1000);
      setLeft(Math.round(conLai));
      setDone(true);
      sfx.finish();
      finishGame({ kind: "synonym", correct: soDung, total: qs.length, leftSec: conLai })
        .then(setKq)
        .catch(() => setLoi(true));
    },
    [qs, t0]
  );

  // Đồng hồ: cập nhật mỗi 250 ms, hết giờ thì kết thúc ngay trong lần đếm đó
  const correctRef = useRef(0);
  useEffect(() => {
    correctRef.current = correct;
  }, [correct]);
  useEffect(() => {
    if (!playing) return;
    const t = setInterval(() => {
      const n = bayGio();
      setNow(n);
      if (SECONDS - (n - t0) / 1000 <= 0) ketThuc(correctRef.current);
    }, 250);
    return () => clearInterval(t);
  }, [playing, t0, ketThuc]);

  if (!qs) {
    return (
      <Khung onExit={onExit} title="Săn từ đồng nghĩa" badge="Part 7">
        <div className="rounded-2xl p-6 animate-pulse text-sm" style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)" }}>
          Đang soạn câu hỏi từ sổ của bạn…
        </div>
      </Khung>
    );
  }

  if (qs.length < 3) {
    return (
      <Khung onExit={onExit} title="Săn từ đồng nghĩa" badge="Part 7">
        <p className="rounded-2xl p-5 text-sm" style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)" }}>
          {msg ?? "Chưa đủ từ có đồng nghĩa trong sổ để chơi (cần ít nhất 3). Lưu thêm vài động từ, tính từ hay gặp trong Part 7 rồi quay lại nhé."}
        </p>
      </Khung>
    );
  }

  const q = qs[Math.min(i, qs.length - 1)];

  function chon(o: string) {
    if (pick !== null || done) return;
    setPick(o);
    const dung = o === q.answer;
    if (dung) {
      setCorrect((c) => c + 1);
      setXpLocal((x) => x + 15);
      sfx.correct();
    } else sfx.wrong();
    void recordVocabReview({ outcome: { kind: "quiz", word: q.word, correct: dung, quizType: "synonym" } });
  }

  function tiep() {
    if (i >= qs!.length - 1) return ketThuc(correct);
    setI(i + 1);
    setPick(null);
  }

  return (
    <Khung onExit={onExit} title="Săn từ đồng nghĩa" badge="Part 7">
      {!done ? (
        <div className="flex flex-col gap-3">
          <WordLookupOff />
          <div className="flex items-center gap-3">
            <div className="flex-1 h-2.5 rounded-full overflow-hidden" style={{ background: "var(--border)" }}>
              <div className="h-full transition-all" style={{ width: `${(conGiay / SECONDS) * 100}%`, background: conGiay <= 10 ? "#9A3B12" : "var(--accent-green)" }} />
            </div>
            <span className="font-extrabold tabular-nums w-10 text-right">{conGiay}s</span>
          </div>
          <div className="flex justify-between text-sm font-bold" style={{ color: "var(--text-muted)" }}>
            <span>Câu {i + 1}/{qs.length}</span>
            <span style={{ color: "var(--accent-primary)" }}>{xpLocal} XP</span>
          </div>
          <div className="rounded-2xl px-4 py-5 flex flex-col gap-3" style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)" }}>
            <p className="text-lg leading-relaxed" style={{ fontFamily: "Lora, serif" }}>
              {q.before}
              <mark className="px-1 rounded font-bold" style={{ background: "#F0A36B", color: "#2B2118" }}>{q.target}</mark>
              {q.after}
            </p>
            <p className="text-sm">Từ nào thay được cho từ tô màu mà <b>giữ nguyên nghĩa</b>?</p>
          </div>
          {q.options.map((o, j) => {
            const st =
              pick === null
                ? { border: "1px solid var(--border)", background: "var(--bg-elevated)" }
                : o === q.answer
                  ? { border: "2px solid var(--accent-green)", background: "rgba(74,124,89,.15)", fontWeight: 700 }
                  : o === pick
                    ? { border: "2px solid var(--accent-red, #B94040)", background: "rgba(185,64,64,.1)" }
                    : { border: "1px solid var(--border)", background: "var(--bg-elevated)", color: "var(--text-muted)" };
            return (
              <button
                key={o}
                type="button"
                onClick={() => chon(o)}
                className={`rounded-xl px-4 text-left flex items-center gap-3 ${pick === o && o !== q.answer ? "vs-shake" : ""}`}
                style={{ minHeight: 54, ...st }}
              >
                <span className="text-xs font-extrabold opacity-55 w-3">{j + 1}</span>
                <span className="flex-1">{o}</span>
              </button>
            );
          })}
          {pick !== null && (
            <>
              <div
                className="rounded-2xl px-4 py-3"
                style={pick === q.answer ? { background: "rgba(74,124,89,.15)", color: "var(--accent-green)" } : { background: "rgba(196,98,45,.14)", color: "#8E3F14" }}
              >
                <p className="font-extrabold">{pick === q.answer ? "Đúng! +15 XP" : `Chưa đúng — đáp án: ${q.answer}`}</p>
                {q.note && <p className="text-sm mt-1 leading-relaxed">{q.note}</p>}
              </div>
              {baoCao.has(q.wordKey) ? (
                <p className="text-xs text-center" style={{ color: "var(--text-muted)" }}>Đã báo — câu này sẽ tạm ẩn để thầy kiểm tra.</p>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setBaoCao((s) => new Set(s).add(q.wordKey));
                    void reportSynonym(q.wordKey).catch(() => undefined);
                  }}
                  className="self-center text-xs underline px-3"
                  style={{ minHeight: 36, color: "var(--text-muted)" }}
                >
                  Câu này sai? Báo câu sai
                </button>
              )}
              <button type="button" autoFocus onClick={tiep} className="rounded-xl font-bold" style={{ minHeight: 52, background: "var(--accent-primary)", color: "#fff" }}>
                {i >= qs.length - 1 ? "Xem kết quả" : "Câu tiếp"}
              </button>
            </>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <p className="hand text-3xl text-center mt-4">{correct >= qs.length - 1 ? "Thợ săn paraphrase!" : "Hết lượt!"}</p>
          <p className="text-5xl font-extrabold text-center vs-pop" style={{ color: "var(--accent-primary)" }}>+{kq?.xp ?? xpLocal} XP</p>
          <p className="text-sm text-center" style={{ color: "var(--text-muted)" }}>Đúng {correct}/{qs.length} · còn {left} giây</p>
          {loi && <p className="text-xs text-center" style={{ color: "var(--text-muted)" }}>Chưa gửi được kết quả (mất mạng?).</p>}
          <div className="rounded-2xl p-4 flex flex-col gap-1.5" style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)" }}>
            <p className="text-xs font-extrabold tracking-wider" style={{ color: "var(--text-muted)" }}>CẶP ĐỒNG NGHĨA VỪA HỌC</p>
            {qs.map((x) => (
              <p key={x.wordKey}>
                <b style={{ fontFamily: "Lora, serif" }}>{x.target}</b> = {x.answer}
              </p>
            ))}
          </div>
          <button type="button" onClick={tai} className="rounded-xl font-bold" style={{ minHeight: 52, background: "var(--accent-primary)", color: "#fff" }}>
            Chơi lượt mới
          </button>
          <button type="button" onClick={onExit} className="rounded-xl font-semibold" style={{ minHeight: 48, border: "1px solid var(--border)" }}>
            Về trang Ôn tập
          </button>
        </div>
      )}
    </Khung>
  );
}
