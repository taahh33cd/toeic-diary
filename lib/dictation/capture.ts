/** Gom lỗi "lần thử đầu" ở client trước khi gửi saveProgress (Level 1–2: chỗ trống). */
export type FirstTryMistake = { e: string; g: string };

type BlankLike = { id: string; answer: string };
type StateLike = { value: string; status: string; firstWrong?: string };

export function firstTryMistakes(blanks: BlankLike[], states: Record<string, StateLike | undefined>): FirstTryMistake[] {
  const out: FirstTryMistake[] = [];
  for (const b of blanks) {
    const st = states[b.id];
    if (st?.firstWrong !== undefined) out.push({ e: b.answer, g: st.firstWrong });
    else if (st?.status !== "correct") out.push({ e: b.answer, g: st?.value ?? "" });
  }
  return out;
}
