/**
 * scripts/subskills/audit.ts — soát máy toàn bộ nội dung /subskills.
 *
 *   npx tsx scripts/subskills/audit.ts            # in tóm tắt
 *   npx tsx scripts/subskills/audit.ts --json out # ghi chi tiết ra file
 *
 * Không biết trước hình dạng từng khu: đi khắp mọi giá trị export của các module
 * lib/subskills/** và mọi file JSON trong đó, nhận diện câu trắc nghiệm theo HÌNH
 * (có options + khoá đáp án), rồi kiểm:
 *   - khoá trỏ ra ngoài options        (lỗi chắc chắn)
 *   - hai phương án trùng chữ           (lỗi chắc chắn)
 *   - phương án / đề rỗng               (lỗi chắc chắn)
 *   - id trùng trong cùng khu           (lỗi chắc chắn)
 *   - lời giải nhắc "đáp án X" khác khoá (nghi sai khoá — người đọc lại)
 *   - thiếu lời giải                    (cảnh báo)
 *   - câu trùng đề trong cùng khu       (cảnh báo — lặp nội dung)
 *   - lệch vị trí đáp án, đáp án dài nhất (thống kê — mẹo đoán được)
 *   - câu điền: danh sách đáp án nhận rỗng
 * Lỗi chắc chắn làm thoát mã 1.
 */

import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { pathToFileURL } from "node:url";

const ROOT = resolve(process.cwd(), "lib/subskills");

type Finding = { level: "error" | "warn"; area: string; where: string; rule: string; detail: string };
const findings: Finding[] = [];
const add = (f: Finding) => findings.push(f);

type Stat = {
  mcq: number;
  fill: number;
  pos: Record<string, number>;
  longest: number;
  longestComparable: number;
  noExplain: number;
  dupQ: number;
};
const stats: Record<string, Stat> = {};
const stat = (a: string) =>
  (stats[a] ??= { mcq: 0, fill: 0, pos: {}, longest: 0, longestComparable: 0, noExplain: 0, dupQ: 0 });

const seenObj = new WeakSet<object>();
/** Toàn bộ câu trắc nghiệm theo khu — để in mẫu cho người đọc soát (--sample N). */
const samples: Record<string, { here: string; o: Record<string, unknown>; opts: { key: string; text: string }[]; key: string[] }[]> = {};
const seenSig: Record<string, Set<string>> = {};
const ids: Record<string, Map<string, string>> = {};
const stems: Record<string, Map<string, string>> = {};

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim();
const str = (v: unknown) => (typeof v === "string" ? v : "");

function areaOf(file: string) {
  const rel = relative(ROOT, file);
  const top = rel.split("/")[0];
  return top === "data" || top === "index.ts" ? "part2" : top.replace(/\.(ts|json)$/, "");
}

/** Lấy danh sách phương án dạng [{key, text}] từ mọi kiểu options đang dùng. */
function readOptions(o: unknown): { key: string; text: string }[] | null {
  if (Array.isArray(o)) {
    if (o.length < 2) return null;
    if (o.every((x) => typeof x === "string")) return o.map((t, i) => ({ key: String(i), text: t as string }));
    if (o.every((x) => x && typeof x === "object" && "text" in x))
      return o.map((x, i) => ({ key: String((x as { id?: unknown }).id ?? i), text: str((x as { text: unknown }).text) }));
    return null;
  }
  if (o && typeof o === "object") {
    const ent = Object.entries(o as Record<string, unknown>);
    if (ent.length >= 2 && ent.every(([k, v]) => /^[A-E]$/.test(k) && typeof v === "string"))
      return ent.map(([k, v]) => ({ key: k, text: v as string }));
  }
  return null;
}

/** Khoá đáp án → danh sách key; null nếu object không mang khoá. */
function readKey(o: Record<string, unknown>, opts: { key: string; text: string }[]): string[] | null {
  for (const f of ["correct", "correct_answers", "correctAnswers", "correctAnswer", "correct_answer", "answer"]) {
    if (!(f in o)) continue;
    const v = o[f];
    const list = Array.isArray(v) ? v : [v];
    if (!list.length) return [];
    return list.map((x) => {
      if (typeof x === "number") return String(x);
      const s = String(x);
      // khoá viết bằng chữ của phương án thay vì id
      const byText = opts.find((p) => norm(p.text) === norm(s));
      return byText && !opts.some((p) => p.key === s) ? byText.key : s;
    });
  }
  return null;
}

const STEM_FIELDS = ["sentence", "question", "prompt", "instruction", "tts_text", "content", "audio", "display", "context", "passageId", "passageRef", "emailRef", "groupId", "image", "image_url", "image_path", "audioUrl"];

function checkMcq(o: Record<string, unknown>, area: string, where: string) {
  const opts = readOptions(o.options);
  if (!opts) return false;
  const key = readKey(o, opts);
  if (key === null) return false;

  const sig = JSON.stringify(o);
  (seenSig[area] ??= new Set());
  if (seenSig[area].has(sig)) return true;
  seenSig[area].add(sig);

  const s = stat(area);
  s.mcq++;
  const id = str(o.id);
  const here = id ? `${where} #${id}` : where;
  (samples[area] ??= []).push({ here, o, opts, key });

  if (!key.length) add({ level: "error", area, where: here, rule: "no-key", detail: "không có đáp án" });
  for (const k of key)
    if (!opts.some((p) => p.key === k))
      add({ level: "error", area, where: here, rule: "key-out-of-range", detail: `khoá ${k} ∉ {${opts.map((p) => p.key)}}` });

  const texts = opts.map((p) => norm(p.text));
  // So trùng giữ nguyên hoa/thường: bài trọng âm phân biệt phương án bằng chữ in hoa.
  const exact = opts.map((p) => p.text.replace(/\s+/g, " ").trim());
  if (texts.some((t) => !t)) add({ level: "error", area, where: here, rule: "empty-option", detail: JSON.stringify(opts) });
  const dup = exact.filter((t, i) => t && exact.indexOf(t) !== i);
  if (dup.length) add({ level: "error", area, where: here, rule: "dup-option", detail: dup.join(" | ") });

  if (key.length === 1) {
    const idx = opts.findIndex((p) => p.key === key[0]);
    if (idx >= 0) {
      const letter = "ABCDE"[idx];
      s.pos[letter] = (s.pos[letter] ?? 0) + 1;
      if (opts.length >= 3) {
        const lens = opts.map((p) => p.text.length);
        const max = Math.max(...lens);
        if (lens.filter((l) => l === max).length === 1) {
          s.longestComparable++;
          if (lens[idx] === max) s.longest++;
        }
      }
    }
  }

  const expl = str(o.explanation) || str(o.explanationVi) || str(o.why) || str(o.reasoning) || str(o.note);
  if (!expl.trim()) s.noExplain++;
  else if (key.length === 1 && opts.every((p) => /^[A-E]$/.test(p.key))) {
    // Chỉ bắt câu KHẲNG ĐỊNH đáp án đúng; "Đáp án D là bẫy…" nói về phương án nhiễu.
    const m =
      expl.match(/(?:đáp án đúng(?: là)?|correct answer is|the answer is)\s*\(?([A-E])\)?(?![\p{L}])/iu) ??
      expl.match(/(?<![\p{L}])\(?([A-E])\)? (?:là đáp án đúng|đúng vì|is correct)/iu);
    if (m && m[1].toUpperCase() !== key[0])
      add({ level: "warn", area, where: here, rule: "explain-key-mismatch", detail: `khoá ${key[0]}, lời giải: "${m[0]}"` });
  }

  if (id) {
    // id chỉ cần duy nhất trong một file: route nạp từng file/cấp riêng.
    const m = (ids[where] ??= new Map());
    const prev = m.get(id);
    if (prev && prev !== sig) add({ level: "error", area, where: here, rule: "dup-id", detail: `trùng id với câu khác` });
    m.set(id, sig);
  }

  const stem = STEM_FIELDS.map((f) => str(o[f])).filter(Boolean).join(" ‖ ");
  if (stem) {
    const k = norm(stem) + " ⟂ " + [...texts].sort().join("|");
    const m = (stems[area] ??= new Map());
    const prev = m.get(k);
    if (prev && prev !== here) {
      const same = prev.split(" #")[0] === here.split(" #")[0];
      add({ level: "warn", area, where: here, rule: same ? "dup-question-same-file" : "dup-question-cross-file", detail: `trùng y hệt ${prev}` });
      s.dupQ++;
    } else m.set(k, here);
  }
  return true;
}

function checkFill(o: Record<string, unknown>, area: string, where: string) {
  for (const f of ["accepted", "acceptedAnswers", "frameAnswers", "answers"]) {
    if (!(f in o) || !Array.isArray(o[f])) continue;
    if (readOptions(o.options)) return false;
    const list = o[f] as unknown[];
    if (!list.every((x) => typeof x === "string")) continue;
    stat(area).fill++;
    if (!list.length || list.some((x) => !(x as string).trim()))
      add({ level: "error", area, where: `${where} #${str(o.id)}`, rule: "empty-accepted", detail: `${f} rỗng` });
    return true;
  }
  return false;
}

function walk(v: unknown, area: string, where: string, depth = 0) {
  if (!v || typeof v !== "object" || depth > 40) return;
  if (seenObj.has(v as object)) return;
  seenObj.add(v as object);
  if (Array.isArray(v)) {
    v.forEach((x) => walk(x, area, where, depth + 1));
    return;
  }
  const o = v as Record<string, unknown>;
  if (checkMcq(o, area, where) || checkFill(o, area, where)) return;
  // Vào một khối chứa câu (cấp/drill/bài) thì ghi tên khối vào vị trí: id câu
  // chỉ cần duy nhất trong khối đó.
  const tag = str(o.id) || str(o.slug) || (o.level != null ? `L${o.level}` : "");
  const inner = tag && ["items", "exercises", "questions", "drills", "levels"].some((k) => Array.isArray(o[k])) ? `${where}/${tag}` : where;
  for (const x of Object.values(o)) walk(x, area, inner, depth + 1);
}

function files(dir: string, out: string[] = []) {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) files(p, out);
    else if (/\.(ts|json)$/.test(n)) out.push(p);
  }
  return out;
}

async function main() {
  const all = files(ROOT);
  for (const f of all.filter((f) => f.endsWith(".json"))) {
    if (/manifest|part2-audio/.test(f)) continue;
    walk(JSON.parse(readFileSync(f, "utf8")), areaOf(f), relative(ROOT, f));
  }
  for (const f of all.filter((f) => f.endsWith(".ts"))) {
    let mod: Record<string, unknown>;
    try {
      mod = await import(pathToFileURL(f).href);
    } catch (e) {
      add({ level: "error", area: areaOf(f), where: relative(ROOT, f), rule: "import-failed", detail: String(e).slice(0, 200) });
      continue;
    }
    for (const [name, v] of Object.entries(mod)) {
      if (typeof v === "function") continue;
      walk(v, areaOf(f), `${relative(ROOT, f)}:${name}`);
    }
  }

  const si = process.argv.indexOf("--sample");
  if (si > 0) {
    const n = Number(process.argv[si + 1] ?? 3);
    const only = process.argv[si + 2];
    let seed = 7;
    const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
    for (const [a, list] of Object.entries(samples).sort()) {
      if (only && a !== only) continue;
      console.log(`\n===== ${a}`);
      for (let i = 0; i < n && list.length; i++) {
        const { here, o, opts, key } = list[Math.floor(rnd() * list.length)];
        const stem = STEM_FIELDS.slice(0, 7).map((f) => str(o[f])).filter(Boolean).join(" ‖ ");
        console.log(`[${here}] ${stem.slice(0, 260)}`);
        console.log("   " + opts.map((p) => (key.includes(p.key) ? "*" : "") + p.text).join(" | ").slice(0, 420));
        const ex = str(o.explanation) || str(o.explanationVi) || str(o.why) || str(o.reasoning) || str(o.note);
        if (ex) console.log("   → " + ex.slice(0, 240).replace(/\n/g, " "));
      }
    }
    return;
  }

  const out = process.argv.indexOf("--json");
  if (out > 0) writeFileSync(process.argv[out + 1], JSON.stringify({ stats, findings }, null, 2));

  console.log("khu".padEnd(20), "trắcN", "điền", "A/B/C/D(%)".padEnd(22), "dàiNhất%", "thiếuGiải", "trùng%");
  for (const [a, s] of Object.entries(stats).sort()) {
    const tot = Object.values(s.pos).reduce((x, y) => x + y, 0) || 1;
    const dist = "ABCD".split("").map((l) => Math.round(((s.pos[l] ?? 0) * 100) / tot)).join("/");
    const lg = s.longestComparable ? Math.round((s.longest * 100) / s.longestComparable) : 0;
    console.log(a.padEnd(20), String(s.mcq).padStart(5), String(s.fill).padStart(4), dist.padEnd(22), String(lg).padStart(7), String(s.noExplain).padStart(9), String(s.mcq ? Math.round((s.dupQ * 100) / s.mcq) : 0).padStart(6));
  }
  const by: Record<string, number> = {};
  for (const f of findings) by[`${f.level} ${f.area} ${f.rule}`] = (by[`${f.level} ${f.area} ${f.rule}`] ?? 0) + 1;
  console.log("\n" + Object.entries(by).sort().map(([k, n]) => `${String(n).padStart(5)}  ${k}`).join("\n"));
  const errs = findings.filter((f) => f.level === "error");
  for (const f of errs.slice(0, 40)) console.log(`ERR ${f.area} ${f.rule} ${f.where} — ${f.detail}`);
  process.exit(errs.length ? 1 : 0);
}

main();
