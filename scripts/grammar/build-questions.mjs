// Gộp data Part 5 từ Google Docs vào bank /grammar, chấm độ khó từng câu rồi
// sắp lại thứ tự TRONG từng test (dễ -> khó).
//
// Luôn dựng lại từ hai nguồn gốc nên chạy bao nhiêu lần cũng ra cùng kết quả:
//   scripts/data/grammar-docs/base-questions.json  (3.025 câu có sẵn trước khi import)
//   scripts/data/grammar-docs/parsed.json          (966 câu parse từ Docs)
//
//   node scripts/grammar/build-questions.mjs           # chỉ xuất báo cáo, không ghi
//   node scripts/grammar/build-questions.mjs --write   # ghi lib/grammar/questions.ts
//
// Thứ tự mảng xuất ra chính là thứ tự test: lib/grammar/topics.ts cắt test bằng
// getTestSlice theo testSizes, nên topic nào cũng phải xếp đủ test 1, test 2, …

import fs from "node:fs";
import path from "node:path";

const DATA = path.join(process.cwd(), "scripts/data/grammar-docs");
const QUESTIONS_TS = path.join(process.cwd(), "lib/grammar/questions.ts");
const QUESTION_INDEX_TS = path.join(process.cwd(), "lib/grammar/question-index.generated.ts");
const TOPICS_TS = path.join(process.cwd(), "lib/grammar/topics.ts");
const WRITE = process.argv.includes("--write");

/* ------------------------------------------------------------------ rubric */

/**
 * Dạng ngữ pháp con, dò theo từ khoá trong phần giải thích. Lấy mốc CAO NHẤT
 * khớp được: một câu nhắc cả "quá khứ đơn" và "đảo ngữ" thì tính theo đảo ngữ.
 */
const GRAMMAR_TIERS = [
  [2, ["hiện tại đơn", "quá khứ đơn", "số ít", "số nhiều", "danh từ số", "tính từ bổ nghĩa", "trạng từ chỉ"]],
  [4, ["tương lai đơn", "hiện tại tiếp diễn", "quá khứ tiếp diễn", "giới từ", "liên từ", "đại từ", "so sánh hơn", "hậu tố", "từ loại"]],
  [6, ["hiện tại hoàn thành", "bị động", "v-ing", "to v", "nguyên mẫu", "nguyên thể", "mệnh đề quan hệ", "danh động từ", "khuyết thiếu", "so sánh nhất", "liên từ phụ thuộc"]],
  [8, ["quá khứ hoàn thành", "hoàn thành tiếp diễn", "điều kiện", "mệnh đề danh ngữ", "phân từ", "rút gọn", "sai khiến", "giả định", "hoà hợp", "hòa hợp", "tương lai hoàn thành"]],
  [10, ["đảo ngữ", "giả định cách", "so sánh kép", "loại 3", "loại hỗn hợp", "câu chẻ", "cấu trúc đặc biệt"]],
];

/** Từ hay gặp — dùng để đo "từ lạ", không phải từ điển. */
const COMMON = new Set(
  `a about above after again against all almost already also although always am an and another any are around as at
  back be because been before being below best better between both business but by
  call called can cannot come company could customer
  day department did do does doing done down during
  each early employee end enough even ever every except
  far few first for from further
  get give given go going good got great group
  had has have having he her here hers herself him himself his how however
  i if in including information into is it its itself
  just
  keep know known
  last late later least less let like little long look
  made make manager many may me meeting might more most much must my
  near need never new next no none nor not now number
  of off office often on once one only or order other others our out over own
  part people per place please policy position possible price product program project provide
  rather really receive recent report required right
  said same say see service several she should since so some staff still such sure
  take team than that the their them themselves then there these they this those though through time to today together too
  under until up upon us use used
  very
  want was way we week well were what when where whether which while who whom whose why will with within without work would
  year yes yet you your yours`
    .split(/\s+/)
    .filter(Boolean)
);

const CLAUSE_MARKERS = /\b(that|which|who|whom|whose|because|although|though|if|unless|when|while|after|before|since|until|whereas|so that|in order that|as soon as|even though|now that)\b/gi;

function scoreGrammar(q) {
  const hay = `${q.explanation_grammar} ${q.docs_category ?? ""} ${q.explanation_reason}`.toLowerCase();
  let best = 0;
  for (const [tier, keys] of GRAMMAR_TIERS) {
    if (keys.some((k) => hay.includes(k))) best = tier;
  }
  return best || 5;
}

function rawSentence(q) {
  const text = q.question.replace(/_{2,}/g, " ");
  const words = text.split(/\s+/).filter((w) => /[a-zA-Z]/.test(w)).length;
  const clauses = (text.match(CLAUSE_MARKERS) || []).length;
  const commas = (text.match(/,/g) || []).length;
  return words + clauses * 3 + commas;
}

function rawVocab(q) {
  const tokens = q.question
    .toLowerCase()
    .replace(/_{2,}/g, " ")
    .replace(/[^a-z\s'-]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
  if (!tokens.length) return 0;
  const rare = tokens.filter((t) => t.length >= 6 && !COMMON.has(t));
  const extra = rare.reduce((a, w) => a + Math.max(0, w.length - 7), 0) / tokens.length;
  return rare.length / tokens.length + extra * 0.5;
}

/** Tỉ lệ tiền tố chung — 4 đáp án cùng gốc từ (settle/settling/settled) thì cao. */
function prefixRatio(a, b) {
  let i = 0;
  while (i < a.length && i < b.length && a[i] === b[i]) i++;
  return i / Math.max(a.length, b.length, 1);
}

function rawDistractor(q) {
  const opts = Object.values(q.options).map((o) => String(o).toLowerCase().trim());
  if (opts.length < 2) return 0.5;
  let sum = 0;
  let pairs = 0;
  for (let i = 0; i < opts.length; i++) {
    for (let j = i + 1; j < opts.length; j++) {
      sum += prefixRatio(opts[i], opts[j]);
      pairs++;
    }
  }
  const sim = pairs ? sum / pairs : 0;
  // Ít giống nhau = 4 từ vựng khác hẳn nhau = phải hiểu nghĩa, khó hơn đoán hậu tố.
  return 1 - sim + (opts.some((o) => o.includes(" ")) ? 0.15 : 0);
}

const WEIGHTS = { grammar: 0.35, distractor: 0.25, sentence: 0.2, vocab: 0.2 };

const RAW = {
  grammar: scoreGrammar,
  sentence: rawSentence,
  vocab: rawVocab,
  distractor: rawDistractor,
};

/**
 * Bốn tiêu chí có đơn vị khác nhau (bậc 2-10, số từ, tỉ lệ, độ giống) nên
 * không cộng thẳng được. Quy mỗi tiêu chí về phân vị 0-10 TRÊN TOÀN BANK rồi
 * mới cộng theo trọng số — như vậy tiêu chí nào cũng phân biệt được như nhau,
 * không có cái bị đụng trần.
 */
function buildScorer(questions) {
  const tables = {};
  for (const key of Object.keys(RAW)) {
    const values = questions.map(RAW[key]).sort((a, b) => a - b);
    tables[key] = values;
  }
  const pct = (key, v) => {
    const arr = tables[key];
    let lo = 0;
    let hi = arr.length;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (arr[mid] < v) lo = mid + 1;
      else hi = mid;
    }
    let hiEnd = lo;
    while (hiEnd < arr.length && arr[hiEnd] === v) hiEnd++;
    const rank = (lo + hiEnd - 1) / 2;
    return arr.length > 1 ? (10 * rank) / (arr.length - 1) : 5;
  };
  return (q) => {
    const parts = {};
    let total = 0;
    for (const key of Object.keys(RAW)) {
      const v = pct(key, RAW[key](q));
      parts[key] = Math.round(v * 10) / 10;
      total += v * WEIGHTS[key];
    }
    return { parts, total: Math.round(total * 100) / 100 };
  };
}

/* ------------------------------------------------- bậc ngữ pháp để rải đề */

/**
 * Thẻ nào xếp lại thứ tự đề cho độ khó tăng dần từ test 1 -> test cuối thì bật
 * `ramped: true` trong lib/grammar/topics.ts — khai ở đó chứ không khai ở đây,
 * vì web cũng cần biết (nhãn Dễ/TB/Khó của đề lấy theo vị trí, xem
 * lib/grammar/test-difficulty.ts), hai chỗ khai hai nơi là sớm muộn lệch nhau.
 *
 * Mặc định thứ tự đề = thứ tự nguồn (bank cũ rồi từng thẻ Docs), nên thẻ không
 * bật cờ vẫn giữ nguyên đề như cũ. Bật cờ cho thẻ mới thì phải viết bậc ngữ
 * pháp cho thẻ đó: bậc của "12 thì" dưới đây không dùng lại được cho so sánh
 * hay giới từ.
 */

/**
 * Bậc dạng thì, 1 (dễ) -> 5 (khó), dò theo DẠNG CỦA ĐÁP ÁN ĐÚNG chứ không theo
 * từ khoá tiếng Việt trong lời giải: lời giải viết tự do ("Bị động", "Thể bị
 * động của động từ khuyết thiếu", "Hiện tại tiếp diễn bị động") nên dò chữ thì
 * 10 câu rơi ra ngoài, còn dạng đáp án thì phủ đủ 310/310 câu.
 *
 *   1  thì đơn thuần: hiện tại / quá khứ / tương lai đơn
 *   2  tiếp diễn, hiện tại hoàn thành, khuyết thiếu
 *   3  quá khứ / tương lai hoàn thành, hoàn thành tiếp diễn
 *   4  thì + bị động
 *   5  thì + điều kiện loại 2/3, đảo ngữ, giả định cách
 *
 * Mỗi luật là [bậc, tên dạng, regex trên đáp án, regex trên lời giải]. Luật có
 * cả hai regex thì phải khớp cả hai. Xét từ trên xuống, khớp cái đầu tiên.
 *
 * Trợ động từ hay nằm sẵn trong câu nên đáp án nhiều khi chỉ còn mảnh
 * ("be obtained", "being cleaned") — phải nhận cả mảnh, và `not` chen giữa
 * ("will not be prepared") cũng vẫn là bị động.
 */
const TENSE_FORMS = [
  [5, "điều kiện loại 2/3/hỗn hợp", null, /loại 2|loại 3|loại hỗn hợp|ước ở hiện tại/i],
  [5, "đảo ngữ / giả định", null, /đảo ngữ|giả định|subjunctive/i],
  [5, "would have + V3", /^would\s+have\s+/i, null],

  // `been/be + V-ing` là tiếp diễn CHỦ ĐỘNG (have been studying), `been/be + V3`
  // mới là bị động (has been translated). Phải loại -ing ở đây, không thì luật
  // bị động chặn trước luật hoàn thành tiếp diễn bên dưới và 27 câu chủ động bị
  // gắn nhãn bị động.
  [4, "bị động (mảnh been V3)", /^been\s+(?!\w+ing)\w+/i, null],
  [4, "bị động (mảnh being V3)", /^being\s+\w+/i, null],
  [4, "bị động (mảnh be V3)", /^be\s+(?!\w+ing)\w+/i, null],
  [4, "bị động hoàn thành", /^(?:will\s+)?(?:have|has|had)\s+(?:not\s+)?been\s+(?!\w+ing)\w+/i, null],
  [4, "bị động tiếp diễn", /^(?:is|are|am|was|were)\s+being\s+\w+/i, null],
  [4, "bị động tương lai", /^will\s+(?:not\s+)?be\s+(?!\w+ing)\w+/i, null],
  [4, "bị động khuyết thiếu", /^(?:can|could|should|must|may|might)\s+(?:not\s+)?be\s+(?!\w+ing)\w+/i, null],
  [4, "bị động đơn", /^(?:is|are|am|was|were)\s+(?:not\s+)?[a-z]+(?:ed|en|n|t|d)$/i, null],

  [3, "tương lai hoàn thành tiếp diễn", /^will\s+have\s+been\s+\w+ing$/i, null],
  [3, "hiện tại hoàn thành tiếp diễn", /^(?:have|has)\s+been\s+\w+ing$/i, null],
  [3, "quá khứ hoàn thành tiếp diễn", /^had\s+been\s+\w+ing$/i, null],
  [3, "tiếp diễn (mảnh been V-ing)", /^been\s+\w+ing$/i, null],
  [3, "tương lai hoàn thành", /^will\s+have\s+\w+/i, null],
  [3, "quá khứ hoàn thành", /^had\s+\w+/i, null],

  [2, "hiện tại hoàn thành", /^(?:have|has)\s+\w+/i, null],
  [2, "tương lai tiếp diễn", /^will\s+be\s+\w+ing$/i, null],
  [2, "tiếp diễn", /^(?:is|are|am|was|were)\s+\w+ing$/i, null],

  [1, "tương lai đơn", /^(?:will|shall)\s+\w+$/i, null],
  [1, "be (là/thì)", /^(?:is|are|am|was|were)$/i, null],
];

/** `{ tier, form }` của một câu. Không có luật nào khớp -> ném, đừng gán bừa bậc 1. */
function tenseTier(q) {
  const ans = String(q.options?.[q.correct_answer] ?? "").trim();
  const hay = `${q.explanation_grammar ?? ""} ${q.explanation_reason ?? ""}`;

  for (const [tier, form, reAns, reHay] of TENSE_FORMS) {
    if (reAns && reHay) {
      if (reAns.test(ans) && reHay.test(hay)) return { tier, form };
      continue;
    }
    if (reAns && reAns.test(ans)) return { tier, form };
    if (!reAns && reHay && reHay.test(hay)) return { tier, form };
  }

  // Đáp án một từ: V / V-s / V-ed / V-ing / to V.
  //
  // Nhưng be đứng sẵn ngay trước ô trống ("are being ______", "should be
  // ______") thì ô trống chính là V3 của câu bị động, dù đáp án chỉ một từ —
  // học viên vẫn phải nhận ra khung bị động, nên không được tính là thì đơn.
  // Đáp án -ing thì khung đó là tiếp diễn chủ động, để rơi xuống luật V-ing.
  if (/^[\w'-]+$/.test(ans) && !/ing$/i.test(ans) && /\b(?:is|are|am|was|were|be|been|being)\s+(?:not\s+)?_{2,}/i.test(q.question))
    return { tier: 4, form: "bị động (ô trống là V3)" };

  if (/^to\s+\w+$/i.test(ans)) return { tier: 1, form: "nguyên thể (to V)" };
  if (/^\w+ing$/i.test(ans)) return { tier: 2, form: "V-ing" };
  if (/^(?:can|could|should|must|may|might|would)\s+/i.test(ans)) return { tier: 2, form: "khuyết thiếu" };
  if (/^[\w'-]+$/.test(ans)) {
    if (/quá khứ đơn/i.test(hay)) return { tier: 1, form: "quá khứ đơn" };
    if (/hiện tại đơn/i.test(hay)) return { tier: 1, form: "hiện tại đơn" };
    return { tier: 1, form: "thì đơn (V/V-s/V-ed)" };
  }
  throw new Error(`Không phân được bậc thì cho ${q.id}: đáp án ${JSON.stringify(ans)}`);
}

/**
 * Rải lại các test của một thẻ cho độ khó tăng dần từ test 1 đến test cuối,
 * giữ nguyên số câu mỗi test.
 *
 * Xếp cứng theo điểm rồi cắt khúc thì được đường tăng sạch nhưng test 1 thành
 * 20 câu cùng một dạng (toàn quá khứ đơn), nên ở đây mỗi lần lấy câu được phép
 * nhìn trước LOOKAHEAD câu để chọn dạng thì chưa xuất hiện trong test đó. Ô cửa
 * nhìn trước hẹp dần khi test gần đủ câu, nên không câu nào xê dịch quá
 * LOOKAHEAD bậc so với chỗ của nó trong thứ tự cứng — tâm độ khó vẫn tăng đều,
 * chỉ là mỗi test có vài dạng thì khác nhau thay vì một dạng lặp lại.
 *
 * 14 là con số đo được, không phải đoán: 8 thì test 8 có 18/25 câu cùng dạng
 * "hiện tại hoàn thành"; 20-30 thì biến thiên không khá hơn nữa mà bắt đầu để
 * câu thì đơn (bậc 1) lọt xuống test 9-10, học tới đề 10 còn gặp hiện tại đơn.
 */
const LOOKAHEAD = 14;

function redistributeTests(tests, keyOf, formOf) {
  const pool = tests.flatMap((t) => t.questions);
  const remaining = pool
    .map((q, i) => ({ q, i }))
    .sort((a, b) => keyOf(a.q) - keyOf(b.q) || a.i - b.i)
    .map((x) => x.q);

  for (const test of tests) {
    const size = test.questions.length;
    const picked = [];
    const used = new Map();

    for (let n = 0; n < size; n++) {
      const windowEnd = Math.min(remaining.length, size - n + LOOKAHEAD);
      let bestIdx = 0;
      let bestUsed = Infinity;
      for (let i = 0; i < windowEnd; i++) {
        const u = used.get(formOf(remaining[i])) ?? 0;
        if (u < bestUsed) {
          bestUsed = u;
          bestIdx = i;
          if (u === 0) break; // dạng chưa dùng, và là câu dễ nhất trong số đó
        }
      }
      const [q] = remaining.splice(bestIdx, 1);
      picked.push(q);
      used.set(formOf(q), (used.get(formOf(q)) ?? 0) + 1);
    }
    test.questions = picked;
  }
}

/* -------------------------------------------------------------- nạp dữ liệu */

const base = JSON.parse(fs.readFileSync(path.join(DATA, "base-questions.json"), "utf8"));
const docs = JSON.parse(fs.readFileSync(path.join(DATA, "parsed.json"), "utf8"));

/* --------------------------------------------- chuẩn hoá & điền loại từ */

/**
 * Loại từ trong bank được người soạn ghi 45 kiểu khác nhau — `n.` lẫn `n`,
 * `phr.` lẫn `phrase`, `n/v` lẫn `n./v.` lẫn `v./n.` — nên glossary chỗ hiện
 * "Settle (v.)" chỗ hiện "Receipt (n)".
 *
 * Bảng ghi thẳng từng giá trị chứ không tách bằng regex: chỉ có bấy nhiêu giá
 * trị, ghi tay thì soát được, còn regex tách "phrase" ra thành "phr" + "ase".
 * Thứ tự hai loại từ trong ô ghép (`v./n.` vs `n./v.`) giữ nguyên như người
 * soạn viết, vì nó cho biết nghĩa nào mới là nghĩa dùng trong câu.
 */
const TYPE_CANON = {
  "n.": "n.", n: "n.",
  "v.": "v.", v: "v.",
  "adj.": "adj.", adj: "adj.",
  "adv.": "adv.", adv: "adv.",
  "prep.": "prep.", prep: "prep.",
  "conj.": "conj.",
  "pron.": "pron.",
  "det.": "det.",
  "phr.": "phr.", phrase: "phr.",
  "n.phr.": "n. phr.",
  "v.phr.": "v. phr.",
  "adj.phr.": "adj. phr.",
  "adv.phr.": "adv. phr.",
  "phr. v.": "phr. v.",
  "v.pp": "v. pp.",
  "v.ing": "v-ing.", "v-ing.": "v-ing.",
  "adj.sup": "adj. sup.",
  "v./n.": "v./n.", "v/n.": "v./n.",
  "n./v.": "n./v.", "n/v": "n./v.", "n/v.": "n./v.",
  "adj./n.": "adj./n.", "adj/n.": "adj./n.", "adj/n": "adj./n.",
  "n./adj.": "n./adj.", "n/adj": "n./adj.", "n/adj.": "n./adj.",
  "adv./adj.": "adv./adj.", "adv/adj": "adv./adj.", "adv/adj.": "adv./adj.",
  "adj./adv.": "adj./adv.", "adj/adv": "adj./adv.",
  "adv./n.": "adv./n.",
  "adj./v.": "adj./v.", "adj/v": "adj./v.",
  "prep/conj.": "prep./conj.",
  "v.pp/adj.": "v. pp./adj.",
  "adj./v.pp": "adj./v. pp.",
};

const unknownTypes = new Map();
let typesRewritten = 0;
for (const q of [...base, ...docs])
  for (const v of q.core_vocabulary ?? []) {
    const raw = (v.type ?? "").trim();
    if (!raw) continue;
    const canon = TYPE_CANON[raw] ?? TYPE_CANON[raw.toLowerCase()];
    if (!canon) {
      unknownTypes.set(raw, (unknownTypes.get(raw) ?? 0) + 1);
      continue;
    }
    if (canon !== v.type) typesRewritten++;
    v.type = canon;
  }
if (unknownTypes.size) {
  // Thà dừng còn hơn ship một kiểu viết mới lẫn vào glossary.
  console.error("Loại từ chưa có trong TYPE_CANON, bổ sung rồi chạy lại:");
  for (const [t, n] of unknownTypes) console.error(`  ${n} lần: ${JSON.stringify(t)}`);
  process.exit(1);
}

/* ------------------------------------------------- điền loại từ còn thiếu */

/**
 * Phần SUBMARINE 2026 và 4 thẻ chủ điểm trong Docs ghi từ vựng không kèm loại từ
 * ("Organizer: người tổ chức"), nên màn glossary của những đề đó thiếu (n.)/(v.)
 * so với đề cũ. Điền lại theo thứ tự tin cậy giảm dần, chỗ nào không chắc thì để
 * trống hơn là gán bừa — nhãn sai còn hại hơn không có nhãn.
 */
const WORD_TYPE = (() => {
  const norm = (w) => w.toLowerCase().trim().replace(/[.,;:]+$/, "");

  // Từ điển dựng từ chính data này: mọi mục đã có sẵn loại từ do người soạn ghi.
  const lex = new Map();
  for (const q of [...base, ...docs])
    for (const v of q.core_vocabulary ?? []) {
      if (!v.type) continue;
      const k = norm(v.word);
      if (!k) continue;
      if (!lex.has(k)) lex.set(k, new Map());
      const m = lex.get(k);
      m.set(v.type, (m.get(v.type) || 0) + 1);
    }

  // Từ vừa là danh từ vừa là động từ (record, delay, increase) thì bỏ qua, trừ
  // khi một loại áp đảo hẳn.
  const pick = (m) => {
    const total = [...m.values()].reduce((a, b) => a + b, 0);
    const [top, n] = [...m.entries()].sort((a, b) => b[1] - a[1])[0];
    return n / total >= 0.8 ? top : "";
  };

  const ADV_BLOCK = new Set(
    "apply reply supply multiply comply imply rely assembly family only early likely friendly costly monthly weekly daily yearly timely orderly lovely ugly silly fly ally rally bully july italy anomaly jolly".split(" ")
  );
  const ADJ_BLOCK = new Set("enable disable table cable vegetable syllable".split(" "));
  // Chỉ giữ hậu tố gần như không có ngoại lệ. Đã bỏ -ist (assist/exist), -ure
  // (sure/measure), -age (manage/damage), -ive (drive/initiative), -ic
  // (traffic/music), -ance/-ence (advance/commence) vì lẫn cả động từ lẫn danh từ.
  const SUFFIX = [
    [/(tion|sion|ment|ness|ity|ship|hood|ism)$/, "n."],
    [/(ize|ise|ify)$/, "v."],
    [/(able|ible|ous|ful|less)$/, "adj."],
  ];

  return (word) => {
    const k = norm(word);
    if (!k) return "";
    const m = lex.get(k);
    if (m) {
      const p = pick(m);
      if (p) return p;
    }
    if (k.includes(" ")) return "phr.";
    if (k.includes("-")) return ""; // members-only, do-it-yourself — đoán sai nhiều
    if (k.length >= 5 && /ly$/.test(k) && !ADV_BLOCK.has(k)) return "adv.";
    if (k.length >= 6 && !ADJ_BLOCK.has(k)) for (const [re, t] of SUFFIX) if (re.test(k)) return t;
    return "";
  };
})();

const wordTypeStats = { missing: 0, filled: 0 };
for (const q of [...base, ...docs])
  for (const v of q.core_vocabulary ?? []) {
    if (v.type) continue;
    wordTypeStats.missing++;
    const t = WORD_TYPE(v.word);
    if (t) {
      v.type = t;
      wordTypeStats.filled++;
    }
  }

/** Câu thiếu A/B/C/D hoặc đáp án không nằm trong A-D thì không đưa lên web. */
const dropped = [];
const usableDocs = docs.filter((q) => {
  const ok = Object.keys(q.options).length === 4 && q.correct_answer && q.options[q.correct_answer];
  if (!ok) dropped.push(q);
  return ok;
});

/** testSizes hiện tại trong topics.ts — nguồn duy nhất quyết định biên test. */
function readTopics() {
  const src = fs.readFileSync(TOPICS_TS, "utf8");
  const block = src
    .slice(src.indexOf("export const TOPICS"), src.indexOf("export function getTopicBySlug"))
    // Bỏ comment để regex dưới đây không bị chặn giữa name: và testSizes:.
    .replace(/^\s*\/\/.*$/gm, "");
  const out = [];
  const re =
    /id:\s*"([^"]+)",\s*slug:\s*"([^"]+)",\s*name:\s*"([^"]+)",\s*(ramped:\s*true,\s*)?testSizes:\s*\[([^\]]*)\]/g;
  let m;
  while ((m = re.exec(block))) {
    out.push({
      id: m[1],
      slug: m[2],
      name: m[3],
      ramped: Boolean(m[4]),
      testSizes: m[5]
        .split(",")
        .map((s) => Number(s.trim()))
        .filter((n) => Number.isFinite(n) && n > 0),
    });
  }

  // `ramped` đặt sai chỗ (sau testSizes, sau emoji…) thì regex trên không thấy
  // và thẻ đó âm thầm không được rải lại. Đếm đối chiếu để dừng ngay thay vì
  // xuất ra một file questions.ts sai thứ tự mà không ai biết.
  const declared = (block.match(/ramped:\s*true/g) ?? []).length;
  const parsed = out.filter((t) => t.ramped).length;
  if (declared !== parsed) {
    console.error(
      `topics.ts có ${declared} thẻ ghi "ramped: true" nhưng đọc được ${parsed}.` +
        ` Phải đặt "ramped: true" ngay TRƯỚC testSizes của thẻ đó.`
    );
    process.exit(1);
  }
  return out;
}

const topics = readTopics();

/** Nhóm câu Docs theo (topic, test) đúng thứ tự xuất hiện. */
const docTests = new Map(); // topic -> [{ label, questions }]
for (const q of usableDocs) {
  if (!docTests.has(q.grammar_type)) docTests.set(q.grammar_type, []);
  const list = docTests.get(q.grammar_type);
  let slot = list[list.length - 1];
  if (!slot || slot.label !== q.source) {
    slot = { label: q.source, questions: [] };
    list.push(slot);
  }
  slot.questions.push(q);
}

/* -------------------------------------------------------- dựng test từng topic */

/** [{ topicId, topicName, testNumber, label, questions }] theo thứ tự xuất file. */
const allTests = [];
const unknownTopics = [];

for (const topic of topics) {
  const existing = base.filter((q) => q.grammar_type === topic.id);
  let cursor = 0;
  let testNumber = 0;

  // Test cũ: cắt theo testSizes như getTestSlice đang làm.
  for (const size of topic.testSizes) {
    const slice = existing.slice(cursor, cursor + size);
    if (!slice.length) break;
    cursor += size;
    testNumber++;
    allTests.push({ topicId: topic.id, topicName: topic.name, testNumber, label: `(bank cũ) Test ${testNumber}`, questions: slice });
  }
  if (cursor < existing.length) {
    const rest = existing.slice(cursor);
    testNumber++;
    allTests.push({ topicId: topic.id, topicName: topic.name, testNumber, label: `(bank cũ) dư ${rest.length} câu`, questions: rest });
  }

  // Test mới từ Docs nối vào sau.
  for (const slot of docTests.get(topic.id) ?? []) {
    testNumber++;
    allTests.push({ topicId: topic.id, topicName: topic.name, testNumber, label: slot.label, questions: slot.questions });
  }
  docTests.delete(topic.id);
}

// Topic trong Docs mà topics.ts chưa khai báo -> in snippet để dán vào topics.ts.
for (const [topicId, slots] of docTests) {
  unknownTopics.push({ topicId, sizes: slots.map((s) => s.questions.length) });
  let testNumber = 0;
  for (const slot of slots) {
    testNumber++;
    allTests.push({ topicId, topicName: topicId, testNumber, label: slot.label, questions: slot.questions });
  }
}

/* ------------------------------------------- chấm điểm, sắp xếp, gán nhãn */

const everyQuestion = allTests.flatMap((t) => t.questions);
const difficultyOf = buildScorer(everyQuestion);
const scored = [];
for (const test of allTests) {
  for (const q of test.questions) scored.push({ q, ...difficultyOf(q) });
}

// Ngưỡng Dễ/TB/Khó lấy theo phân vị TOÀN bank, không theo từng test: để nhãn
// "Khó" ở test nào cũng có nghĩa như nhau.
const sortedTotals = scored.map((s) => s.total).sort((a, b) => a - b);
const p = (f) => sortedTotals[Math.floor(f * (sortedTotals.length - 1))];
const T_EASY = p(1 / 3);
const T_HARD = p(2 / 3);
const bandOf = (total) => (total <= T_EASY ? "easy" : total <= T_HARD ? "medium" : "hard");

const scoreById = new Map(scored.map((s) => [s.q, s]));

/* ------------------------------------ rải lại test cho thẻ bật `ramped` */

/**
 * Khoá xếp hạng: bậc ngữ pháp đứng trước, điểm 4 tiêu chí chỉ phân thứ tự TRONG
 * cùng một bậc. Điểm chạy 0-10 nên nhân bậc với 100 là bậc không bao giờ bị
 * điểm lấn: một câu bị động (bậc 4) có câu ngắn, đáp án dễ loại vẫn không rơi
 * xuống trước câu hiện tại đơn (bậc 1) nào.
 */
const tierById = new Map();
const tenseKey = (q) => {
  const t = tierById.get(q);
  return t.tier * 100 + (scoreById.get(q)?.total ?? 0);
};

/**
 * Nhãn Dễ/TB/Khó của TỪNG CÂU trong thẻ `ramped`, xếp hạng theo đúng khoá đã
 * dùng để rải rồi chia ba phần đều trong nội bộ thẻ.
 *
 * Không dùng nhãn phân vị toàn bank cho thẻ này được: nó đo độ dài câu và từ
 * vựng lạ nhiều hơn đo dạng ngữ pháp, nên badge của câu cãi nhau với badge của
 * đề — đề 13 "Khó" mà câu "are currently being ______" lại hiện "Trung bình".
 *
 * Cũng không map thẳng bậc -> nhãn (bậc 1 = Dễ, 2-3 = TB, 4-5 = Khó) được: bậc
 * 1 có tới 146/310 câu nên đề 6 "Trung bình" sẽ có cả 25 câu hiện "Dễ" — vẫn
 * cãi nhau, chỉ đổi chỗ. Xếp hạng rồi chia ba thì badge câu và thứ tự đề không
 * thể mâu thuẫn, vì cả hai cùng đọc một thứ tự.
 */
const rampBandById = new Map();

const reordered = [];
for (const topic of topics) {
  if (!topic.ramped) continue;
  const tests = allTests.filter((t) => t.topicId === topic.id);
  if (!tests.length) continue;
  for (const t of tests) for (const q of t.questions) tierById.set(q, tenseTier(q));
  const before = tests.map((t) => t.questions.map((q) => q.id));
  redistributeTests(tests, tenseKey, (q) => tierById.get(q).form);

  const ranked = tests.flatMap((t) => t.questions).sort((a, b) => tenseKey(a) - tenseKey(b));
  ranked.forEach((q, i) => {
    const f = i / ranked.length;
    rampBandById.set(q, f < 1 / 3 ? "easy" : f < 2 / 3 ? "medium" : "hard");
  });

  reordered.push({ topic, tests, before });
}

const csv = ["topic,test,thu_tu_cu,thu_tu_moi,id,diem,bac,bac_thi,dang_thi,ngu_phap,cau,tu_vung,gay_nhieu,cau_hoi"];
const output = [];

for (const test of allTests) {
  const withOrder = test.questions.map((q, i) => ({ q, oldIdx: i + 1, ...scoreById.get(q) }));
  // Thẻ được rải lại thì trong test cũng sắp theo bậc trước rồi mới tới điểm,
  // nếu không một câu bị động điểm thấp lại nằm trước câu thì đơn điểm cao.
  const ordered = tierById.has(test.questions[0])
    ? [...withOrder].sort((a, b) => tenseKey(a.q) - tenseKey(b.q) || a.oldIdx - b.oldIdx)
    : [...withOrder].sort((a, b) => a.total - b.total || a.oldIdx - b.oldIdx);

  ordered.forEach((item, i) => {
    const band = rampBandById.get(item.q) ?? bandOf(item.total);
    // Chỉ `difficulty` đi lên web. Điểm chi tiết và nhãn gốc từ Docs nằm ở
    // difficulty-report.csv và parsed.json, không nhồi vào bundle.
    const out = { ...item.q, difficulty: band };
    delete out.source;
    delete out.docs_category;
    delete out.options_from_override;
    delete out._group;
    delete out._lesson;
    delete out._test;
    output.push(out);

    csv.push(
      [
        test.topicName,
        `Test ${test.testNumber} ${test.label}`,
        item.oldIdx,
        i + 1,
        item.q.id,
        item.total,
        band,
        tierById.get(item.q)?.tier ?? "",
        tierById.get(item.q)?.form ?? "",
        item.parts.grammar,
        item.parts.sentence,
        Math.round(item.parts.vocab * 10) / 10,
        Math.round(item.parts.distractor * 10) / 10,
        item.q.question.replace(/\s+/g, " "),
      ]
        .map((v) => `"${String(v).replace(/"/g, '""')}"`)
        .join(",")
    );
  });
}

/* ------------------------------------------------------------------ báo cáo */

const lines = [];
lines.push(`Bank cũ: ${base.length} câu · Docs dùng được: ${usableDocs.length} câu · bỏ: ${dropped.length} câu`);
lines.push(`Tổng sau khi gộp: ${output.length} câu / ${allTests.length} test`);
lines.push(
  `Loại từ: ${wordTypeStats.missing} mục thiếu -> điền ${wordTypeStats.filled}, còn trống ${wordTypeStats.missing - wordTypeStats.filled}` +
    ` · chuẩn hoá lại cách viết ${typesRewritten} mục`
);
lines.push(`Ngưỡng nhãn (phân vị toàn bank): Dễ <= ${T_EASY} < TB <= ${T_HARD} < Khó`);
const bands = { easy: 0, medium: 0, hard: 0 };
for (const q of output) bands[q.difficulty]++;
lines.push(`  Dễ ${bands.easy} · TB ${bands.medium} · Khó ${bands.hard}`);
lines.push("");

if (reordered.length) {
  for (const { topic, tests, before } of reordered) {
    lines.push(`--- ${topic.name}: rải lại ${tests.length} test cho độ khó tăng dần ---`);
    const dist = new Map();
    for (const t of tests) for (const q of t.questions) {
      const { tier, form } = tierById.get(q);
      dist.set(`${tier} · ${form}`, (dist.get(`${tier} · ${form}`) ?? 0) + 1);
    }
    lines.push("  Bậc thì trong thẻ:");
    for (const k of [...dist.keys()].sort()) lines.push(`    ${k.padEnd(34)} ${dist.get(k)}`);

    lines.push("  Test      n   bậc TB   điểm TB   Dễ/TB/Khó   bậc có mặt   dạng/lặp nhiều nhất");
    let prevTierMean = -Infinity;
    const notMonotone = [];
    let moved = 0;
    tests.forEach((t, i) => {
      const scores = t.questions.map((q) => scoreById.get(q).total);
      const tiers = t.questions.map((q) => tierById.get(q).tier);
      const mean = scores.reduce((a, b) => a + b, 0) / scores.length;
      const tierMean = tiers.reduce((a, b) => a + b, 0) / tiers.length;
      // Đếm đúng nhãn sẽ đi lên web, tức nhãn theo đường bậc, chứ không đếm
      // lại theo điểm — nếu không thì báo cáo nói một đằng web hiện một nẻo.
      const b = { easy: 0, medium: 0, hard: 0 };
      for (const q of t.questions) b[rampBandById.get(q)]++;
      const seen = [...new Set(tiers)].sort().join(",");
      const forms = new Map();
      for (const q of t.questions) {
        const f = tierById.get(q).form;
        forms.set(f, (forms.get(f) ?? 0) + 1);
      }
      const top = [...forms.entries()].sort((a, b) => b[1] - a[1])[0];
      lines.push(
        `  Test ${String(i + 1).padEnd(3)} ${String(t.questions.length).padStart(3)}` +
          `   ${tierMean.toFixed(2).padStart(6)}   ${mean.toFixed(2).padStart(7)}` +
          `   ${String(b.easy).padStart(2)}/${String(b.medium).padStart(2)}/${String(b.hard).padStart(2)}` +
          `      ${seen.padEnd(10)}   ${forms.size} dạng, ${top[1]}× ${top[0]}`
      );
      if (tierMean < prevTierMean) notMonotone.push(i + 1);
      prevTierMean = tierMean;
      const was = new Set(before[i]);
      moved += t.questions.filter((q) => !was.has(q.id)).length;
    });
    lines.push(`  Đổi chỗ: ${moved}/${tests.reduce((a, t) => a + t.questions.length, 0)} câu sang test khác`);
    // Bậc TB mới là cái phải tăng đơn điệu. Điểm TB (4 tiêu chí) được phép lùi
    // nhẹ ở chỗ giao hai bậc: câu bậc cao nhưng câu ngắn, đáp án dễ loại có
    // điểm thấp hơn câu bậc dưới khó nhất — đó là ý của việc xếp bậc trước.
    lines.push(
      notMonotone.length
        ? `  !! bậc TB KHÔNG tăng đơn điệu ở test: ${notMonotone.join(", ")}`
        : "  bậc TB tăng đơn điệu từ test 1 đến test cuối"
    );
    lines.push("");
  }
}

lines.push("--- Số test & số câu mỗi topic (dùng để cập nhật testSizes) ---");
const byTopic = new Map();
for (const t of allTests) {
  if (!byTopic.has(t.topicId)) byTopic.set(t.topicId, []);
  byTopic.get(t.topicId).push(t.questions.length);
}
for (const [topicId, sizes] of byTopic) {
  lines.push(`  ${topicId}: ${sizes.length} test, ${sizes.reduce((a, b) => a + b, 0)} câu`);
  lines.push(`    testSizes: [${sizes.join(", ")}],`);
}

if (unknownTopics.length) {
  lines.push("");
  lines.push("--- CHƯA CÓ TRONG topics.ts, cần thêm ---");
  for (const u of unknownTopics) lines.push(`  "${u.topicId}": testSizes: [${u.sizes.join(", ")}],`);
}

// topics.ts khai thiếu một test là test đó biến mất khỏi web mà không báo gì,
// nên đối chiếu ngay ở đây.
const mismatches = [];
for (const topic of topics) {
  const actual = byTopic.get(topic.id) ?? [];
  const declared = topic.testSizes.slice(0, actual.length);
  if (declared.join(",") !== actual.join(",")) {
    mismatches.push(`  ${topic.id}: topics.ts [${declared.join(", ")}] vs thực tế [${actual.join(", ")}]`);
  }
}
if (mismatches.length || unknownTopics.length) {
  lines.push("");
  lines.push("--- LỆCH testSizes, phải sửa topics.ts ---");
  lines.push(...mismatches);
}

if (dropped.length) {
  lines.push("");
  lines.push("--- Câu bị bỏ (Docs thiếu A/B/C/D) ---");
  for (const q of dropped) lines.push(`  ${q.id} | ${q.source} | ${q.question.slice(0, 90)}`);
}

const report = lines.join("\n");
fs.writeFileSync(path.join(DATA, "build-report.txt"), report, "utf8");
fs.writeFileSync(path.join(DATA, "difficulty-report.csv"), `﻿${csv.join("\n")}`, "utf8");
console.log(report);

if (WRITE) {
  const header =
    "﻿import type { GrammarQuestion } from './types';\n\n" +
    "// prettier-ignore\n" +
    "// eslint-disable-next-line @typescript-eslint/no-explicit-any\n";
  fs.writeFileSync(
    QUESTIONS_TS,
    `${header}export const grammarQuestions = ${JSON.stringify(output, null, 2)} as any[] as GrammarQuestion[];\n`,
    "utf8"
  );
  console.log(`\n-> đã ghi ${QUESTIONS_TS}`);

  // Bản gọn chỉ gồm id + grammar_type, cùng THỨ TỰ với questions.ts.
  // /grammar và /grammar/progress chỉ cần hai trường này để đếm và chia đề;
  // import cả 4,1 MB làm mỗi cold start của Lambda tốn thêm ~70 ms CPU.
  const indexRows = output.map((q) => ({ id: q.id, grammar_type: q.grammar_type, difficulty: q.difficulty }));
  fs.writeFileSync(
    QUESTION_INDEX_TS,
    "﻿// AUTO-GENERATED bởi scripts/grammar/build-questions.mjs — ĐỪNG SỬA TAY.\n" +
      "// Bản gọn của questions.ts, chỉ id + grammar_type, THỨ TỰ PHẢI KHỚP vì\n" +
      "// getTestSlice chia đề theo vị trí.\n\n" +
      "import type { GrammarQuestionIndex } from './types';\n\n" +
      "// prettier-ignore\n" +
      `export const grammarQuestionIndex = ${JSON.stringify(indexRows, null, 2)} as any[] as GrammarQuestionIndex[];\n`,
    "utf8"
  );
  console.log(`-> đã ghi ${QUESTION_INDEX_TS} (${indexRows.length} câu)`);
} else {
  console.log("\n(chạy lại với --write để ghi lib/grammar/questions.ts)");
}
console.log(`-> ${path.join(DATA, "difficulty-report.csv")}`);
