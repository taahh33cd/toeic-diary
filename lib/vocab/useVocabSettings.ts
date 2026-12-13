"use client";

/**
 * Tuỳ chỉnh Học / Ôn của tài khoản (lib/vocab/settings.ts) dùng ở client.
 *
 * Bản trên máy (localStorage) cho dùng ngay khi mở trang; bản trên server
 * tải một lần mỗi lần mở web rồi đè lên. Đổi cài đặt → cập nhật mọi nơi đang
 * dùng ngay lập tức và gửi lên server (gom các lần bấm liên tiếp).
 */

import { useSyncExternalStore } from "react";
import { DEFAULT_SETTINGS, normSettings, type VocabSettings } from "./settings";

const KEY = "vocab:settings";
let cur: VocabSettings | null = null;
let daTai = false;
let henGui: ReturnType<typeof setTimeout> | undefined;
const subs = new Set<() => void>();

function docMay(): VocabSettings {
  if (cur) return cur;
  try {
    const raw = localStorage.getItem(KEY);
    cur = normSettings(raw ? JSON.parse(raw) : null);
  } catch {
    cur = DEFAULT_SETTINGS;
  }
  return cur;
}

function dat(next: VocabSettings) {
  cur = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* chế độ riêng tư: vẫn dùng được trong lần mở này */
  }
  subs.forEach((f) => f());
}

function taiServer() {
  if (daTai) return;
  daTai = true;
  fetch("/api/vocab/settings", { cache: "no-store" })
    .then((r) => (r.ok ? r.json() : null))
    .then((j: { settings?: unknown } | null) => {
      if (j?.settings) dat(normSettings(j.settings));
    })
    .catch(() => {
      daTai = false; // mất mạng: lần sau thử lại
    });
}

function subscribe(f: () => void) {
  subs.add(f);
  taiServer();
  return () => subs.delete(f);
}

/** Lưu cài đặt mới (cả bộ). */
export function saveVocabSettings(next: VocabSettings) {
  dat(normSettings(next));
  clearTimeout(henGui);
  henGui = setTimeout(() => {
    void fetch("/api/vocab/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ settings: cur }),
    }).catch(() => undefined);
  }, 600);
}

export function useVocabSettings(): VocabSettings {
  return useSyncExternalStore(subscribe, docMay, () => DEFAULT_SETTINGS);
}
