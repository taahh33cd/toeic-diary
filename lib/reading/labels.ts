/** Nhãn, màu, link dùng chung cho dashboard Reading (server lẫn client). */
import type { PassageType } from "./dashboard";

export const TYPE_LABEL: Record<PassageType, string> = { single: "Đoạn đơn", double: "Đoạn đôi", triple: "Đoạn ba" };

const CATEGORY_LABEL: Record<string, string> = {
  "A. E-MAIL - LETTER": "Email – Thư",
  "B. NOTICE - MEMO - ARTICLE": "Thông báo – Memo – Bài báo",
  "C. ADVERTISEMENT": "Quảng cáo",
  "D. WEB PAGE": "Trang web",
  "E. MESSAGE CHAIN - CHAT DISCUSSION": "Chuỗi tin nhắn – Chat",
  "F. OTHERS": "Khác",
};
export const categoryLabel = (c: string | null) => (c ? CATEGORY_LABEL[c] ?? c.replace(/^[A-Z]\.\s*/, "") : "");

/** <50 đỏ, 50–79 vàng, ≥80 xanh — như các trang khác */
export const scoreColor = (p: number) => (p >= 80 ? "var(--accent-green)" : p >= 50 ? "var(--accent-yellow)" : "var(--accent-red)");

export const passageHref = (p: { type: string; passageId: string; category: string | null }) =>
  `/reading-practice/${p.type}/${p.passageId}?cat=${p.category ? encodeURIComponent(p.category) : "all"}`;
