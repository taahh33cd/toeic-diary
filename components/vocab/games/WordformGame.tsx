"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { WordLookupOff } from "@/components/shared/WordLookupProvider";
import { recordVocabReview } from "@/lib/vocab/review-client";
import { finishGame, getWordformRound, reportWordForm, type GameFinishResult, type WordformQuestion } from "@/lib/vocab/client";
import { sfx } from "@/lib/vocab/sfx";
import { Khung } from "./MatchGame";

const SECONDS = 60;
/** Đọc đồng hồ ngoài component — chỉ dùng trong handler/interval, không trong render. */
const bayGio = () => Date.now();

/**
 * Chọn dạng từ 60 giây (Part 5): câu khoét lỗ, chọn đúng dạng (n/v/adj/adv)
 * trong 4 phương án cùng gốc. Đúng thì sang câu ngay, sai thì hiện đáp án 1 giây.
 */
export default function WordformGame({ best, onExit }: { best: number | null; onExit: () => void }) {
  const [qs, setQs] = useState<WordformQuestion[] | null>(null);
  const [loiTai, setLoiTai] = useState<string | null>(null);
  const [phase, setPhase] = useState<"intro" | "play" | "done">("intro");
  const [i, setI] = useState(0);
  const [pick, setPick] = useState<string | null>(null);
  const [correct, setCorrect] = useState(0);
  const [answered, setAnswered] = useState(0);
  const [t0, setT0] = useState(0);
  const [now, setNow] = useState(0);
  const [kq, setKq] = useState<GameFinishResult | null>(null);
  const [loi, setLoi] = useState(false);
  const [baoSai, setBaoSai] = useState<Set<string>>(new Set());
  const ref = useRef({ correct: 0, answered: 0, ended: false });
  const nextTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    getWordformRound()
      .then((r) => setQs(r.questions))
      .catch((e) => {
        setQs([]);
        setLoiTai(e instanceof Error ? e.message : "Không tải được câu hỏi");
      });
    return () => clearTimeout(nextTimer.current);
  }, []);

  const ketThuc = useCallback(() => {
    if (ref.current.ended) return;
    ref.current.ended = true;
    clearTimeout(nextTimer.current);
    setPhase("done");
    sfx.finish();
    const { correct: c, answered: a } = ref.current;
    if (a === 0) return;
    finishGame({ kind: "wordform", correct: c, total: a })
      .then(setKq)
      .catch(() => setLoi(true));
  }, []);

  useEffect(() => {
    if (phase !== "play") return;
    const t = setInterval(() => {
      const n = bayGio();
      setNow(n);
      if (n - t0 >= SECONDS * 1000) ketThuc();
    }, 200);
    return () => clearInterval(t);
  }, [phase, t0, ketThuc]);

  function batDau() {
    if (!qs) return;
    ref.current = { correct: 0, answered: 0, ended: false };
    setQs((d) => (d ? [...d].sort(() => Math.random() - 0.5) : d));
    setI(0);
    setPick(null);
    setCorrect(0);
    setAnswered(0);
    setKq(null);
    setLoi(false);
    const t = bayGio();
    setT0(t);
    setNow(t);
    setPhase("play");
  }

  function sangCau() {
    setPick(null);
    setI((x) => {
      if (qs && x + 1 >= qs.length) {
        ketThuc();
        return x;
      }
      return x + 1;
    });
  }

  function chon(o: string) {
    if (!qs || pick !== null || phase !== "play") return;
    const q = qs[i];
    const dung = o === q.answer;
    setPick(o);
    ref.current.answered++;
    setAnswered(ref.current.answered);
    if (dung) {
      ref.current.correct++;
      setCorrect(ref.current.correct);
      sfx.correct();
    } else sfx.wrong();
    if (q.mine) void recordVocabReview({ outcome: { kind: "quiz", word: q.wordKey, correct: dung, quizType: "wordform-to-word" } });
    nextTimer.current = setTimeout(sangCau, dung ? 450 : 1100);
  }

  async function bao(q: WordformQuestion) {
    setBaoSai((s) => new Set(s).add(q.id));
    try {
      await reportWordForm(q.id, "Báo từ game Chọn dạng từ");
    } catch {
      /* không sao — câu vẫn được ghi nhận lần sau */
    }
  }

  const conGiay = phase === "play" ? Math.max(0, Math.ceil(SECONDS - (now - t0) / 1000)) : SECONDS;

  if (!qs) {
    return (
      <Khung onExit={onExit} title="Chọn dạng từ 60 giây" badge="Part 5">
        <div className="rounded-2xl p-6 animate-pulse text-sm" style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)" }}>Đang lấy câu hỏi…</div>
      </Khung>
    );
  }
  if (qs.length < 5) {
    return (
      <Khung onExit={onExit} title="Chọn dạng từ 60 giây" badge="Part 5">
        <p className="rounded-2xl p-5 text-sm" style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)" }}>{loiTai ?? "Chưa đủ câu hỏi để chơi, quay lại sau nhé."}</p>
      </Khung>
    );
  }

  const q = qs[Math.min(i, qs.length - 1)];
  const [truoc, sau] = q.cloze.split(/_{2,}|＿+|\[\s*\]/);

  return (
    <Khung onExit={onExit} title="Chọn dạng từ 60 giây" badge="Part 5">
      {phase === "intro" && (
        <div className="flex flex-col gap-4">
          <div className="rounded-2xl p-5 flex flex-col gap-2" style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)" }}>
            <p className="hand text-2xl">60 giây, bao nhiêu câu?</p>
            <p className="text-sm leading-relaxed">Mỗi câu có một chỗ trống và 4 dạng của cùng một từ. Chọn đúng dạng (danh từ, động từ, tính từ, trạng từ) — đúng kiểu câu hỏi Part 5.</p>
            <p className="text-sm" style={{ color: "var(--text-muted)" }}>{best ? `Kỷ lục của bạn: ${best} câu đúng.` : "Từ trong sổ của bạn được ưu tiên."}</p>
          </div>
          <button type="button" onClick={batDau} className="rounded-2xl font-extrabold text-lg" style={{ minHeight: 56, background: "var(--accent-primary)", color: "#fff" }}>Bắt đầu</button>
        </div>
      )}

      {phase === "play" && (
        <div className="flex flex-col gap-3">
          <WordLookupOff />
          <div className="flex items-center gap-3">
            <div className="flex-1 h-2.5 rounded-full overflow-hidden" style={{ background: "var(--border)" }}>
              <div className="h-full transition-all" style={{ width: `${(conGiay / SECONDS) * 100}%`, background: conGiay <= 10 ? "#9A3B12" : "var(--accent-green)" }} />
            </div>
            <span className="font-extrabold tabular-nums w-10 text-right">{conGiay}s</span>
          </div>
          <div className="flex justify-between text-sm font-bold" style={{ color: "var(--text-muted)" }}>
            <span>Đúng {correct}/{answered}</span>
            <span style={{ color: "var(--accent-primary)" }}>{correct * 8} XP</span>
          </div>
          <div className="rounded-2xl px-4 py-6" style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)" }}>
            <p className="text-lg leading-relaxed" style={{ fontFamily: "Lora, serif" }}>
              {truoc}
              <span className="inline-block min-w-[88px] text-center px-2 mx-1 rounded-md font-bold" style={{ borderBottom: "2px solid var(--accent-primary)", background: pick ? (pick === q.answer ? "rgba(74,124,89,.15)" : "rgba(196,98,45,.14)") : "transparent" }}>
                {pick ? q.answer : " "}
              </span>
              {sau}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {q.options.map((o) => {
              const st =
                pick === null
                  ? { border: "1px solid var(--border)", background: "var(--bg-elevated)" }
                  : o === q.answer
                    ? { border: "2px solid var(--accent-green)", background: "rgba(74,124,89,.15)", fontWeight: 700 }
                    : o === pick
                      ? { border: "2px solid var(--accent-red, #B94040)", background: "rgba(185,64,64,.1)" }
                      : { border: "1px solid var(--border)", background: "var(--bg-elevated)", color: "var(--text-muted)" };
              return (
                <button key={o} type="button" onClick={() => chon(o)} className={`rounded-xl px-3 font-semibold ${pick === o && o !== q.answer ? "vs-shake" : ""}`} style={{ minHeight: 56, fontFamily: "Lora, serif", fontSize: 17, ...st }}>
                  {o}
                </button>
              );
            })}
          </div>
          {pick !== null && (
            <button type="button" onClick={() => bao(q)} disabled={baoSai.has(q.id)} className="self-center text-xs underline disabled:no-underline" style={{ color: "var(--text-muted)", minHeight: 32 }}>
              {baoSai.has(q.id) ? "Đã báo — câu này sẽ tạm ẩn" : "Câu này sai? Báo cho thầy"}
            </button>
          )}
        </div>
      )}

      {phase === "done" && (
        <div className="flex flex-col gap-3 text-center">
          <p className="hand text-3xl mt-4">Hết giờ!</p>
          <p className="text-5xl font-extrabold vs-pop" style={{ color: "var(--accent-primary)" }}>{correct} câu đúng</p>
          <p className="text-sm" style={{ color: "var(--text-muted)" }}>trên {answered} câu · +{kq?.xp ?? correct * 8} XP</p>
          {kq?.record && <span className="self-center px-4 py-2 rounded-full font-extrabold" style={{ background: "#3A2A1F", color: "#F0A36B" }}>Kỷ lục mới!{kq.previousBest ? ` Cũ: ${kq.previousBest} câu` : ""}</span>}
          {loi && <p className="text-xs" style={{ color: "var(--text-muted)" }}>Chưa gửi được kết quả (mất mạng?).</p>}
          <button type="button" onClick={batDau} className="rounded-xl font-bold" style={{ minHeight: 52, background: "var(--accent-primary)", color: "#fff" }}>Chơi lại</button>
          <button type="button" onClick={onExit} className="rounded-xl font-semibold" style={{ minHeight: 48, border: "1px solid var(--border)" }}>Về trang Ôn tập</button>
        </div>
      )}
    </Khung>
  );
}
