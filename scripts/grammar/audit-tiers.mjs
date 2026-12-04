// Dò luật phân bậc bắt quá rộng trong tiers.mjs.
//
// Lỗi hay gặp nhất của khu này là regex dò một chuỗi tiếng Việt trơ, không có
// ranh giới từ: /ước/ khớp "trước", /bằng/ khớp "bằng chứng", /mệnh đề/ có
// trong vô số lời giải. Nó không làm hỏng build, không sai nhãn rõ ràng, chỉ
// lệch bậc vài chục câu — im lặng.
//
// Cách đo: chạy từng regex trên lời giải của CẢ BANK, rồi xem ký tự liền trước
// và liền sau chỗ khớp. Khớp mà hai bên vẫn là chữ cái nghĩa là nó cắn vào
// giữa một từ khác.
//
//   node scripts/grammar/audit-tiers.mjs

import fs from "node:fs";
import { TIER_TABLES } from "./tiers.mjs";

const src = fs.readFileSync("lib/grammar/questions.ts", "utf8");
const QS = JSON.parse(src.slice(src.indexOf("["), src.lastIndexOf("] as any[]") + 1));
const HAY = QS.map((q) => `${q.explanation_grammar ?? ""} ${q.explanation_reason ?? ""}`);

const LETTER = /\p{L}/u;

/** Khớp nằm lọt giữa một từ khác (hai bên vẫn là chữ cái). */
function isMidWord(text, m) {
  const before = text[m.index - 1];
  const after = text[m.index + m[0].length];
  return (before && LETTER.test(before)) || (after && LETTER.test(after));
}

const rows = [];
for (const [topic, table] of Object.entries(TIER_TABLES)) {
  if (topic === "Part 5 tổng hợp") continue; // luật gộp lại từ các thẻ kia
  for (const [tier, form, sign] of table.rules) {
    if (typeof sign !== "object" || !sign.source) continue; // luật hàm, không dò được
    const re = new RegExp(sign.source, sign.flags.includes("g") ? sign.flags : sign.flags + "g");
    let hits = 0, mid = 0;
    const samples = new Map();
    for (const text of HAY) {
      re.lastIndex = 0;
      let m, counted = false;
      while ((m = re.exec(text))) {
        if (!counted) { hits++; counted = true; }
        if (isMidWord(text, m)) {
          mid++;
          const ctx = text.slice(Math.max(0, m.index - 6), m.index + m[0].length + 6).replace(/\s+/g, " ");
          if (samples.size < 3) samples.set(ctx, (samples.get(ctx) ?? 0) + 1);
        }
        if (m[0] === "") break;
      }
    }
    if (mid > 0) rows.push({ topic, tier, form, source: sign.source, hits, mid, samples: [...samples.keys()] });
  }
}

rows.sort((a, b) => b.mid - a.mid);
if (!rows.length) {
  console.log("Không luật nào khớp vào giữa từ khác.");
} else {
  console.log(`${rows.length} luật khớp vào giữa từ khác (sắp theo số lần giảm dần):\n`);
  for (const r of rows) {
    console.log(`  ${r.mid} lần giữa-từ · ${r.hits} câu dính · bậc ${r.tier} · ${r.topic} — ${r.form}`);
    console.log(`     /${r.source}/`);
    for (const s of r.samples) console.log(`     ví dụ: …${s}…`);
  }
}
