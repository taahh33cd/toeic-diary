"use client";

import { useState, useRef, useEffect, useMemo } from "react";
import { RotateCcw, Play, Pause } from "lucide-react";
import { saveProgress } from "@/app/actions/saveProgress";
import { usePracticeGuest } from "./guest";
import { getTimeSpent } from "@/stores/practiceStore";
import { Part2Result } from "./Part2Result";
import { type VocabItem } from "./TranscriptVocabModal";
import { PostSubmitView } from "./PostSubmitView";
import { KeyboardHints } from "./KeyboardHints";
import { useAudioShortcuts } from "./useAudioShortcuts";
import { tokenizeSentence, normalizeToken, alignWords, tokenMatches } from "@/lib/practice/match";
import type { WordTiming } from "@/lib/shadow/timing";
import { buildSegmentWindows, type SegmentWindow } from "@/lib/practice/segment";

interface Sentence {
  id: string;
  orderIndex: number;
  content: string;
  startTime: number;
  endTime: number;
  speaker: string | null;
  optionLabel?: string | null;
  blanks: { id: string; position: number; answer: string; hint: string | null }[];
  /** Mốc từng từ cho Shadow, null khi chưa căn. */
  wordTimings?: WordTiming[] | null;
  stressOverride?: number[] | null;
  isStarred?: boolean | null;
}

interface Props {
  lessonId: string;
  audioUrl: string;
  sentences: Sentence[];
  partNumber: number;
  correctOption: string | null;
  explanation: string | null;
  startTime: number | null;
  dbLevel?: number;
  nextLessonUrl?: string | null;
  transcriptFull: string;
  keyVocab: VocabItem[] | null;
  onScored: (score: number) => void;
}

const SPEEDS = [0.75, 1.0, 1.25, 1.5];
const MAX_REPLAY = 20;

function fmt(s: number) {
  return `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
}

interface WordResult {
  ref: string;
  refNorm: string;
  correct: boolean;
  retryValue: string;
  hintCount: number;
  /** Kết quả lần gõ đầu của câu — để thống kê lỗi nghe (dashboard /dictation). */
  firstOk?: boolean;
  firstGiven?: string;
}

type SentencePhase = "blank" | "feedback" | "done" | "revealed";

interface SentenceState {
  phase: SentencePhase;
  inputValue: string;
  wordResults: WordResult[];
}

function buildWordResults(refContent: string, userInput: string): WordResult[] {
  const refWords = tokenizeSentence(refContent);
  const aligned = alignWords(refWords, userInput);
  return refWords.map((ref, i) => ({
    ref,
    refNorm: normalizeToken(ref),
    correct: aligned[i].ok,
    retryValue: aligned[i].ok ? ref : "",
    hintCount: 0,
    firstOk: aligned[i].ok,
    firstGiven: aligned[i].given,
  }));
}

/** Lỗi lần gõ đầu của cả bài; câu chưa gõ lần nào tính là bỏ trống. */
function firstTryWordMistakes(sentences: { id: string; content: string }[], states: Record<string, SentenceState | undefined>) {
  const out: { e: string; g: string }[] = [];
  for (const s of sentences) {
    const wr = states[s.id]?.wordResults ?? [];
    if (wr.length && wr[0].firstOk !== undefined) {
      for (const w of wr) if (!w.firstOk) out.push({ e: w.ref, g: w.firstGiven ?? "" });
    } else {
      for (const ref of tokenizeSentence(s.content)) out.push({ e: ref, g: "" });
    }
  }
  return out;
}

function countCorrectWords(wordResults: WordResult[]): number {
  return wordResults.filter((w) => w.correct).length;
}

export function Level3Practice({ lessonId, audioUrl, sentences, partNumber, correctOption, explanation, startTime: sessionStart, dbLevel = 3, nextLessonUrl, transcriptFull, keyVocab, onScored }: Props) {
  const guest = usePracticeGuest();
  const isPart2 = partNumber === 2;
  const [activeIdx, setActiveIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [answerRevealed, setAnswerRevealed] = useState(false);
  const [part2AllDone, setPart2AllDone] = useState(false);

  const [sentenceStates, setSentenceStates] = useState<Record<string, SentenceState>>(() => {
    const init: Record<string, SentenceState> = {};
    sentences.forEach((s) => { init[s.id] = { phase: "blank", inputValue: "", wordResults: [] }; });
    return init;
  });

  const retryInputRefs = useRef<Record<number, HTMLInputElement | null>>({});
  const mainInputRef = useRef<HTMLInputElement>(null);
  const [replayCounts, setReplayCounts] = useState<Record<string, number>>({});

  const audioRef = useRef<HTMLAudioElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [audioCurrent, setAudioCurrent] = useState(0);
  const [audioDuration, setAudioDuration] = useState(0);
  const [speed, setSpeed] = useState(1.0);
  const replayStateRef = useRef<{ sentenceId: string; count: number }>({ sentenceId: "", count: 0 });
  const seekingRef = useRef(false);

  const [showSubmit, setShowSubmit] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [finalScore, setFinalScore] = useState<number | null>(null);


  const activeSentence = sentences[activeIdx];
  const replayCount = replayCounts[activeSentence?.id ?? ""] ?? 0;
  const activeSentenceState = activeSentence ? sentenceStates[activeSentence.id] : null;

  // Khoảng audio của từng câu, đã qua lưới an toàn cho timestamp lỗi trong DB
  const windows = useMemo(
    () => buildSegmentWindows(sentences, audioDuration),
    [sentences, audioDuration]
  );
  const activeWindow: SegmentWindow | undefined = windows[activeIdx];
  const windowRef = useRef<SegmentWindow | undefined>(activeWindow);
  windowRef.current = activeWindow;

  useEffect(() => {
    if (audioRef.current) audioRef.current.playbackRate = speed;
  }, [speed]);

  // Detached <audio> keeps playing after unmount — stop it explicitly
  useEffect(() => {
    const audio = audioRef.current;
    return () => { audio?.pause(); };
  }, []);

  // Seek là bất đồng bộ. Code cũ gán currentTime rồi mới đọc audio.seeking:
  // khi trình duyệt chưa kịp bật cờ đó, play() chạy ngay và phát lại đoạn CŨ —
  // đúng hiện tượng "replay không vào câu đang dictation". Phải đăng ký
  // listener TRƯỚC khi gán currentTime, và có hẹn giờ dự phòng vì iOS Safari
  // đôi khi không bắn "seeked".
  function seekAndPlay(audio: HTMLAudioElement, to: number) {
    const target = Math.max(0, to);
    let fired = false;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const start = () => {
      if (fired) return;
      fired = true;
      if (timer) clearTimeout(timer);
      audio.removeEventListener("seeked", start);
      seekingRef.current = false;
      audio.play().catch(() => setIsPlaying(false));
    };

    seekingRef.current = true;
    audio.addEventListener("seeked", start);
    timer = setTimeout(start, 500);
    audio.currentTime = target;
    if (!audio.seeking && Math.abs(audio.currentTime - target) < 0.05) start();
  }

  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || !activeSentence) return;
    replayStateRef.current = { sentenceId: activeSentence.id, count: 0 };
    setReplayCounts((prev) => ({ ...prev, [activeSentence.id]: 0 }));

    const seekTo = windowRef.current?.start ?? 0;
    let cancelled = false;
    const doSeekAndPlay = () => {
      if (cancelled) return;
      seekAndPlay(audio, seekTo);
      setIsPlaying(true);
    };

    if (audio.readyState >= 2) doSeekAndPlay();
    else audio.addEventListener("canplay", doSeekAndPlay, { once: true });

    return () => {
      cancelled = true;
      audio.removeEventListener("canplay", doSeekAndPlay);
    };
  }, [activeIdx]);

  useEffect(() => {
    if (!activeSentence) return;
    const state = sentenceStates[activeSentence.id];
    if (state?.phase === "blank") {
      const timer = setTimeout(() => mainInputRef.current?.focus(), 80);
      return () => clearTimeout(timer);
    }
  }, [activeIdx]);

  // Hết câu → tự phát lại câu đó, tới hạn MAX_REPLAY thì dừng
  function onSegmentEnd(audio: HTMLAudioElement) {
    if (!activeSentence) return;
    const state = replayStateRef.current;
    if (state.sentenceId !== activeSentence.id) return;
    if (state.count < MAX_REPLAY - 1) {
      state.count += 1;
      setReplayCounts((prev) => ({ ...prev, [activeSentence.id]: state.count }));
      seekAndPlay(audio, windowRef.current?.start ?? 0);
    } else {
      state.count = MAX_REPLAY;
      setReplayCounts((prev) => ({ ...prev, [activeSentence.id]: MAX_REPLAY }));
      audio.pause();
      setIsPlaying(false);
    }
  }

  function handleTimeUpdate() {
    const audio = audioRef.current;
    if (!audio || !activeSentence) return;
    const t = audio.currentTime;
    setAudioCurrent(t);
    if (seekingRef.current) return;
    const end = windowRef.current?.playUntil;
    // end vô hạn = dữ liệu timestamp không dùng được, để audio chạy tới hết file
    if (end === undefined || !Number.isFinite(end)) return;
    if (t >= end) onSegmentEnd(audio);
  }

  // File hết trước khi tới mốc cuối câu (timestamp vượt độ dài file)
  function handleEnded() {
    const audio = audioRef.current;
    if (!audio) { setIsPlaying(false); return; }
    onSegmentEnd(audio);
  }

  function togglePlay() {
    if (!audioRef.current) return;
    if (isPlaying) { audioRef.current.pause(); setIsPlaying(false); }
    else { audioRef.current.play().catch(() => {}); setIsPlaying(true); }
  }

  function handleReplay() {
    const audio = audioRef.current;
    if (!audio || !activeSentence) return;
    const seekTo = windowRef.current?.start ?? 0;
    replayStateRef.current = { sentenceId: activeSentence.id, count: 0 };
    setReplayCounts((prev) => ({ ...prev, [activeSentence.id]: 0 }));
    seekAndPlay(audio, seekTo);
    setIsPlaying(true);
  }

  function handleSeek(e: React.MouseEvent<HTMLDivElement>) {
    if (!audioRef.current || audioDuration === 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    audioRef.current.currentTime = ((e.clientX - rect.left) / rect.width) * audioDuration;
  }

  // Lùi 5s nhưng không vượt ra khỏi câu đang luyện
  function handleRewind() {
    const audio = audioRef.current;
    if (!audio) return;
    const floor = windowRef.current?.start ?? 0;
    seekAndPlay(audio, Math.max(floor, audio.currentTime - 5));
    setIsPlaying(true);
  }

  function stepSpeed(dir: 1 | -1) {
    const i = SPEEDS.indexOf(speed);
    const next = Math.min(SPEEDS.length - 1, Math.max(0, (i === -1 ? 1 : i) + dir));
    setSpeed(SPEEDS[next]);
  }

  useAudioShortcuts({ onTogglePlay: togglePlay, onRewind: handleRewind, onSpeedStep: stepSpeed });

  function advanceToNext() {
    audioRef.current?.pause();
    setIsPlaying(false);
    retryInputRefs.current = {};
    if (isPart2) {
      const nextIdx = activeIdx + 1;
      if (nextIdx >= sentences.length) setPart2AllDone(true);
      else setActiveIdx(nextIdx);
    } else {
      const nextIdx = activeIdx + 1;
      if (nextIdx >= sentences.length) setShowSubmit(true);
      else setActiveIdx(nextIdx);
    }
  }

  function updateInput(sentenceId: string, value: string) {
    setSentenceStates((prev) => ({ ...prev, [sentenceId]: { ...prev[sentenceId], inputValue: value } }));
  }

  function submitSentence(sentenceId: string) {
    const s = sentences.find((x) => x.id === sentenceId);
    const state = sentenceStates[sentenceId];
    if (!s || !state) return;
    const fresh = buildWordResults(s.content, state.inputValue);
    const prevRes = state.wordResults;
    const results = prevRes.length === fresh.length && prevRes[0]?.firstOk !== undefined
      ? fresh.map((w, i) => ({ ...w, firstOk: prevRes[i].firstOk, firstGiven: prevRes[i].firstGiven }))
      : fresh;
    const allCorrect = results.every((w) => w.correct);
    setSentenceStates((prev) => ({
      ...prev,
      [sentenceId]: { ...prev[sentenceId], phase: allCorrect ? "done" : "feedback", wordResults: results },
    }));
    if (allCorrect) setTimeout(() => advanceToNext(), 500);
    else {
      const firstWrong = results.findIndex((w) => !w.correct);
      if (firstWrong !== -1) setTimeout(() => retryInputRefs.current[firstWrong]?.focus(), 80);
    }
  }

  function handleMainInputKeyDown(e: React.KeyboardEvent<HTMLInputElement>, sentenceId: string) {
    if (e.key === "Enter") { e.preventDefault(); submitSentence(sentenceId); }
  }

  // Tab / Shift+Tab: chỉ chạy vòng trong các từ còn sai của câu hiện tại
  function focusAdjacentWrongWord(sentenceId: string, fromIdx: number, dir: 1 | -1) {
    const state = sentenceStates[sentenceId];
    if (!state) return;
    const n = state.wordResults.length;
    if (n === 0) return;
    for (let step = 1; step <= n; step++) {
      const idx = (((fromIdx + dir * step) % n) + n) % n;
      if (!state.wordResults[idx].correct) {
        retryInputRefs.current[idx]?.focus();
        return;
      }
    }
  }

  // Per-word Enter: check current word immediately, update state, move to next wrong
  function handleRetryKeyDown(e: React.KeyboardEvent<HTMLInputElement>, sentenceId: string, wordIdx: number) {
    if (e.key === "Tab") {
      e.preventDefault();
      focusAdjacentWrongWord(sentenceId, wordIdx, e.shiftKey ? -1 : 1);
      return;
    }
    if (e.key !== "Enter") return;
    e.preventDefault();

    const state = sentenceStates[sentenceId];
    if (!state) return;
    const wr = state.wordResults[wordIdx];
    if (!wr || wr.correct) return;

    const currentValue = retryInputRefs.current[wordIdx]?.value ?? "";
    const isCorrect = tokenMatches(wr.ref, currentValue);

    if (isCorrect && wr.hintCount < wr.refNorm.length) {
      // Only credit as correct when hints have NOT fully revealed the word
      const newResults = state.wordResults.map((w, i) =>
        i === wordIdx ? { ...w, correct: true, retryValue: currentValue } : w
      );
      const allCorrect = newResults.every((w) => w.correct);
      setSentenceStates((prev) => ({
        ...prev,
        [sentenceId]: { ...prev[sentenceId], phase: allCorrect ? "done" : "feedback", wordResults: newResults },
      }));
      if (allCorrect) {
        setTimeout(() => advanceToNext(), 500);
      } else {
        const wrongAfter = newResults.findIndex((w, i) => !w.correct && i > wordIdx);
        const wrongAny = newResults.findIndex((w, i) => !w.correct);
        const focusIdx = wrongAfter !== -1 ? wrongAfter : wrongAny;
        if (focusIdx !== -1) setTimeout(() => retryInputRefs.current[focusIdx]?.focus(), 50);
      }
    } else if (isCorrect && wr.hintCount >= wr.refNorm.length) {
      // Full reveal — user copied the hint; advance without crediting
      const wrongAfter = state.wordResults.findIndex((w, i) => !w.correct && i > wordIdx);
      const wrongAny = state.wordResults.findIndex((w, i) => !w.correct && i !== wordIdx);
      const focusIdx = wrongAfter !== -1 ? wrongAfter : wrongAny;
      if (focusIdx !== -1) setTimeout(() => retryInputRefs.current[focusIdx]?.focus(), 50);
      // If no other wrong word, user must use "Xem đáp án" or the sentence stays in feedback
    } else {
      // Wrong: reveal one more hint letter
      const newHintCount = wr.hintCount + 1;
      const fullyRevealed = newHintCount >= wr.refNorm.length;
      const newResults = state.wordResults.map((w, i) =>
        i === wordIdx ? { ...w, hintCount: newHintCount, retryValue: "" } : w
      );
      setSentenceStates((prev) => ({
        ...prev,
        [sentenceId]: { ...prev[sentenceId], wordResults: newResults },
      }));
      if (!fullyRevealed) {
        // Stay on current word: re-focus after re-render (key change clears input)
        setTimeout(() => retryInputRefs.current[wordIdx]?.focus(), 50);
      }
    }
  }

  function showAnswer(sentenceId: string) {
    const s = sentences.find((x) => x.id === sentenceId);
    if (!s) return;
    setSentenceStates((prev) => {
      const before = prev[sentenceId]?.wordResults ?? [];
      const results: WordResult[] = tokenizeSentence(s.content).map((ref, i) => ({
        ref, refNorm: normalizeToken(ref), correct: false, retryValue: ref, hintCount: 0,
        // Giữ kết quả lần gõ đầu; xem đáp án khi chưa gõ = bỏ trống cả câu.
        firstOk: before[i]?.firstOk ?? false, firstGiven: before[i]?.firstGiven ?? "",
      }));
      return { ...prev, [sentenceId]: { ...prev[sentenceId], phase: "revealed", wordResults: results } };
    });
  }

  async function handleSubmit() {
    let totalWords = 0;
    let correctWords = 0;
    sentences.forEach((s) => {
      const state = sentenceStates[s.id];
      const refWords = tokenizeSentence(s.content);
      totalWords += refWords.length;
      if (state?.wordResults?.length > 0) correctWords += countCorrectWords(state.wordResults);
    });
    let score = totalWords > 0 ? Math.round((correctWords / totalWords) * 100) : 0;
    if (isPart2 && correctOption) {
      const answerScore = selectedOption === correctOption ? 100 : 0;
      score = Math.round(score * 0.7 + answerScore * 0.3);
    }
    setFinalScore(score);
    setSubmitted(true);
    onScored(score);
    if (!guest) void saveProgress({
      lessonId,
      level: dbLevel,
      score,
      status: score >= 70 ? "completed" : "in_progress",
      userAnswer: JSON.stringify(sentences.map((s) => ({ id: s.id, words: sentenceStates[s.id]?.wordResults?.map((w) => w.retryValue) ?? [] }))),
      timeSpentSeconds: getTimeSpent(sessionStart),
      attempt: { total: totalWords, mistakes: firstTryWordMistakes(sentences, sentenceStates) },
    });
  }

  function renderBlankPlaceholder(sentence: Sentence) {
    const wordCount = tokenizeSentence(sentence.content).length;
    return (
      <div className="flex flex-wrap justify-center gap-x-2 gap-y-1">
        {Array.from({ length: wordCount }).map((_, i) => (
          <span key={i} className="text-2xl md:text-3xl font-mono text-[var(--text-muted)] select-none">_</span>
        ))}
      </div>
    );
  }

  function renderFeedback(sentence: Sentence, state: SentenceState, revealed: boolean) {
    const { wordResults } = state;
    if (!wordResults || wordResults.length === 0) return null;
    return (
      <div className="flex flex-wrap justify-center items-end gap-x-2 gap-y-4">
        {wordResults.map((wr, i) => {
          if (wr.correct) {
            return <span key={i} className="text-2xl md:text-3xl font-medium text-emerald-400">{wr.ref}</span>;
          }
          if (revealed) {
            return <span key={i} className="text-2xl md:text-3xl font-medium text-orange-400">{wr.ref}</span>;
          }

          const hintStr = wr.hintCount > 0
            ? wr.refNorm.slice(0, wr.hintCount) + "*".repeat(Math.max(0, wr.refNorm.length - wr.hintCount))
            : null;

          return (
            <span key={i} className="inline-flex flex-col items-center gap-1 pb-1">
              <span className="rounded-t bg-red-50/60 px-2 pb-1">
                <input
                  key={`retry-${sentence.id}-${i}-${wr.hintCount}`}
                  ref={(el) => { retryInputRefs.current[i] = el; }}
                  type="text"
                  defaultValue=""
                  autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false}
                  onKeyDown={(e) => handleRetryKeyDown(e, sentence.id, i)}
                  className="bg-transparent border-b-2 border-red-400/60 text-2xl md:text-3xl text-center text-red-400 font-medium outline-none focus:border-red-500 transition-all"
                  style={{ width: `${Math.max(4, wr.ref.length)}ch` }}
                />
              </span>
              {hintStr ? (
                <span className={`text-xs font-mono tracking-wider ${wr.hintCount >= wr.refNorm.length ? "text-emerald-400" : "text-amber-400"}`}>
                  {hintStr}
                </span>
              ) : (
                <span className="text-xs text-[var(--text-muted)] font-mono">{wr.ref.length} letters</span>
              )}
            </span>
          );
        })}
      </div>
    );
  }

  // Score screen
  if (submitted && finalScore !== null) {
    let totalWords = 0; let correctWords = 0;
    sentences.forEach((s) => {
      const state = sentenceStates[s.id];
      const refWords = tokenizeSentence(s.content);
      totalWords += refWords.length;
      if (state?.wordResults?.length > 0) correctWords += countCorrectWords(state.wordResults);
    });
    return (
      <PostSubmitView
        score={finalScore}
        levelLabel={`Level ${dbLevel}`}
        detail={`${correctWords}/${totalWords} từ đúng`}
        audioUrl={audioUrl}
        transcriptFull={transcriptFull}
        vocabItems={keyVocab}
        nextLessonUrl={nextLessonUrl}
        onRetry={() => window.location.reload()}
        shadow={{
          lessonId,
          partNumber,
          sentences,
          correctOption,
          errorsBySentence: Object.fromEntries(
            sentences.map((s) => [s.id, (sentenceStates[s.id]?.wordResults ?? []).filter((w) => !w.correct).length])
          ),
        }}
      />
    );
  }

  return (
    <div className="flex flex-col pb-32">
      <div className="bg-[var(--bg-elevated)] rounded-xl border border-[var(--border)] p-6 mb-6 shadow-sm">
        <audio
          ref={audioRef} src={audioUrl} preload="auto"
          onLoadedMetadata={(e) => setAudioDuration((e.target as HTMLAudioElement).duration)}
          onTimeUpdate={handleTimeUpdate}
          onPlay={() => setIsPlaying(true)} onPause={() => setIsPlaying(false)} onEnded={handleEnded}
        />
        <div className="flex flex-col md:flex-row items-center gap-6">
          <button
            onMouseDown={(e) => e.preventDefault()}
            onClick={togglePlay}
            className="w-16 h-16 rounded-full bg-[var(--practice-accent)] text-white flex items-center justify-center shadow-lg shadow-[var(--practice-accent)]/20 hover:scale-105 active:scale-95 transition-transform flex-shrink-0"
          >
            {isPlaying ? <Pause size={24} /> : <Play size={24} style={{ marginLeft: 2 }} />}
          </button>
          <div className="flex-grow w-full">
            <div className="flex justify-between items-center mb-3">
              <span className="font-mono text-xs font-semibold text-[var(--text-secondary)]">{fmt(audioCurrent)}</span>
              <span className="font-mono text-xs font-semibold text-[var(--text-secondary)]">{audioDuration > 0 ? fmt(audioDuration) : "--:--"}</span>
            </div>
            <div
              className="relative h-2 bg-[var(--bg-secondary)] rounded-full cursor-pointer group"
              onMouseDown={(e) => e.preventDefault()}
              onClick={handleSeek}
            >
              <div className="absolute top-0 left-0 h-full bg-[var(--practice-accent)] rounded-full transition-[width] duration-100" style={{ width: `${audioDuration > 0 ? (audioCurrent / audioDuration) * 100 : 0}%` }} />
              <div
                className="absolute w-4 h-4 bg-[var(--practice-accent)] border-2 border-white rounded-full shadow-md opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"
                style={{ top: "50%", left: `${audioDuration > 0 ? (audioCurrent / audioDuration) * 100 : 0}%`, transform: "translate(-50%, -50%)" }}
              />
            </div>
          </div>
          <div className="flex items-center bg-[var(--bg-secondary)] p-1 rounded-lg border border-[var(--border)]/40">
            {SPEEDS.map((s) => (
              <button
                key={s}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => setSpeed(s)}
                className={`px-3 py-1.5 text-xs font-mono font-semibold rounded transition-all ${speed === s ? "bg-[var(--practice-accent)] text-white shadow-sm" : "text-[var(--text-secondary)] hover:text-[var(--practice-accent)]"}`}
              >
                {s}×
              </button>
            ))}
          </div>
        </div>
      </div>

      {!isPart2 && (
        <div className="flex items-center justify-between mb-8">
          <span className="text-xs text-[var(--text-muted)]">Câu {activeIdx + 1} / {sentences.length}</span>
          <div className="flex gap-1.5">
            {sentences.map((s, i) => {
              const state = sentenceStates[s.id];
              const isDone = state?.phase === "done"; const isRevealed = state?.phase === "revealed";
              const isFeedback = state?.phase === "feedback"; const isActive = i === activeIdx;
              return (
                <div key={s.id} className={`rounded-full transition-all duration-300 ${
                  isDone ? "w-2 h-2 bg-emerald-400" : isRevealed ? "w-2 h-2 bg-[var(--text-muted)]"
                  : isFeedback ? "w-2 h-2 bg-orange-400" : isActive ? "w-4 h-2 bg-[var(--practice-accent)]" : "w-2 h-2 bg-[var(--bg-secondary)]"
                }`} />
              );
            })}
          </div>
        </div>
      )}

      {isPart2 && part2AllDone && (
        <Part2Result
          sentences={sentences} answerRevealed={answerRevealed} selectedOption={selectedOption}
          correctOption={correctOption} explanation={explanation}
          onSelect={(opt) => { setSelectedOption(opt); setAnswerRevealed(true); }}
        />
      )}

      {!(isPart2 ? part2AllDone : showSubmit) && activeSentence && activeSentenceState && (
        <div className="flex-1 flex flex-col items-center justify-center text-center px-2 py-10 min-h-[260px]">
          {isPart2 && activeSentence.optionLabel && (
            <div className="text-xs font-bold uppercase tracking-widest mb-5 text-[var(--accent-primary)]">Đáp án {activeSentence.optionLabel}</div>
          )}
          {activeSentence.speaker && !isPart2 && (
            <div className={`text-xs font-bold uppercase tracking-widest mb-5 ${activeSentence.speaker === "W" ? "text-pink-400" : activeSentence.speaker === "M" ? "text-blue-400" : "text-[var(--text-muted)]"}`}>
              {activeSentence.speaker === "W" ? "Woman" : activeSentence.speaker === "M" ? "Man" : activeSentence.speaker}
            </div>
          )}
          <div className="mb-6 min-h-[80px] flex items-center justify-center">
            {activeSentenceState.phase === "blank" && renderBlankPlaceholder(activeSentence)}
            {activeSentenceState.phase === "feedback" && renderFeedback(activeSentence, activeSentenceState, false)}
            {activeSentenceState.phase === "revealed" && renderFeedback(activeSentence, activeSentenceState, true)}
            {/* Hiện lại đúng những từ học viên phải gõ (đã bỏ tiền tố người nói) */}
            {activeSentenceState.phase === "done" && <div className="text-2xl md:text-3xl font-medium text-emerald-400">{tokenizeSentence(activeSentence.content).join(" ")}</div>}
          </div>
          {activeSentenceState.phase === "blank" && (
            <div className="w-full max-w-xl">
              <div className="bg-[var(--bg-elevated)] rounded-xl border-2 border-[var(--border)] focus-within:border-[var(--practice-accent)] transition-colors shadow-sm">
                <input
                  ref={mainInputRef} type="text" value={activeSentenceState.inputValue}
                  onChange={(e) => updateInput(activeSentence.id, e.target.value)}
                  onKeyDown={(e) => handleMainInputKeyDown(e, activeSentence.id)}
                  placeholder="Gõ những gì bạn nghe được..."
                  autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false}
                  className="w-full px-5 py-4 bg-transparent text-[var(--text-primary)] text-lg outline-none text-center"
                />
              </div>
              <KeyboardHints mode="sentence" />
            </div>
          )}
          {activeSentenceState.phase === "feedback" && (
            <div className="flex flex-col items-center gap-3 mt-4">
              <KeyboardHints mode="words" />
              <button
                onClick={() => showAnswer(activeSentence.id)}
                className="flex items-center gap-1.5 px-4 py-2 rounded-full text-sm text-[var(--text-secondary)] hover:bg-[var(--bg-secondary)] transition-colors border border-[var(--border)]"
              >
                Xem đáp án
              </button>
            </div>
          )}
          {activeSentenceState.phase === "revealed" && (
            <button onClick={() => advanceToNext()} className="btn-secondary px-6 py-2 rounded-xl text-sm mt-4">Câu tiếp theo →</button>
          )}
          {activeSentenceState.phase === "done" && <p className="text-xs text-emerald-400 animate-pulse mt-2">Đúng rồi!</p>}
        </div>
      )}

      {showSubmit && (
        <div className="flex flex-col items-center justify-center gap-4 py-16">
          <p className="text-[var(--text-muted)] text-sm">Bạn đã hoàn thành tất cả các câu!</p>
          <button onClick={handleSubmit} className="btn-primary px-12 py-3 rounded-xl font-display font-bold text-lg">Nộp bài</button>
        </div>
      )}

      {/* Floating bottom action bar */}
      {!submitted && !showSubmit && !(isPart2 && part2AllDone && !answerRevealed) && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-4 z-40">
          <div className="flex flex-col items-center gap-1.5">
            <button
              onMouseDown={(e) => e.preventDefault()}
              onClick={handleReplay}
              className="flex items-center gap-2 px-6 py-3 bg-[var(--bg-elevated)] border border-[var(--border)] rounded-full text-[var(--text-secondary)] hover:border-[var(--practice-accent)] hover:text-[var(--practice-accent)] transition-all shadow-sm text-sm font-medium"
            >
              <RotateCcw size={14} />
              Replay
            </button>
            <div className="flex gap-1">
              {Array.from({ length: MAX_REPLAY }).map((_, i) => (
                <div key={i} className={`w-1.5 h-1.5 rounded-full transition-colors ${i < replayCount ? "bg-[var(--practice-accent)]" : "bg-[var(--bg-secondary)]"}`} />
              ))}
            </div>
          </div>
          {isPart2 && answerRevealed ? (
            <button
              onMouseDown={(e) => e.preventDefault()}
              onClick={handleSubmit}
              className="flex items-center gap-2 px-8 py-3 bg-[var(--practice-accent)] text-white rounded-full text-sm font-bold shadow-xl shadow-[var(--practice-accent)]/20 hover:opacity-90 active:scale-95 transition-all"
            >
              Nộp bài
            </button>
          ) : null}
        </div>
      )}
    </div>
  );
}
