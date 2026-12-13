"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Flag, SearchCheck } from "lucide-react";
import { recordVocabReview } from "@/lib/vocab/review-client";
import { finishGame, getSynonymRound, reportSynonym, type GameFinishResult, type SynonymQuestion } from "@/lib/vocab/client";
import { sfx } from "@/lib/vocab/sfx";
import { FocusBar, GREEN, RED, SHADOW, TimerChip } from "@/components/vocab/kit/ui";
import { FeedbackSheet, OptionTile, optState } from "@/components/vocab/kit/answer";
import { GAME_COLORS, GameIntro, GameResult, GameShell, Pill } from "@/components/vocab/kit/game";

const MAU = GAME_COLORS.synonym;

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
  const [chuoi, setChuoi] = useState(0);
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
    setChuoi(0);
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

  /** Đã bấm Chơi — đồng hồ chỉ chạy từ lúc này (lượt mới thì chạy ngay). */
  const [vao, setVao] = useState(false);
  const playing = vao && !!qs && qs.length >= 3 && !done;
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

  // Phím 1–4 chọn, Enter sang câu (gắn qua ref để luôn dùng hàm mới nhất)
  const keys = useRef<(e: KeyboardEvent) => void>(() => undefined);
  useEffect(() => {
    const f = (e: KeyboardEvent) => keys.current(e);
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, []);

  const cau = qs && qs.length ? qs[Math.min(i, qs.length - 1)] : null;

  function chon(o: string) {
    if (!cau || pick !== null || done) return;
    setPick(o);
    const dung = o === cau.answer;
    if (dung) {
      setCorrect((c) => c + 1);
      setXpLocal((x) => x + 15);
      const c = chuoi + 1;
      setChuoi(c);
      if (c >= 3) sfx.combo(Math.min(4, c - 1));
      else sfx.correct();
    } else {
      setChuoi(0);
      sfx.wrong();
    }
    void recordVocabReview({ outcome: { kind: "quiz", word: cau.word, correct: dung, quizType: "synonym" } });
  }

  function tiep() {
    if (!qs) return;
    if (i >= qs.length - 1) return ketThuc(correct);
    setI(i + 1);
    setPick(null);
  }

  useEffect(() => {
    keys.current = (e) => {
      if (e.repeat || !cau || done) return;
      if (pick === null) {
        const o = cau.options[Number(e.key) - 1];
        if (o) chon(o);
      } else if (e.key === "Enter") {
        e.preventDefault();
        tiep();
      }
    };
  });

  const icon = <SearchCheck size={52} />;
  if (!qs) {
    return <GameIntro color={MAU} icon={icon} title="Săn từ đồng nghĩa" rule="Paraphrase · Part 7" note={<span className="animate-pulse">Đang soạn câu hỏi từ sổ của bạn…</span>} onExit={onExit} />;
  }
  if (qs.length < 3) {
    return (
      <GameIntro
        color={MAU}
        icon={icon}
        title="Săn từ đồng nghĩa"
        note={msg ?? "Cần ít nhất 3 từ có đồng nghĩa trong sổ. Lưu thêm vài động từ, tính từ hay gặp trong Part 7 nhé."}
        onExit={onExit}
      />
    );
  }

  if (!vao) {
    return (
      <GameIntro
        color={MAU}
        icon={icon}
        title="Săn từ đồng nghĩa"
        rule="60 giây · chọn từ thay được mà giữ nguyên nghĩa"
        onStart={() => {
          const t = bayGio();
          setT0(t);
          setNow(t);
          setLeft(SECONDS);
          setVao(true);
        }}
        onExit={onExit}
      />
    );
  }

  if (done) {
    return (
      <GameResult
        color={MAU}
        value={`${correct}/${qs.length}`}
        title={correct >= qs.length - 1 ? "Thợ săn paraphrase!" : "Hết lượt!"}
        xp={kq?.xp ?? (loi ? xpLocal : null)}
        capped={kq?.capped}
        error={loi}
        chips={<Pill>⏱ {left}s</Pill>}
        words={qs.map((x) => (
          <Pill key={x.wordKey}>
            <b>{x.target}</b> = {x.answer}
          </Pill>
        ))}
        replayLabel="Lượt mới"
        onReplay={tai}
        onExit={onExit}
      />
    );
  }

  const q = qs[Math.min(i, qs.length - 1)];
  const dungIdx = q.options.indexOf(q.answer);
  const pickIdx = pick === null ? null : q.options.indexOf(pick);

  return (
    <GameShell>
      <div className="pb-48">
        <FocusBar pct={(conGiay / SECONDS) * 100} color={MAU} count={`${i + 1}/${qs.length}`} extra={<TimerChip s={conGiay} />} streak={chuoi} exit={onExit} />
        <motion.div key={q.wordKey} initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.2 }}>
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
                <SearchCheck size={13} /> Đồng nghĩa
              </span>
            </div>
            <p className="text-lg leading-relaxed" style={{ color: "var(--text-primary)" }}>
              {q.before}
              <mark className="px-1.5 mx-0.5 rounded-lg font-bold" style={{ background: `color-mix(in srgb, ${MAU.c} 22%, transparent)`, color: MAU.d }}>
                {q.target}
              </mark>
              {q.after}
            </p>
          </motion.div>
          <div className="grid gap-3 grid-cols-1 sm:grid-cols-2">
            {q.options.map((o, j) => (
              <OptionTile key={o} n={j} label={o} state={optState(j, dungIdx, pickIdx)} picked={pickIdx === j} color={MAU} onPick={() => chon(o)} />
            ))}
          </div>
        </motion.div>
      </div>
      <AnimatePresence>
        {pick !== null && (
          <FeedbackSheet key={`fb-${i}`} ok={pick === q.answer} retry={false} word={`${q.target} → ${q.answer}`} nghia={q.note} onNext={tiep}>
            {baoCao.has(q.wordKey) ? (
              <p className="text-xs text-center" style={{ color: "var(--text-muted)" }}>
                Đã báo
              </p>
            ) : (
              <div className="flex justify-center -my-1">
                <button
                  type="button"
                  onClick={() => {
                    setBaoCao((s) => new Set(s).add(q.wordKey));
                    void reportSynonym(q.wordKey).catch(() => undefined);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 rounded-full text-xs font-semibold"
                  style={{ minHeight: 30, color: "var(--text-muted)" }}
                >
                  <Flag size={13} /> Câu sai?
                </button>
              </div>
            )}
          </FeedbackSheet>
        )}
      </AnimatePresence>
    </GameShell>
  );
}
