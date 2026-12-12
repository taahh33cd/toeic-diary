/**
 * Gói Tự luyện (Khoá 0) — monthly subscription config + helpers.
 *
 * Plans: 1 / 6 / 12 months. Buying extends `Profile.premiumUntil` from the
 * later of now and the current expiry, so renewing early loses no days.
 * Legacy buyers of the old 49k lifetime unlock keep `0` in enrolledCourses
 * and never need to renew.
 *
 * Payment: payOS (auto-reconciled via webhook + status polling) when the
 * PAYOS_* env vars are set; otherwise the old manual flow (Techcombank VietQR,
 * buyer clicks "I have transferred", admin approves in /admin/purchases).
 */

import { randomBytes } from "crypto";

export * from "./khoa0-plans";

// ── Manual-transfer fallback (used until payOS keys are configured) ─────────

// Techcombank account that receives transfers (same as the fee-receipt QR).
export const BANK_ACCOUNT = "7313779966";
export const BANK_CODE = "TCB"; // VietQR short code for Techcombank
export const BANK_LABEL = "Techcombank";
export const BANK_OWNER = "LAM QUANG HIEU";

/**
 * Builds a VietQR image URL that pre-fills amount + transfer note so the buyer
 * only has to scan and confirm. `bank` is a VietQR bank code or BIN.
 */
export function buildVietQrUrl(opts: {
  bank: string;
  account: string;
  owner: string;
  amount: number;
  note: string;
}): string {
  const params = new URLSearchParams({
    amount: String(opts.amount),
    addInfo: opts.note,
    accountName: opts.owner,
  });
  return `https://img.vietqr.io/image/${opts.bank}-${opts.account}-compact2.png?${params.toString()}`;
}

// Uppercase, no ambiguous characters (0/O, 1/I) so hand-typed notes still match.
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/**
 * Generates a transfer-note order code, e.g. "TLAB2CD3E". 9 characters so it
 * fits payOS's shortest description limit.
 */
export function generatePurchaseCode(): string {
  const bytes = randomBytes(7);
  let s = "";
  for (let i = 0; i < bytes.length; i++) {
    s += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return `TL${s}`;
}

/** payOS needs a positive integer order code; time-based + random suffix. */
export function generateOrderCode(): number {
  return Math.floor(Date.now() / 1000) * 1000 + Math.floor(Math.random() * 1000);
}
