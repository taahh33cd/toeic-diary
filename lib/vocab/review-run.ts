/**
 * lib/vocab/review-run.ts — "Giao ôn tập" một bộ từ + cuộc đua trên lớp.
 *
 * Một run = một lần giao: server tạo một BTVN gói (lib/vocab/hw-pack.ts) cho
 * lớp/HV, đánh dấu `review` = id run và `skipLearn` (bỏ lật thẻ). Học viên
 * làm bằng chính trang gói (/journal/vocab/bai-tap/...) ở nhà hay trên lớp;
 * mỗi câu trả lời gửi về run để tính điểm. Giáo viên chiếu màn theo dõi
 * (phòng chờ có QR → đường đua → bục vinh quang).
 *
 * File này dùng được ở cả client và server.
 */

/** Game trong gói ôn: chơi hết một lượt là xong hoạt động. */
export const GAME_MODES = ["game-match", "game-rain"] as const;
export type GameMode = (typeof GAME_MODES)[number];
export const isGameMode = (m: string): m is GameMode => (GAME_MODES as readonly string[]).includes(m);

export const GAME_LABEL: Record<GameMode, string> = {
  "game-match": "Ghép cặp tốc độ",
  "game-rain": "Mưa từ",
};

export type RunStatus = "lobby" | "racing" | "ended";

/** Đường dẫn vào nhanh của học viên (trên web học viên). */
export const joinPath = (code: string) => `/on/${code}`;

/**
 * Điểm một câu, kiểu Wayground: chỉ lần trả lời ĐẦU của mỗi từ trong một hoạt
 * động mới có điểm (100 + thưởng nhanh + thưởng chuỗi). Câu hỏi lại: 0 điểm.
 */
export function diemCau(a: { first: boolean; ok: boolean; ms: number | null; streak: number }): number {
  if (!a.first || !a.ok) return 0;
  const s = a.ms ?? 99_999;
  const nhanh = s < 3000 ? 50 : s < 6000 ? 30 : s < 10_000 ? 10 : 0;
  return 100 + nhanh + Math.min(a.streak, 5) * 5;
}

/** Điểm một lượt game, quy đổi để ngang khoảng 4–8 câu trả lời đúng. */
export function diemGame(g: { game: GameMode; seconds?: number; cleared?: number }): number {
  if (g.game === "game-match") return Math.max(200, Math.min(800, Math.round(900 - (g.seconds ?? 90) * 10)));
  return Math.max(100, Math.min(900, (g.cleared ?? 0) * 30));
}

/** Một học viên trên bảng theo dõi. */
export interface RunPlayer {
  code: string;
  name: string;
  score: number;
  answered: number;
  correct: number;
  streak: number;
  bestStreak: number;
  progress: number;
  wrongCount: number;
  wrongWords: string[];
  live: boolean;
  finished: boolean;
  /** Giây từ lúc bắt đầu đua (hoặc lúc vào phòng) tới lúc xong */
  seconds: number | null;
}

export interface RunView {
  id: string;
  code: string;
  title: string;
  deckId: string;
  status: RunStatus;
  timeLimitSec: number | null;
  startedAt: string | null;
  endedAt: string | null;
  /** Số HV được giao */
  invited: number;
  players: RunPlayer[];
  hard: { wordKey: string; word: string; meaningVi: string | null; n: number }[];
  modes: string[];
  classIds: string[];
  codes: string[];
  now: string;
}

/** Hạng + điểm của chính học viên, trả về sau mỗi câu. */
export interface MyRank {
  status: RunStatus;
  rank: number;
  total: number;
  score: number;
  streak: number;
  gained: number;
  /** Hạng thay đổi so với câu trước (dương = lên) */
  delta: number;
  /** Cách người xếp ngay trên bao nhiêu điểm; null = đang hạng 1 */
  gap: number | null;
  aboveName: string | null;
}
