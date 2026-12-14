/**
 * Kiểm tra nhanh 10 câu — chấm ở trình duyệt, không cần đăng nhập.
 * 10 câu chỉ đủ cho một KHOẢNG điểm thô, nên luôn hiện dạng "khoảng X–Y" và
 * mời làm đề full để biết chính xác.
 */

import data from "./questions.generated.json";
import { calcEtsScore } from "@/lib/ets-scale";

export type QuickQuestion = {
  id: string;
  part: number;
  audio: string | null;
  image: string | null;
  imageWidth: number | null;
  groupSize: number;
  prompt: string | null;
  options: Record<string, string>;
  showText: boolean;
  answer: string;
  passage: { label: string; text: string }[] | null;
  reasoning: string | null;
};

export const QUICK_QUESTIONS = data.questions as QuickQuestion[];
export const QUICK_SOURCE = data.source;

/** Số câu mỗi Part trong đề thật — Part trượt có nhiều câu hơn thì "cần luyện" hơn. */
const PART_WEIGHT: Record<number, number> = { 1: 6, 2: 25, 3: 39, 4: 30, 5: 30, 6: 16, 7: 54 };

export type QuickResult = {
  correct: number;
  total: number;
  listening: { correct: number; total: number };
  reading: { correct: number; total: number };
  estimate: number;
  low: number;
  high: number;
  /** Part cần luyện nhất (sai, nặng điểm nhất), null = đúng hết */
  weakest: number | null;
  wrongParts: number[];
};

const round5 = (n: number) => Math.round(n / 5) * 5;

export function scoreQuick(answers: Record<string, string>): QuickResult {
  const sec = { listening: { correct: 0, total: 0 }, reading: { correct: 0, total: 0 } };
  const wrong = new Set<number>();
  for (const q of QUICK_QUESTIONS) {
    const s = q.part <= 4 ? sec.listening : sec.reading;
    s.total++;
    if (answers[q.id] === q.answer) s.correct++;
    else wrong.add(q.part);
  }
  // Co về 55% một chút: 0/5 hay 5/5 trên 5 câu không có nghĩa là 5 hay 495 điểm.
  const acc = (s: { correct: number; total: number }) => (s.correct + 1.1) / (s.total + 2);
  const ets = calcEtsScore(Math.round(acc(sec.listening) * 100), 0, 0, 0, Math.round(acc(sec.reading) * 100), 0, 0);
  const estimate = round5(ets.total);
  const wrongParts = [...wrong].sort((a, b) => a - b);
  const weakest = wrongParts.length ? [...wrongParts].sort((a, b) => PART_WEIGHT[b] - PART_WEIGHT[a])[0] : null;
  return {
    correct: sec.listening.correct + sec.reading.correct,
    total: sec.listening.total + sec.reading.total,
    listening: sec.listening,
    reading: sec.reading,
    estimate,
    low: Math.max(10, estimate - 75),
    high: Math.min(990, estimate + 75),
    weakest,
    wrongParts,
  };
}
