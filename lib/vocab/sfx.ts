"use client";

import { useSyncExternalStore } from "react";

/**
 * Âm thanh cho game ôn từ, tạo bằng Web Audio — không tải file nào.
 * Bật mặc định; tắt/bật lưu ở localStorage để nhớ cho lần sau.
 */

const KEY = "vocab:sound";
const EVT = "vocab:sound";

export function isSoundOn(): boolean {
  try {
    return localStorage.getItem(KEY) !== "off";
  } catch {
    return true;
  }
}

export function setSoundOn(on: boolean) {
  try {
    localStorage.setItem(KEY, on ? "on" : "off");
  } catch {
    /* chế độ riêng tư */
  }
  window.dispatchEvent(new Event(EVT));
}

export function useSoundOn(): boolean {
  return useSyncExternalStore(
    (cb) => {
      window.addEventListener(EVT, cb);
      return () => window.removeEventListener(EVT, cb);
    },
    isSoundOn,
    () => true
  );
}

let ctx: AudioContext | null = null;

function phat(notes: number[], opts: { dur?: number; gap?: number; type?: OscillatorType; vol?: number } = {}) {
  if (typeof window === "undefined" || !isSoundOn()) return;
  try {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx ??= new AC();
    if (ctx.state === "suspended") void ctx.resume();
    const { dur = 0.09, gap = 0.075, type = "sine", vol = 0.12 } = opts;
    notes.forEach((f, i) => {
      const t = ctx!.currentTime + i * gap;
      const o = ctx!.createOscillator();
      const g = ctx!.createGain();
      o.type = type;
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g).connect(ctx!.destination);
      o.start(t);
      o.stop(t + dur + 0.02);
    });
  } catch {
    /* trình duyệt chặn âm thanh — bỏ qua */
  }
}

export const sfx = {
  correct: () => phat([660, 990]),
  wrong: () => phat([233, 185], { dur: 0.16, gap: 0.1, type: "triangle", vol: 0.14 }),
  /** Combo càng cao càng nhiều nốt */
  combo: (n: number) => phat([523, 659, 784, 1047].slice(0, Math.min(Math.max(n, 2), 4)), { dur: 0.08, gap: 0.06 }),
  tap: () => phat([880], { dur: 0.04, vol: 0.06 }),
  finish: () => phat([523, 659, 784, 1047, 1319], { dur: 0.14, gap: 0.09, type: "triangle", vol: 0.12 }),
};
