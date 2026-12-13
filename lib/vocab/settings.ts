/**
 * lib/vocab/settings.ts — tuỳ chỉnh cá nhân cho Học / Ôn từ vựng.
 *
 * Lưu theo tài khoản (bảng vocab_user_settings, một dòng JSON mỗi người),
 * dùng chung mọi bộ thẻ và mọi máy. Dùng được ở cả client và server.
 *
 * Mặc định giữ đúng cách phiên ôn chạy trước khi có tuỳ chỉnh, nên người
 * không đụng vào cài đặt không thấy gì khác.
 */

export type ReviewPick = "due" | "unmastered" | "all" | "hard";
export type ReviewKind = "mcq" | "cloze" | "listen" | "type" | "listenType";
export type Direction = "en-vi" | "vi-en" | "both";

export interface VocabSettings {
  review: {
    /** Từ nào: đến hạn trước · chưa thuộc · cả bộ · từ hay sai */
    pick: ReviewPick;
    /** Số từ mỗi phiên; 0 = tất cả */
    size: 5 | 10 | 20 | 0;
    kinds: Record<ReviewKind, boolean>;
    /** Hướng câu trắc nghiệm nghĩa */
    direction: Direction;
    /** Đúng mấy lần (liên tiếp) thì thuộc */
    masterAfter: 1 | 2;
    /** Lần đúng cuối phải là gõ từ */
    finalTyping: boolean;
    /** Giây mỗi câu; 0 = không bấm giờ */
    timer: 0 | 10 | 20;
    /** Tự đọc từ khi câu hiện ra */
    autoplay: boolean;
    showIpa: boolean;
    showImage: boolean;
  };
  learn: {
    shuffle: boolean;
    /** Mặt trước của thẻ */
    front: "word" | "meaning";
    autoplay: boolean;
  };
}

export const DEFAULT_SETTINGS: VocabSettings = {
  review: {
    pick: "due",
    size: 10,
    kinds: { mcq: true, cloze: true, listen: true, type: true, listenType: true },
    direction: "en-vi",
    masterAfter: 2,
    finalTyping: true,
    timer: 0,
    autoplay: false,
    showIpa: true,
    showImage: true,
  },
  learn: { shuffle: false, front: "word", autoplay: false },
};

/** Từ sai từ chừng này lần trở lên (cộng dồn theo lịch ôn) là "từ hay sai". */
export const HARD_LAPSES = 2;

const pickOne = <T,>(v: unknown, ok: readonly T[], d: T): T => (ok.includes(v as T) ? (v as T) : d);
const bool = (v: unknown, d: boolean) => (typeof v === "boolean" ? v : d);

/** Chuẩn hoá JSON từ DB/client: trường lạ bỏ đi, trường thiếu lấy mặc định. */
export function normSettings(raw: unknown): VocabSettings {
  const s = (raw && typeof raw === "object" ? raw : {}) as Partial<Record<keyof VocabSettings, Record<string, unknown>>>;
  const r = (s.review ?? {}) as Record<string, unknown>;
  const l = (s.learn ?? {}) as Record<string, unknown>;
  const D = DEFAULT_SETTINGS;
  const k = (r.kinds && typeof r.kinds === "object" ? r.kinds : {}) as Record<string, unknown>;
  const kinds = {
    mcq: bool(k.mcq, D.review.kinds.mcq),
    cloze: bool(k.cloze, D.review.kinds.cloze),
    listen: bool(k.listen, D.review.kinds.listen),
    type: bool(k.type, D.review.kinds.type),
    listenType: bool(k.listenType, D.review.kinds.listenType),
  };
  // Phải còn ít nhất một dạng câu
  if (!Object.values(kinds).some(Boolean)) Object.assign(kinds, D.review.kinds);
  return {
    review: {
      pick: pickOne(r.pick, ["due", "unmastered", "all", "hard"] as const, D.review.pick),
      size: pickOne(r.size, [5, 10, 20, 0] as const, D.review.size),
      kinds,
      direction: pickOne(r.direction, ["en-vi", "vi-en", "both"] as const, D.review.direction),
      masterAfter: pickOne(r.masterAfter, [1, 2] as const, D.review.masterAfter),
      finalTyping: bool(r.finalTyping, D.review.finalTyping),
      timer: pickOne(r.timer, [0, 10, 20] as const, D.review.timer),
      autoplay: bool(r.autoplay, D.review.autoplay),
      showIpa: bool(r.showIpa, D.review.showIpa),
      showImage: bool(r.showImage, D.review.showImage),
    },
    learn: {
      shuffle: bool(l.shuffle, D.learn.shuffle),
      front: pickOne(l.front, ["word", "meaning"] as const, D.learn.front),
      autoplay: bool(l.autoplay, D.learn.autoplay),
    },
  };
}

export interface PickInfo {
  due: boolean;
  mastered: boolean;
  /** Số lần sai cộng dồn theo lịch ôn */
  wrong: number;
  /** Mốc đến hạn (ms) để xếp từ quá hạn lâu nhất lên trước */
  t: number;
}

/**
 * Chọn và xếp thứ tự từ cho phiên Ôn theo "Từ nào". Số từ mỗi phiên do
 * SessionRunner cắt; phần còn lại dùng cho "Ôn tiếp".
 */
export function chonTuOn<T>(ds: T[], pick: ReviewPick, f: (x: T) => PickInfo): T[] {
  const info = new Map(ds.map((x) => [x, f(x)]));
  const g = (x: T) => info.get(x)!;
  const byT = (a: T, b: T) => g(a).t - g(b).t;
  const dueFirst = (xs: T[]) => [
    ...xs.filter((x) => g(x).due).sort(byT),
    ...xs.filter((x) => !g(x).due && !g(x).mastered).sort(byT),
    ...xs.filter((x) => !g(x).due && g(x).mastered),
  ];
  if (pick === "unmastered") return dueFirst(ds.filter((x) => !g(x).mastered));
  if (pick === "hard") return ds.filter((x) => g(x).wrong >= HARD_LAPSES).sort((a, b) => g(b).wrong - g(a).wrong || byT(a, b));
  return dueFirst(ds);
}

/** Khác mặc định ở phần Ôn không — để hiện chấm báo trên nút ⚙. */
export function reviewCustomised(s: VocabSettings): boolean {
  return JSON.stringify(s.review) !== JSON.stringify(DEFAULT_SETTINGS.review);
}

/** Mô tả ngắn cài đặt Ôn, hiện dưới nút. */
export function reviewSummary(s: VocabSettings): string {
  const r = s.review;
  const tu = { due: "đến hạn trước", unmastered: "chưa thuộc", all: "cả bộ", hard: "từ hay sai" }[r.pick];
  const parts = [`${r.size === 0 ? "Tất cả" : r.size} từ`, tu, r.masterAfter === 1 ? "đúng 1 lần là thuộc" : "đúng 2 lần"];
  if (r.timer) parts.push(`${r.timer}s/câu`);
  return parts.join(" · ");
}
