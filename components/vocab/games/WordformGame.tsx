"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Flag, PenLine } from "lucide-react";
import { recordVocabReview } from "@/lib/vocab/review-client";
import { finishGame, getWordformRound, reportWordForm, type GameFinishResult, type WordformQuestion } from "@/lib/vocab/client";
import { sfx } from "@/lib/vocab/sfx";
import { FocusBar, GREEN, RED, SHADOW, TimerChip } from "@/components/vocab/kit/ui";
import { OptionTile, optState } from "@/components/vocab/kit/answer";
import { GAME_COLORS, GameIntro, GameResult, GameShell, Pill } from "@/components/vocab/kit/game";

const MAU = GAME_COLORS.wordform;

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
  const [chuoi, setChuoi] = useState(0);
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
    setChuoi(0);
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
      const c = chuoi + 1;
      setChuoi(c);
      if (c >= 3) sfx.combo(Math.min(4, c - 1));
      else sfx.correct();
    } else {
      setChuoi(0);
      sfx.wrong();
    }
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

  // Phím 1–4 chọn đáp án
  const chonRef = useRef(chon);
  useEffect(() => {
    chonRef.current = chon;
  });
  useEffect(() => {
    if (phase !== "play" || !qs) return;
    const q = qs[Math.min(i, qs.length - 1)];
    const f = (e: KeyboardEvent) => {
      const o = q.options[Number(e.key) - 1];
      if (o && !e.repeat) chonRef.current(o);
    };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [phase, qs, i]);

  const icon = <PenLine size={50} />;
  if (!qs) {
    return <GameIntro color={MAU} icon={icon} title="Chọn dạng từ" rule="60 giây · Part 5" note={<span className="animate-pulse">Đang lấy câu hỏi…</span>} onExit={onExit} />;
  }
  if (qs.length < 5) {
    return <GameIntro color={MAU} icon={icon} title="Chọn dạng từ" note={loiTai ?? "Chưa đủ câu hỏi để chơi, quay lại sau nhé."} onExit={onExit} />;
  }
  if (phase === "intro") {
    return (
      <GameIntro
        color={MAU}
        icon={icon}
        title="Chọn dạng từ"
        rule="60 giây · chọn đúng dạng n / v / adj / adv"
        record={best ? `${best} câu` : undefined}
        onStart={batDau}
        onExit={onExit}
      />
    );
  }
  if (phase === "done") {
    return (
      <GameResult
        color={MAU}
        value={correct}
        unit="câu đúng"
        title="Hết giờ!"
        record={!!kq?.record}
        prev={kq?.record && kq.previousBest ? `${kq.previousBest}` : null}
        xp={kq?.xp ?? (answered === 0 ? 0 : null)}
        capped={kq?.capped}
        error={loi}
        chips={<Pill>✓ {correct}/{answered}</Pill>}
        onReplay={batDau}
        onExit={onExit}
      />
    );
  }

  const q = qs[Math.min(i, qs.length - 1)];
  const [truoc, sau] = q.cloze.split(/_{2,}|＿+|\[\s*\]/);
  const dungIdx = q.options.indexOf(q.answer);
  const pickIdx = pick === null ? null : q.options.indexOf(pick);

  return (
    <GameShell>
      <FocusBar pct={(conGiay / SECONDS) * 100} color={MAU} count={`✓ ${correct}`} extra={<TimerChip s={conGiay} />} streak={chuoi} exit={onExit} />
      <motion.div
        key={q.id}
        initial={{ opacity: 0, x: 40 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.2 }}
      >
        <motion.div
          className="px-5 pt-4 pb-6 mb-4 overflow-hidden"
          animate={{ boxShadow: pick === null ? `0 0 0 0px transparent, ${SHADOW}` : `0 0 0 3px ${pick === q.answer ? GREEN : RED}, ${SHADOW}` }}
          style={{
            borderRadius: 28,
            background: `linear-gradient(180deg, color-mix(in srgb, ${MAU.c} 10%, var(--bg-elevated)), var(--bg-elevated) 70%)`,
            border: "1px solid var(--border)",
            minHeight: 150,
          }}
        >
          <div className="text-center mb-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold" style={{ background: `linear-gradient(135deg, ${MAU.c}, ${MAU.d})`, color: "#fff" }}>
              <PenLine size={13} /> Dạng từ
            </span>
          </div>
          <p className="text-lg leading-relaxed" style={{ color: "var(--text-primary)" }}>
            {truoc}
            <span
              className="inline-block min-w-[88px] text-center px-2 mx-1 rounded-lg font-bold"
              style={{
                color: pick ? (pick === q.answer ? "#15784F" : "#B4232A") : MAU.d,
                background: pick
                  ? pick === q.answer
                    ? "color-mix(in srgb, #22A06B 16%, transparent)"
                    : "color-mix(in srgb, #E5484D 14%, transparent)"
                  : `color-mix(in srgb, ${MAU.c} 14%, transparent)`,
              }}
            >
              {pick ? q.answer : "______"}
            </span>
            {sau}
          </p>
        </motion.div>
        <div className="grid grid-cols-2 gap-3">
          {q.options.map((o, j) => (
            <OptionTile key={o} n={j} label={o} state={optState(j, dungIdx, pickIdx)} picked={pickIdx === j} color={MAU} onPick={() => chon(o)} />
          ))}
        </div>
        {pick !== null && (
          <div className="flex justify-center mt-3">
            <button
              type="button"
              onClick={() => bao(q)}
              disabled={baoSai.has(q.id)}
              className="inline-flex items-center gap-1.5 px-3 rounded-full text-xs font-semibold"
              style={{ minHeight: 32, color: "var(--text-muted)" }}
            >
              <Flag size={13} /> {baoSai.has(q.id) ? "Đã báo" : "Câu sai?"}
            </button>
          </div>
        )}
      </motion.div>
    </GameShell>
  );
}
