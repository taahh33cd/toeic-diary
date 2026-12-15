/**
 * Phía client của "lưu từ từ trang bài tập". Xem lib/vocab/save-source.ts.
 */

import type { SaveSource } from "./save-source";

export interface SaveItemInput {
  word: string;
  vi?: string;
  ipa?: string;
  pos?: string;
  example?: string;
  imageUrl?: string;
  audioUrl?: string;
  context?: string;
  /** Nhãn nguồn đầy đủ, vd "Reading · Part 7 · Bài … · Câu 3" */
  label?: string;
  url?: string;
}

export interface SaveResponse {
  ok: true;
  deckId: string;
  deckTitle: string;
  results: { wordKey: string; cardId: string; created: boolean }[];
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

function baoDoi() {
  window.dispatchEvent(new Event("vocab:changed"));
  window.dispatchEvent(new Event("decks:changed"));
}

/** Bỏ trường rỗng để zod phía server không bắt lỗi chuỗi rỗng / quá dài. */
function gon(it: SaveItemInput): SaveItemInput {
  const out: Record<string, string> = {};
  const max: Record<string, number> = { word: 120, vi: 300, ipa: 120, pos: 30, example: 1000, context: 400, label: 120, url: 300 };
  for (const [k, v] of Object.entries(it)) {
    if (typeof v !== "string") continue;
    const t = v.replace(/\s+/g, " ").trim();
    if (!t) continue;
    out[k] = max[k] ? t.slice(0, max[k]) : t;
  }
  return out as unknown as SaveItemInput;
}

export async function saveWords(source: SaveSource, items: SaveItemInput[]) {
  const r = await call<SaveResponse>("/api/flashcards/words/save", {
    method: "POST",
    body: JSON.stringify({ source, items: items.map(gon) }),
  });
  baoDoi();
  return r;
}

export async function unsaveCard(cardId: string) {
  await call<{ ok: true }>(`/api/flashcards/words/save?cardId=${encodeURIComponent(cardId)}`, { method: "DELETE" });
  baoDoi();
}

export function wordStatus(words: string[], url?: string) {
  return call<{ inBook: string[]; here: Record<string, string> }>("/api/flashcards/words/status", {
    method: "POST",
    body: JSON.stringify({ words: words.slice(0, 200), url }),
  });
}

// ── Nguồn của trang đang mở — để "bôi đen để lưu" cũng ghi đúng bài ─────────

let nguonTrang: { label: string; url: string } | null = null;

export function setPageVocabSource(v: { label: string; url: string } | null) {
  nguonTrang = v;
}

export function getPageVocabSource() {
  return nguonTrang;
}
