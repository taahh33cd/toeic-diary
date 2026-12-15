/**
 * Gọi API bộ thẻ từ phía client. Gom vào một chỗ để mọi màn dùng chung kiểu
 * dữ liệu và cách báo lỗi, thay vì mỗi component tự fetch rồi tự đoán shape.
 */

import { chonTuOn, type ReviewPick } from "./settings";

export interface DeckSummary {
  id: string;
  title: string;
  description: string | null;
  slug: string;
  visibility: "private" | "link" | "library";
  source: string;
  part: number | null;
  cardCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CardRow {
  id: string;
  word: string;
  wordKey: string;
  ipa: string | null;
  pos: string | null;
  meaningVi: string | null;
  definition: string | null;
  example: string | null;
  imageUrl: string | null;
  audioUrl: string | null;
  order: number;
}

export interface ProgressRow {
  wordKey: string;
  repCount: number;
  intervalDays: number;
  mastered: boolean;
  wrongCount: number;
  seenCount: number;
  lastReview: string | null;
  dueAt: string | null;
}

export interface DeckDetail {
  deck: DeckSummary & { cards: CardRow[] };
  progress: ProgressRow[];
  /** wordKey → cấp TOEIC (chỉ những từ đã gắn cấp) */
  levels?: Record<string, string>;
  /** Bộ thêm từ thư viện: tự cập nhật theo bản gốc nên không sửa/chia sẻ được */
  managed?: boolean;
}

export interface CardDraft {
  word: string;
  ipa?: string;
  pos?: string;
  meaningVi?: string;
  definition?: string;
  example?: string;
  imageUrl?: string;
  imagePublicId?: string;
  audioUrl?: string;
}

async function call<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    cache: "no-store",
    headers: init?.body ? { "Content-Type": "application/json" } : undefined,
    ...init,
  });
  const data = (await res.json().catch(() => null)) as (T & { error?: string }) | null;
  if (!res.ok) throw new Error(data?.error ?? `Lỗi ${res.status}`);
  return data as T;
}

export function listDecks() {
  return call<{ decks: DeckSummary[] }>("/api/flashcards/decks");
}

export function getDeck(id: string) {
  return call<DeckDetail>(`/api/flashcards/decks/${id}`);
}

export function createDeck(body: {
  title: string;
  description?: string;
  part?: number;
  source?: "manual" | "ai_bulk" | "ai_content";
  sourceRef?: string;
  cards?: CardDraft[];
}) {
  return call<{ deck: { id: string; title: string; slug: string; cardCount: number }; duplicates: string[] }>(
    "/api/flashcards/decks",
    { method: "POST", body: JSON.stringify(body) }
  );
}

export function patchDeck(id: string, body: { title?: string; description?: string; part?: number | null }) {
  return call<{ ok: true }>(`/api/flashcards/decks/${id}`, {
    method: "PATCH",
    body: JSON.stringify(body),
  });
}

export function deleteDeck(id: string) {
  return call<{ ok: true }>(`/api/flashcards/decks/${id}`, { method: "DELETE" });
}

export function putCards(id: string, cards: CardDraft[]) {
  return call<{ ok: true; cardCount: number; duplicates: string[] }>(
    `/api/flashcards/decks/${id}/cards`,
    { method: "PUT", body: JSON.stringify({ cards }) }
  );
}

export type ReviewBody =
  | { kind: "flip"; word: string; known: boolean }
  | { kind: "quiz"; word: string; correct: boolean; answerMs?: number; quizType?: string };

// ── Kho từ phẳng ────────────────────────────────────────────────────────────

export interface WordSource {
  label: string | null;
  url: string | null;
  context: string | null;
  /** YYYY-MM-DD */
  date: string;
}

/** Một TỪ trong kho: nội dung lấy từ thẻ đầu tiên tìm được, tiến độ chỉ có một. */
export interface WordRow {
  wordKey: string;
  word: string;
  ipa: string | null;
  pos: string | null;
  meaningVi: string | null;
  definition: string | null;
  example: string | null;
  imageUrl: string | null;
  audioUrl: string | null;
  part: number | null;
  /** Cấp độ TOEIC do AI gắn: "550" | "650" | "750" | "850"; null = chưa gắn */
  level: string | null;
  /** Câu gốc nơi học viên gặp từ (lưu bằng bôi đen) */
  context: string | null;
  /** Đường dẫn nội bộ của bài gặp từ */
  sourceUrl: string | null;
  sourceLabel: string | null;
  /** Mọi nơi đã gặp từ (mỗi bài đã lưu từ này một mục), cũ trước */
  sources: WordSource[];
  /** YYYY-MM-DD — ngày thẻ được tạo */
  addedDate: string;
  deckIds: string[];
  repCount: number;
  intervalDays: number;
  mastered: boolean;
  wrongCount: number;
  seenCount: number;
  /** ISO string */
  lastReview: string | null;
  /** ISO string; null = chưa ôn lần nào → đến hạn ngay */
  dueAt: string | null;
}

export function listWords() {
  return call<{ words: WordRow[] }>("/api/flashcards/words");
}

export async function quickAddWord(body: {
  word: string;
  vi?: string;
  ipa?: string;
  pos?: string;
  def?: string;
  example?: string;
  audioUrl?: string;
  part?: number;
  deckId?: string;
  context?: string;
  sourceUrl?: string;
  sourceLabel?: string;
}) {
  const r = await call<{ ok: true; deckId: string; deckTitle: string }>("/api/flashcards/words", {
    method: "POST",
    body: JSON.stringify(body),
  });
  window.dispatchEvent(new Event("vocab:changed"));
  window.dispatchEvent(new Event("decks:changed"));
  return r;
}

export async function deleteWord(word: string) {
  const r = await call<{ ok: true; removed: number }>(
    `/api/flashcards/words?word=${encodeURIComponent(word)}`,
    { method: "DELETE" }
  );
  window.dispatchEvent(new Event("vocab:changed"));
  window.dispatchEvent(new Event("decks:changed"));
  return r;
}

/** Từ này có cần ôn hôm nay không — dùng dueAt của Postgres, không tự tính lại. */
export function wordIsDue(w: Pick<WordRow, "mastered" | "dueAt">): boolean {
  if (w.mastered) return false;
  return w.dueAt === null || new Date(w.dueAt) <= new Date();
}

/** Thứ tự ôn: đến hạn (lâu nhất trước) → đang học (sắp đến hạn trước) → đã thuộc. */
/** Thứ tự từ cho phiên Ôn theo tuỳ chỉnh "Từ nào" (lib/vocab/settings.ts). */
export function thuTuOn(words: WordRow[], pick: ReviewPick): WordRow[] {
  return chonTuOn(words, pick, (w) => ({
    due: wordIsDue(w),
    mastered: w.mastered,
    wrong: w.wrongCount,
    t: w.dueAt ? new Date(w.dueAt).getTime() : 0,
  }));
}

export function xepThuTuOn(words: WordRow[]): WordRow[] {
  const t = (w: WordRow) => (w.dueAt ? new Date(w.dueAt).getTime() : 0);
  const due = words.filter(wordIsDue).sort((a, b) => t(a) - t(b));
  const learning = words.filter((w) => !w.mastered && !wordIsDue(w)).sort((a, b) => t(a) - t(b));
  const mastered = words.filter((w) => w.mastered);
  return [...due, ...learning, ...mastered];
}

// ── Tra từ & cấp độ ─────────────────────────────────────────────────────────

export type Level = "550" | "650" | "750" | "850";

export interface LexEntry {
  word: string;
  wordKey: string;
  ipa: string | null;
  pos: string | null;
  meaningVi: string | null;
  definition: string | null;
  example: string | null;
  collocations: string[];
  family: string[];
  level: Level | null;
  audioUk: string | null;
  audioUs: string | null;
}

export interface ViCandidate {
  word: string;
  pos: string;
  level: Level | null;
  note: string;
}

export type LookupResponse =
  | { dir: "en"; found: true; entry: LexEntry; aiNote?: string; owned?: { id: string; title: string } | null }
  | { dir: "en"; found: false; reason: string }
  | { dir: "vi"; ok: true; candidates: ViCandidate[] }
  | { dir: "vi"; ok: false; reason: string };

export function lookupWord(q: string, dir: "en" | "vi", signal?: AbortSignal) {
  return call<LookupResponse>(`/api/vocab/lookup?dir=${dir}&q=${encodeURIComponent(q)}`, { signal });
}

export function tagWordLevels(words: string[]) {
  return call<{ levels: Record<string, Level>; message?: string }>("/api/vocab/levels", {
    method: "POST",
    body: JSON.stringify({ words }),
  });
}

export interface SuggestedCard {
  word: string;
  pos?: string;
  meaningVi?: string;
  example?: string;
  level: Level | null;
}

export function suggestDeckWords(topic: string, level: Level, count: number) {
  return call<{ ok: true; cards: SuggestedCard[] } | { ok: false; reason: string }>("/api/vocab/suggest", {
    method: "POST",
    body: JSON.stringify({ topic, level, count }),
  });
}

// ── AI điền nghĩa ───────────────────────────────────────────────────────────

export interface EnrichedWord {
  word: string;
  ipa?: string;
  pos?: string;
  definition?: string;
  meaningVi?: string;
  example?: string;
  audioUrl?: string;
  viSource?: "cache" | "gemini" | "mymemory" | "none";
}

export function enrichWords(words: string[]) {
  return call<{ words: EnrichedWord[]; remaining: number }>("/api/flashcards/ai/enrich", {
    method: "POST",
    body: JSON.stringify({ words }),
  });
}

// ── Chia sẻ ─────────────────────────────────────────────────────────────────

export async function setShare(id: string, enabled: boolean) {
  const r = await call<{ visibility: "private" | "link"; slug: string | null }>(
    `/api/flashcards/decks/${id}/share`,
    { method: "POST", body: JSON.stringify({ enabled }) }
  );
  window.dispatchEvent(new Event("decks:changed"));
  return r;
}

// ── Thư viện bộ mẫu ─────────────────────────────────────────────────────────

export interface LibraryDeck {
  id: string;
  title: string;
  description: string | null;
  /** null khi tài khoản chưa mở khoá (không cho xem trước) */
  slug: string | null;
  part: number | null;
  cardCount: number;
  capNhat: string;
  dangLuc: string | null;
  /** Số từ trong bộ mà mình đã học rồi — tiến độ gắn theo từ nên không mất. */
  daHocTrongBo: number;
  /** Id bản trong sổ của mình, null nếu chưa thêm. */
  banSaoCuaToi: string | null;
}

export function listLibrary(part?: number) {
  const q = part ? `?part=${part}` : "";
  return call<{ decks: LibraryDeck[]; locked: boolean }>(`/api/flashcards/library${q}`);
}

export async function cloneDeck(id: string) {
  const r = await call<{ deckId: string; daCoSan: boolean }>(
    `/api/flashcards/decks/${id}/clone`,
    { method: "POST" }
  );
  window.dispatchEvent(new Event("decks:changed"));
  window.dispatchEvent(new Event("vocab:changed"));
  return r;
}

export async function setVisibility(id: string, visibility: "private" | "link" | "library") {
  const r = await call<{ visibility: "private" | "link" | "library"; slug: string | null }>(
    `/api/flashcards/decks/${id}/share`,
    { method: "POST", body: JSON.stringify({ visibility }) }
  );
  window.dispatchEvent(new Event("decks:changed"));
  return r;
}

// ── Dạng "chọn dạng từ" (Part 5 word form) ──────────────────────────────────

/**
 * Bộ phương án cho một câu hỏi chọn dạng từ.
 *
 * Server đã lọc theo câu ví dụ THẬT của thẻ (khớp exampleHash) nên trong một
 * bộ thẻ, mỗi wordKey nhiều nhất một dòng — khớp theo wordKey là đủ.
 */
export interface WordFormRow {
  id: string;
  wordKey: string;
  cloze: string;
  answer: string;
  distractors: string[];
}

export function listWordForms(deckId: string) {
  return call<{ forms: WordFormRow[] }>(
    `/api/flashcards/wordforms?deckId=${encodeURIComponent(deckId)}`
  );
}

/**
 * Học viên báo câu hỏi sai.
 *
 * Dạng này do AI soạn nên sẽ có câu hỏng lọt lưới; báo xong câu tắt ngay cho
 * mọi người, không chờ thầy duyệt — thà mất một câu còn hơn để nó dạy sai.
 */
export function reportWordForm(id: string, note?: string) {
  return call<{ ok: true }>("/api/flashcards/wordforms", {
    method: "POST",
    body: JSON.stringify({ id, note }),
  });
}

// ── Game ôn từ ──────────────────────────────────────────────────────────────

export type GameFinishInput =
  | { kind: "session"; results: boolean[]; extra?: number; allMastered?: boolean; mastered?: number; preset?: "normal" | "quick" }
  | { kind: "match"; timeMs: number; pairs: number; misses: number }
  | { kind: "synonym"; correct: number; total: number; leftSec: number }
  | { kind: "wordform"; correct: number; total: number }
  | { kind: "rain"; cleared: number; level: number }
  | { kind: "daily"; guesses: string[] };

export interface GameFinishResult {
  xp: number;
  capped: boolean;
  record: boolean;
  previousBest: number | null;
  bestCombo?: number;
  todayXp: number;
  goal: number;
  streak: number;
  rank: number | null;
}

export function finishGame(body: GameFinishInput) {
  return call<GameFinishResult>("/api/vocab/games/finish", { method: "POST", body: JSON.stringify(body) });
}

export interface BoardRow {
  rank: number;
  name: string;
  xp: number;
  move: number | null;
  isMe: boolean;
}

export interface GameStats {
  todayXp: number;
  goal: number;
  streak: number;
  bestMatchMs: number | null;
  bestCombo: number;
  top: BoardRow[];
  me: BoardRow | null;
  bestWordform: number | null;
  bestRain: number | null;
  daily: DailyStats;
}

export function getGameStats() {
  return call<GameStats>("/api/vocab/games/stats");
}

export interface Leaderboard {
  period: "week" | "month";
  reset: string;
  rows: BoardRow[];
  me: BoardRow | null;
  above: { name: string; gap: number } | null;
  total: number;
}

export function getLeaderboard(period: "week" | "month") {
  return call<Leaderboard>(`/api/vocab/leaderboard?period=${period}`);
}

export interface SynonymQuestion {
  wordKey: string;
  word: string;
  meaningVi: string | null;
  before: string;
  target: string;
  after: string;
  options: string[];
  answer: string;
  note: string;
}

export function getSynonymRound() {
  return call<{ questions: SynonymQuestion[]; message?: string }>("/api/vocab/games/synonym");
}

export function reportSynonym(wordKey: string, note?: string) {
  return call<{ ok: true }>("/api/vocab/games/synonym/report", { method: "POST", body: JSON.stringify({ wordKey, note }) });
}

export interface WordformQuestion {
  id: string;
  wordKey: string;
  cloze: string;
  answer: string;
  options: string[];
  mine: boolean;
}

export function getWordformRound() {
  return call<{ questions: WordformQuestion[] }>("/api/vocab/games/wordform");
}

export interface DailyStats {
  day: string;
  length: number;
  played: number;
  solvedCount: number;
  avgTries: number | null;
  mine: { solved: boolean; tries: number } | null;
}

export type DailyMark = "dung" | "co" | "khong";

export interface DailyCheck {
  length: number;
  rows: { guess: string; marks: DailyMark[] }[];
  solved: boolean;
  over: boolean;
  hint: string | null;
  level: string;
  answer: { word: string; meaning: string } | null;
}

export function getDaily() {
  return call<DailyStats>("/api/vocab/games/daily");
}

export function checkDaily(guesses: string[]) {
  return call<DailyCheck>("/api/vocab/games/daily", { method: "POST", body: JSON.stringify({ guesses }) });
}
