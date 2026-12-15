/**
 * lib/vocab/hw-pack.ts — BTVN từ vựng dạng gói: "Học + Luyện nhớ" một bộ thẻ.
 *
 * Một gói là MỘT mục BTVN có `deckId` và `modes` (các hoạt động Luyện nhớ).
 * Học viên mở một link duy nhất: lật hết thẻ (Học) → màn "Xong phần Học" →
 * Luyện nhớ, các hoạt động mở khoá lần lượt theo MODE_ORDER. Mỗi hoạt động hỏi
 * đủ mọi từ, câu sai hỏi lại tới khi đúng. Xong hết thì mục tự được tick.
 *
 * VDTV là một mục link ngoài bình thường đứng ngay sau, học viên tự tick.
 * Mục chỉ có `deckId` mà không có `modes` là bài flashcard kiểu cũ.
 *
 * File này dùng được ở cả client và server (không đụng DB).
 */

import type { HwItem } from "@/lib/firebase/types";
import type { QuizType } from "./quiz";
import { GAME_MODES } from "./review-run";

/** Thứ tự làm cố định, dễ → khó: chọn trước gõ sau, nhìn chữ trước nghe sau. */
export const MODE_ORDER: QuizType[] = [
  "word-to-meaning",
  "meaning-to-word",
  "word-to-image",
  "image-to-word",
  "listen-to-word",
  "listen-to-meaning",
  "listen-to-image",
  "cloze-to-word",
  "wordform-to-word",
  "meaning-to-typing",
  "image-to-typing",
  "cloze-to-typing",
  "listen-to-typing",
];

/** 6 dạng mặc định: phủ nhớ nghĩa, nghe nhận ra từ, viết đúng chính tả. */
export const DEFAULT_PACK_MODES: QuizType[] = [
  "word-to-meaning",
  "meaning-to-word",
  "listen-to-word",
  "listen-to-meaning",
  "meaning-to-typing",
  "listen-to-typing",
];

export const PRACTICE_NAME = "Luyện nhớ";

export function orderModes(modes: readonly string[]): QuizType[] {
  const set = new Set(modes);
  return MODE_ORDER.filter((m) => set.has(m));
}

/**
 * Mọi hoạt động của một gói, đúng thứ tự làm: Luyện nhớ trước, game (chỉ có
 * ở gói "Giao ôn tập", lib/vocab/review-run.ts) sau cùng.
 */
export function packModes(modes: readonly string[]): string[] {
  const set = new Set(modes);
  return [...orderModes(modes), ...GAME_MODES.filter((g) => set.has(g))];
}

export function isPack(item: Pick<HwItem, "deckId" | "modes"> | null | undefined): boolean {
  return !!item?.deckId && Array.isArray(item.modes) && item.modes.length > 0;
}

/** Link trong journal. hwId không lưu trong mục (mẫu/giáo trình chép sang BTVN khác) mà gắn lúc hiện. */
export function packPath(deckId: string, hwId?: string): string {
  return `/journal/vocab/bai-tap/${deckId}${hwId ? `?hw=${encodeURIComponent(hwId)}` : ""}`;
}

export function packText(title: string): string {
  return `Từ vựng: ${title} — Học + ${PRACTICE_NAME}`;
}

/** Ước lượng phút: lật thẻ ~30s/từ, mỗi hoạt động ~7s/từ. */
export function packMinutes(cards: number, modes: number): number {
  return Math.max(5, Math.round(cards * 0.5 + cards * modes * 0.12));
}

/** Một bộ giáo viên chọn được (GET /api/admin/vocab-hw/decks). */
export interface PackDeckRow {
  id: string;
  title: string;
  slug: string;
  part: number | null;
  cardCount: number;
  /** Số thẻ có ảnh / có câu ví dụ — để làm mờ hoạt động bộ chưa đủ dữ liệu. */
  withImage: number;
  withExample: number;
}

// ─── Tiến độ ────────────────────────────────────────────────────────────────

export interface ModeState {
  /** Kết quả lần trả lời ĐẦU của từng từ (true = đúng ngay). */
  first: Record<string, boolean>;
  /** Các từ đã trả lời đúng (sau bao nhiêu lần cũng được). */
  cleared: string[];
  done: boolean;
}

export interface PackState {
  flipped: string[];
  learnDone: boolean;
  /** Đã bấm "Bắt đầu Luyện nhớ" — từ đây không xem lại thẻ được nữa. */
  started: boolean;
  modes: Record<string, ModeState>;
  /** Số lần sai của từng từ, cộng dồn mọi hoạt động. */
  missed: Record<string, number>;
}

export function emptyState(): PackState {
  return { flipped: [], learnDone: false, started: false, modes: {}, missed: {} };
}

export function normState(raw: unknown): PackState {
  const s = (raw && typeof raw === "object" ? raw : {}) as Partial<PackState>;
  const modes: Record<string, ModeState> = {};
  for (const [k, v] of Object.entries(s.modes ?? {})) {
    if (!v || typeof v !== "object") continue;
    modes[k] = {
      first: v.first && typeof v.first === "object" ? v.first : {},
      cleared: Array.isArray(v.cleared) ? v.cleared.filter((x) => typeof x === "string") : [],
      done: v.done === true,
    };
  }
  return {
    flipped: Array.isArray(s.flipped) ? s.flipped.filter((x) => typeof x === "string") : [],
    learnDone: s.learnDone === true,
    started: s.started === true,
    modes,
    missed: s.missed && typeof s.missed === "object" ? s.missed : {},
  };
}

/** Gộp bản client gửi lên vào bản đang lưu: các cờ "đã xong" không bao giờ lùi. */
export function mergeState(cur: PackState, next: PackState): PackState {
  const modes: Record<string, ModeState> = { ...cur.modes };
  for (const [k, v] of Object.entries(next.modes)) {
    const c = modes[k];
    modes[k] = {
      first: { ...v.first, ...(c?.first ?? {}) }, // lần đầu đã ghi thì giữ
      cleared: [...new Set([...(c?.cleared ?? []), ...v.cleared])],
      done: (c?.done ?? false) || v.done,
    };
  }
  const missed: Record<string, number> = { ...cur.missed };
  for (const [k, n] of Object.entries(next.missed)) {
    if (typeof n === "number" && n > (missed[k] ?? 0)) missed[k] = Math.min(999, Math.floor(n));
  }
  return {
    flipped: [...new Set([...cur.flipped, ...next.flipped])],
    learnDone: cur.learnDone || next.learnDone,
    started: cur.started || next.started,
    modes,
    missed,
  };
}

export function firstPct(m: ModeState | undefined): number | null {
  if (!m) return null;
  const v = Object.values(m.first);
  if (v.length === 0) return null;
  return Math.round((v.filter(Boolean).length / v.length) * 100);
}

export function packDone(s: PackState, modes: readonly string[]): boolean {
  return s.learnDone && modes.length > 0 && modes.every((m) => s.modes[m]?.done);
}

/** Tóm tắt cho danh sách Nhiệm vụ / trang lớp. */
export interface PackSummary {
  learnDone: boolean;
  started: boolean;
  flipped: number;
  modesDone: number;
  modesTotal: number;
  done: boolean;
}

export function summarize(s: PackState, modes: readonly string[]): PackSummary {
  return {
    learnDone: s.learnDone,
    started: s.started,
    flipped: s.flipped.length,
    modesDone: modes.filter((m) => s.modes[m]?.done).length,
    modesTotal: modes.length,
    done: packDone(s, modes),
  };
}
