/**
 * Phân loại lỗi nghe chép từ cặp (đáp án, chữ học viên gõ ở lần thử đầu).
 * Thuần hàm — chạy ở server lúc dựng dashboard, đổi luật không cần sửa dữ liệu.
 */

export type MistakeCategoryId = "so-ngay" | "duoi" | "tu-nho" | "chinh-ta" | "nham-am" | "bo-trong";

export type MistakeCategory = {
  id: MistakeCategoryId;
  label: string;
  hint: string;
  /** Subskill gợi ý (id trong lib/subskills/registry) hoặc đường dẫn khác */
  fix: { subskill: string } | { href: string; title: string };
};

export const MISTAKE_CATEGORIES: MistakeCategory[] = [
  { id: "duoi", label: "Sót hoặc thừa đuôi -s, -ed", hint: "Nghe ra từ gốc nhưng lỡ âm cuối: plans → plan, finished → finish.", fix: { subskill: "ipa" } },
  { id: "tu-nho", label: "Từ nhỏ bị nuốt", hint: "a, the, to, of, is, 've… đọc lướt, dính vào từ bên cạnh.", fix: { subskill: "chunking-nghe" } },
  { id: "bo-trong", label: "Không bắt kịp, bỏ trống", hint: "Từ nội dung trôi qua mà chưa kịp nhận ra.", fix: { subskill: "chunking-nghe" } },
  { id: "nham-am", label: "Nghe nhầm sang từ khác", hint: "Gõ ra một từ khác hẳn — thường do nhầm âm gần giống.", fix: { subskill: "ipa" } },
  { id: "so-ngay", label: "Số, ngày, giờ", hint: "Giá tiền, ngày tháng, giờ hẹn — chỗ Part 3–4 hay hỏi.", fix: { subskill: "part3" } },
  { id: "chinh-ta", label: "Gần đúng, sai một hai chữ", hint: "Nghe gần ra nhưng lệch mặt chữ hoặc một âm: contract → contact.", fix: { href: "/flashcards", title: "Ôn từ bằng flashcard" } },
];

const FUNCTION_WORDS = new Set(
  ("a an the to of in on at for from by with about as into than that this these those it its " +
    "is are was were be been being am do does did have has had will would can could shall should may might must " +
    "and or but so if not no i you he she we they me him her us them my your his our their " +
    "there here up out off over just very").split(" "),
);

const NUMBER_WORDS = new Set(
  ("zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen " +
    "seventeen eighteen nineteen twenty thirty forty fifty sixty seventy eighty ninety hundred thousand million " +
    "first second third fourth fifth sixth seventh eighth ninth tenth twelfth twentieth thirtieth half quarter " +
    "percent dollars dollar cents o'clock noon midnight " +
    "monday tuesday wednesday thursday friday saturday sunday " +
    "january february march april may june july august september october november december").split(" "),
);

export function normWord(w: string): string {
  return w.toLowerCase().replace(/[’‘]/g, "'").replace(/^[^a-z0-9']+|[^a-z0-9']+$/g, "");
}

function isNumberish(e: string): boolean {
  if (/\d/.test(e)) return true;
  const base = e.replace(/'s$/, "");
  // "may"/"march"/"second" cũng là từ thường — chỉ tính số khi là chữ số hoặc từ chắc chắn chỉ số/ngày.
  return NUMBER_WORDS.has(base) && !["may", "march", "second", "quarter", "half"].includes(base);
}

const SUFFIXES = ["'s", "es", "s", "ed", "d"];
function differsByEnding(a: string, b: string): boolean {
  const [long, short] = a.length >= b.length ? [a, b] : [b, a];
  if (!short || long === short) return false;
  return SUFFIXES.some((suf) => long === short + suf) || (long.endsWith("ied") && short.endsWith("y") && long.slice(0, -3) === short.slice(0, -1));
}

function editDistance(a: string, b: string): number {
  const dp = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j];
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return dp[b.length];
}

export function classifyMistake(expected: string, given: string): MistakeCategoryId {
  const e = normWord(expected);
  const g = normWord(given);
  if (isNumberish(e)) return "so-ngay";
  if (!g) return FUNCTION_WORDS.has(e) || e.includes("'") ? "tu-nho" : "bo-trong";
  if (differsByEnding(e, g)) return "duoi";
  // dạng rút gọn: we've → we, it's → it
  if (e.includes("'") && e.split("'")[0] === g) return "tu-nho";
  if (FUNCTION_WORDS.has(e)) return "tu-nho";
  if (editDistance(e, g) <= (e.length >= 6 ? 2 : 1)) return "chinh-ta";
  return "nham-am";
}

export type MistakeRow = { total: number; mistakes: unknown };

export type MistakeSummary = {
  /** Số chỗ/từ đã làm ở lần thử đầu */
  total: number;
  wrong: number;
  attempts: number;
  categories: { cat: MistakeCategory; count: number; share: number; examples: { e: string; g: string }[] }[];
  words: { word: string; count: number }[];
};

/** Đủ dữ liệu để kết luận chưa — ít hơn thì dashboard chỉ báo "làm thêm vài bài". */
export const MIN_ATTEMPTS = 3;
export const MIN_TOTAL = 40;

export function summarizeMistakes(rows: MistakeRow[]): MistakeSummary {
  let total = 0;
  const pairs: { e: string; g: string }[] = [];
  for (const r of rows) {
    total += r.total;
    if (!Array.isArray(r.mistakes)) continue;
    for (const m of r.mistakes as { e?: unknown; g?: unknown }[]) {
      if (typeof m?.e === "string" && m.e.trim()) pairs.push({ e: m.e, g: typeof m.g === "string" ? m.g : "" });
    }
  }
  const byCat = new Map<MistakeCategoryId, { e: string; g: string }[]>();
  const words = new Map<string, number>();
  for (const p of pairs) {
    const id = classifyMistake(p.e, p.g);
    byCat.set(id, [...(byCat.get(id) ?? []), p]);
    const w = normWord(p.e);
    if (w && !FUNCTION_WORDS.has(w)) words.set(w, (words.get(w) ?? 0) + 1);
  }
  const wrong = pairs.length;
  const categories = MISTAKE_CATEGORIES
    .map((cat) => {
      const list = byCat.get(cat.id) ?? [];
      const seen = new Set<string>();
      const examples = list.filter((p) => {
        const k = normWord(p.e);
        if (seen.has(k)) return false;
        seen.add(k);
        return true;
      }).slice(0, 3);
      return { cat, count: list.length, share: wrong ? list.length / wrong : 0, examples };
    })
    .filter((c) => c.count > 0)
    .sort((a, b) => b.count - a.count);
  const topWords = [...words.entries()]
    .filter(([, n]) => n >= 2)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([word, count]) => ({ word, count }));
  return { total, wrong, attempts: rows.length, categories, words: topWords };
}
