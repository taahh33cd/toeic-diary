import { normalizeWord } from "./normalize.ts";

/**
 * Bảng 5 cột của Xưởng soạn bộ (/hq/vocab). Dùng chung client + server:
 * client hiện lỗi khi gõ, server kiểm lại trước khi đăng (không tin client).
 *
 * Mỗi cột là MỘT ô chữ nhiều dòng; dòng N của cả 5 ô là cùng một từ.
 */
export type SheetKey = "word" | "pos" | "ipa" | "meaning" | "example";
export type Sheet = Record<SheetKey, string>;

export const SHEET_KEYS: SheetKey[] = ["word", "pos", "ipa", "meaning", "example"];

export const SHEET_LABEL: Record<SheetKey, string> = {
  word: "Từ",
  pos: "Từ loại",
  ipa: "IPA",
  meaning: "Nghĩa tiếng Việt",
  example: "Câu ví dụ TOEIC",
};

/** Tên ngắn dùng trong câu báo lỗi ("thiếu IPA, nghĩa"). */
const SHEET_NAME: Record<SheetKey, string> = {
  word: "từ",
  pos: "từ loại",
  ipa: "IPA",
  meaning: "nghĩa",
  example: "câu ví dụ",
};

/** Giới hạn khớp cardInput ở lib/vocab/deck.ts. */
const MAX_LEN: Record<SheetKey, number> = { word: 120, pos: 60, ipa: 120, meaning: 300, example: 1000 };

export const EMPTY_SHEET: Sheet = { word: "", pos: "", ipa: "", meaning: "", example: "" };

/** Chuẩn duy nhất cho từ loại. Nhiều loại nối bằng "/", vd "n/v". */
export const POS_OK = ["n", "v", "adj", "adv", "prep", "conj", "phrase"] as const;

const POS_FIX: Record<string, string> = {
  noun: "n", "n.": "n", danh: "n", "danh từ": "n",
  verb: "v", "v.": "v", "động từ": "v",
  adjective: "adj", "adj.": "adj", a: "adj", "tính từ": "adj",
  adverb: "adv", "adv.": "adv", "trạng từ": "adv",
  preposition: "prep", "prep.": "prep", "giới từ": "prep",
  conjunction: "conj", "conj.": "conj", "liên từ": "conj",
  phr: "phrase", "phrasal verb": "phrase", "phr. v": "phrase", idiom: "phrase",
  "cụm từ": "phrase", "cụm": "phrase", collocation: "phrase",
};

export function sheetFrom(v: unknown): Sheet {
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const s = { ...EMPTY_SHEET };
  for (const k of SHEET_KEYS) if (typeof o[k] === "string") s[k] = o[k] as string;
  return s;
}

/**
 * Ảnh của từng từ, lưu cạnh bảng 5 cột (khoá theo word_key, không theo dòng:
 * sửa hay xếp lại dòng không làm lệch ảnh).
 */
export type SheetImages = Record<string, string>;

export function imagesFrom(v: unknown): SheetImages {
  const o = (v && typeof v === "object" ? (v as Record<string, unknown>).images : null) as Record<string, unknown> | null;
  const out: SheetImages = {};
  if (!o || typeof o !== "object") return out;
  for (const [k, u] of Object.entries(o)) if (typeof u === "string" && /^https:\/\//.test(u)) out[k] = u;
  return out;
}

/** Tách dòng, bỏ các dòng trống ở CUỐI (dòng trống giữa chừng vẫn giữ để đếm đúng vị trí). */
export function linesOf(t: string): string[] {
  const a = (t || "").replace(/\r/g, "").split("\n");
  while (a.length && !a[a.length - 1].trim()) a.pop();
  return a;
}

function posBad(p: string): string[] {
  return p.split("/").filter((t) => !(POS_OK as readonly string[]).includes(t));
}

/** Gợi ý sửa từ loại sai chuẩn; null nếu không đoán được. */
export function posFix(p: string): string | null {
  const parts = p.split(/\s*[\/,;&]\s*|\s+and\s+/i).map((t) => {
    const k = t.trim().toLowerCase().replace(/[()]/g, "");
    return (POS_OK as readonly string[]).includes(k) ? k : POS_FIX[k] ?? null;
  });
  return parts.every(Boolean) ? [...new Set(parts)].join("/") : null;
}

/** Gốc từ để dò trong câu ví dụ: chữ đầu, bỏ 2 ký tự đuôi nếu dài (negotiate → negotia). */
export function stemOf(w: string): string {
  const s = (w || "").trim().toLowerCase().split(/\s+/)[0] ?? "";
  return s.length > 5 ? s.slice(0, -2) : s;
}

export type RowState = "ok" | "warn" | "error";

export interface SheetRow {
  /** Số dòng hiển thị, bắt đầu từ 1 */
  line: number;
  word: string;
  pos: string;
  ipa: string;
  meaning: string;
  example: string;
  state: RowState;
  /** Nhãn ngắn cho cột Trạng thái */
  status: string;
  /** Ô nào bị đánh dấu */
  bad: Partial<Record<SheetKey, "error" | "warn">>;
}

export interface SheetReport {
  rows: SheetRow[];
  counts: Record<SheetKey, number>;
  /** Cột có số dòng khác cột Từ */
  mismatch: SheetKey[];
  errors: string[];
  warnings: string[];
  /** Số dòng có ít nhất một ô */
  wordCount: number;
  /** Dòng lỗi (1-based) để tô đỏ số dòng */
  badLines: number[];
  canPublish: boolean;
}

export function analyzeSheet(sheet: Sheet): SheetReport {
  const L = {} as Record<SheetKey, string[]>;
  const counts = {} as Record<SheetKey, number>;
  for (const k of SHEET_KEYS) {
    L[k] = linesOf(sheet[k]);
    counts[k] = L[k].length;
  }
  const n = Math.max(...SHEET_KEYS.map((k) => counts[k]));
  const mismatch = SHEET_KEYS.filter((k) => counts[k] !== counts.word);

  const errors: string[] = mismatch.map(
    (k) => `Cột ${SHEET_LABEL[k]} có ${counts[k]} dòng, cột Từ có ${counts.word} dòng`
  );
  const warnings: string[] = [];
  const rows: SheetRow[] = [];
  const seen = new Map<string, number>();

  for (let i = 0; i < n; i++) {
    const r = {} as Record<SheetKey, string>;
    for (const k of SHEET_KEYS) r[k] = (L[k][i] ?? "").trim();
    if (SHEET_KEYS.every((k) => !r[k])) continue;

    const line = i + 1;
    const ten = r.word || "chưa có từ";
    const bad: SheetRow["bad"] = {};
    const loi: string[] = [];
    let status = "";

    const miss = SHEET_KEYS.filter((k) => !r[k]);
    if (miss.length) {
      miss.forEach((k) => (bad[k] = "error"));
      loi.push(`thiếu ${miss.map((k) => SHEET_NAME[k]).join(", ")}`);
      status = `Thiếu ${miss.map((k) => SHEET_NAME[k]).join(", ")}`;
    }
    if (r.pos && posBad(r.pos).length) {
      bad.pos = "error";
      const fx = posFix(r.pos);
      loi.push(
        `từ loại “${r.pos}” sai chuẩn` +
          (fx ? `, sửa thành “${fx}”` : ", chỉ dùng n, v, adj, adv, prep, conj, phrase (nối bằng /)")
      );
      status ||= "Từ loại sai chuẩn";
    }
    const key = r.word ? normalizeWord(r.word) : "";
    if (key) {
      const truoc = seen.get(key);
      if (truoc !== undefined) {
        bad.word = "error";
        loi.push(`trùng với dòng ${truoc}`);
        status ||= `Trùng dòng ${truoc}`;
      } else seen.set(key, line);
    }
    for (const k of SHEET_KEYS) {
      if (r[k].length > MAX_LEN[k]) {
        bad[k] = "error";
        loi.push(`${SHEET_NAME[k]} dài quá ${MAX_LEN[k]} ký tự`);
        status ||= "Quá dài";
      }
    }

    let state: RowState = "ok";
    if (loi.length) {
      state = "error";
      errors.push(`Dòng ${line} (${ten}): ${loi.join("; ")}`);
    } else if (r.example.toLowerCase().indexOf(stemOf(r.word)) < 0) {
      state = "warn";
      bad.example = "warn";
      status = "Xem lại ví dụ";
      warnings.push(`Dòng ${line}: câu ví dụ không chứa “${r.word}” (chỉ cảnh báo, vẫn đăng được)`);
    } else status = "Đủ";

    rows.push({ line, ...r, state, status, bad });
  }

  return {
    rows,
    counts,
    mismatch,
    errors,
    warnings,
    wordCount: rows.length,
    badLines: rows.filter((r) => r.state === "error").map((r) => r.line),
    canPublish: errors.length === 0 && rows.length > 0,
  };
}

/**
 * Tách khối dán thành các dòng × ô. Nhận hai dạng:
 *   - Excel/Sheets: ô cách nhau bằng Tab
 *   - Kết quả AI theo prompt soạn bộ: ô cách nhau bằng "|" (cả bảng markdown)
 * Bỏ dòng ``` của khối code, dòng kẻ |---|, dấu | ở đầu/cuối dòng và dòng
 * tiêu đề "Từ…"/"Word…". Trả null nếu chỉ có một cột (để trình duyệt dán thường).
 */
export function parseGrid(text: string): string[][] | null {
  const tab = text.includes("\t");
  let lines = linesOf(text);
  if (!tab) {
    lines = lines
      .filter((l) => !/^\s*```/.test(l))
      .filter((l) => !/^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$/.test(l))
      .map((l) => l.trim().replace(/^\|/, "").replace(/\|$/, ""));
  }
  const rows = lines
    .filter((l) => l.trim() !== "" || tab)
    .map((l) => l.split(tab ? "\t" : "|").map((c) => c.trim()));
  if (!rows.some((r) => r.length > 1)) return null;
  if (rows.length && /^(từ|word)$/i.test(rows[0][0])) rows.shift();
  return rows.length ? rows : null;
}

/**
 * Dán khối nhiều cột vào bảng: cột đầu vào ô đang dán, các cột sau sang ô bên
 * phải; bắt đầu từ dòng đặt con trỏ, GHI ĐÈ dòng cũ. Trả null nếu chỉ một cột.
 */
export function pasteGrid(
  sheet: Sheet,
  text: string,
  startLine: number,
  colIndex: number
): { sheet: Sheet; rows: number; cols: number } | null {
  const grid = parseGrid(text);
  if (!grid) return null;

  const cols = {} as Record<SheetKey, string[]>;
  for (const k of SHEET_KEYS) cols[k] = sheet[k].replace(/\r/g, "").split("\n");
  let soCot = 0;
  grid.forEach((cells, i) => {
    soCot = Math.max(soCot, Math.min(cells.length, SHEET_KEYS.length - colIndex));
    cells.forEach((v, j) => {
      const k = SHEET_KEYS[colIndex + j];
      if (!k) return;
      const arr = cols[k];
      while (arr.length <= startLine + i) arr.push("");
      arr[startLine + i] = v;
    });
  });
  const out = {} as Sheet;
  for (const k of SHEET_KEYS) out[k] = linesOf(cols[k].join("\n")).join("\n");
  return { sheet: out, rows: grid.length, cols: soCot };
}

/** Prompt cho admin dán vào ChatGPT/Claude/Gemini cùng list từ; kết quả dán thẳng vào ô Từ. */
export function buildAiPrompt(part: number | null): string {
  return [
    'Bạn là giáo viên TOEIC. Với MỖI từ trong danh sách cuối prompt, viết đúng 1 dòng, 5 cột ngăn cách bằng " | ":',
    "Từ | Từ loại | IPA | Nghĩa tiếng Việt | Câu ví dụ TOEIC",
    "",
    "Quy tắc:",
    "1. Từ: chép y nguyên như trong danh sách (không sửa chính tả, không đổi dạng), giữ đúng thứ tự, không thêm hay bớt từ nào.",
    '2. Từ loại: chỉ dùng n, v, adj, adv, prep, conj, phrase. Nhiều loại thì nối bằng "/" không có dấu cách (vd. n/v). Cụm từ, phrasal verb, thành ngữ ghi là phrase.',
    "3. IPA: giọng Mỹ, đặt trong / /.",
    "4. Nghĩa: tiếng Việt ngắn gọn, chọn nghĩa hay gặp trong TOEIC. Từ có nhiều loại thì ghi: lịch trình (n); lên lịch (v).",
    "5. Câu ví dụ: một câu tiếng Anh hoàn chỉnh, 10–20 từ, bối cảnh công sở hoặc kinh doanh như đề TOEIC (email, thông báo, cuộc họp, đơn hàng, công tác…). Câu phải chứa đúng từ ở cột 1. Không dịch câu.",
    "6. Không dùng ký tự | trong nội dung.",
    ...(part ? [`7. Ưu tiên ngữ cảnh hay gặp ở TOEIC Part ${part}.`] : []),
    "",
    "Chỉ trả về 1 khối code duy nhất: không tiêu đề, không đánh số, không giải thích.",
    "",
    "Danh sách từ:",
    "[dán list từ vựng vào đây]",
  ].join("\n");
}

/** Dòng hợp lệ → dữ liệu thẻ, giữ đúng thứ tự admin nhập. Gọi sau khi canPublish. */
export function sheetToCards(report: SheetReport, images: SheetImages = {}) {
  return report.rows.map((r, i) => ({
    word: r.word,
    wordKey: normalizeWord(r.word),
    imageUrl: images[normalizeWord(r.word)] ?? null,
    pos: r.pos,
    ipa: r.ipa,
    meaningVi: r.meaning,
    example: r.example,
    order: i,
  }));
}
