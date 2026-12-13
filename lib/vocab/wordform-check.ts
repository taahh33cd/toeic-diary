/**
 * Luật cứng cho bộ phương án "chọn dạng từ" (vocab_word_forms).
 *
 * AI sinh nhiễu rồi AI kiểm chéo vẫn lọt những câu như "tray / trained",
 * "Nowadays / now / daily / modern", "volume's", "career path". Lượt kiểm
 * chéo chỉ hỏi ngữ pháp nên không bắt được nhiễu KHÁC GỐC hay không phải một
 * dạng của từ. Luật dưới đây chặn những lỗi đó mà không cần gọi AI.
 *
 * Dùng được ở cả client và server. Kiểm từ có thật hay không (từ bịa như
 * "corporateed") cần từ điển — làm ở scripts/gen-wordform.ts, không ở đây.
 */

/** Hậu tố hợp lệ khi một phương án là phương án kia + đuôi (tray → trayful, hood → hooded). */
const DUOI =
  /^(?:([b-df-hj-np-tv-z])\1?)?(s|es|ed|d|ing|ings|er|ers|or|ors|ly|ally|ness|ment|ments|ation|ations|ion|ions|ity|ities|ive|ively|able|ably|ible|ibly|al|ful|fully|less|ship|ance|ence|ancy|ency|ant|ent|ist|ists|ism|ize|izes|ized|izing|ization|ise|ised|ising|ous|ously|ary|ory|ery|ic|ical|ically|ial|ially|en|ens|ened|ening|y|ee|ees|age|ure)$/;

function tienTo(a: string, b: string): number {
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  return i;
}

/**
 * Hai chữ có cùng gốc không: chung phần đầu đủ dài, và nếu một chữ nằm trọn
 * trong đầu chữ kia thì phần dư phải là một đuôi từ (không phải chữ ghép:
 * "work" không phải dạng của "workflow", "firm" không phải của "firmament").
 */
export function cungGoc(a: string, b: string): boolean {
  const x = a.toLowerCase().trim();
  const y = b.toLowerCase().trim();
  if (!x || !y) return false;
  const m = Math.min(x.length, y.length);
  // Gốc của chữ ngắn hơn sau khi bỏ đuôi số nhiều / "e" câm: take → tak(ing), rules → rul(ing)
  const goc = (x.length <= y.length ? x : y).replace(/(?:es|s)$/, "").replace(/e$/, "");
  const can = Math.min(m < 4 ? m : Math.min(5, Math.max(4, Math.ceil(m * 0.55))), Math.max(3, goc.length));
  const chung = tienTo(x, y);
  if (chung < can) return false;
  if (chung === m && x.length !== y.length) {
    const du = (x.length > y.length ? x : y).slice(m);
    if (du.length >= 3 && !DUOI.test(du)) return false;
  }
  return true;
}

/** Lý do bộ phương án hỏng, hoặc null nếu qua được luật cứng. */
export function loiBoPhuongAn(answer: string, distractors: string[]): string | null {
  const a = answer.trim();
  if (distractors.length !== 3) return `cần 3 nhiễu, có ${distractors.length}`;
  const thay = new Set([a.toLowerCase()]);
  for (const raw of distractors) {
    const d = raw.trim();
    if (!d) return "nhiễu rỗng";
    if (thay.has(d.toLowerCase())) return `trùng "${d}"`;
    thay.add(d.toLowerCase());
    if (/['’]/.test(d)) return `dạng sở hữu "${d}"`;
    if (/\s/.test(d) && !/\s/.test(a)) return `cụm nhiều chữ "${d}"`;
    if (!/^[A-Za-z][A-Za-z -]*$/.test(d)) return `ký tự lạ "${d}"`;
    if (!cungGoc(a, d)) return `khác gốc "${d}"`;
  }
  return null;
}
