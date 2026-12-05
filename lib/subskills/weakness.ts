/**
 * lib/subskills/weakness.ts — "Bạn đang yếu gì · nên luyện gì".
 *
 * Thuần code (không DB): cùng đầu vào → cùng đầu ra. Loader ở weakness-server.ts.
 * Phần L&R dùng chung `diagnose()` với /roadmap (so part với mặt bằng của chính
 * học viên); ở đây chỉ thêm trọng số thời gian, phần S&W và bước nối sang registry.
 */
import { diagnose } from "@/lib/roadmap/diagnose";
import type { PartNumber } from "@/lib/roadmap/types";
import { SYMPTOMS, getSubskill, type SkillFamily, type Subskill, type Symptom, type SymptomId } from "./registry";

export type LrRun = { part: PartNumber; correct: number; gradable: number; at: Date };
/** Một bài S&W đã chấm: điểm trung bình các câu / thang rubric của unit. */
export type SwRun = { skill: "speaking" | "writing"; unit: string; ratio: number; avg: number; scale: number; at: Date };
/** Một lượt luyện subskill đã xong. */
export type PracticeRun = { subskillId: string; score: number; at: Date };

export type WeaknessInput = {
  now: Date;
  lr: LrRun[];
  sw: SwRun[];
  practice: PracticeRun[];
  /** Tổng điểm full test gần nhất (để xếp band), nếu có. */
  latestTotal: number | null;
};

/** Một thanh trên dashboard: tỉ lệ đúng/điểm của một part, kèm vạch mặt bằng của học viên. */
export type WeaknessBar = { label: string; value: number; avg: number; detail: string };

export type WeaknessItem = {
  key: string;
  family: SkillFamily;
  symptom: Symptom;
  bars: WeaknessBar[];
  /** "Part 2", "Speaking Q3–4"… */
  area: string;
  evidence: string;
  gainPoints: number;
  gainText: string;
  subskill: Subskill;
  alt: Subskill | null;
  /** Đã luyện subskill gợi ý từ sau lần đo gần nhất và đạt cao → nhiều khả năng đã khắc phục. */
  improving: boolean;
  priority: number;
};

export type WeaknessResult =
  | { state: "empty" }
  | { state: "ok"; items: WeaknessItem[]; lastMeasured: Date; usedLr: boolean; usedSw: boolean };

const DAY = 86_400_000;
const MAX_AGE_DAYS = 180;
/** 30 ngày gần nhất tính đủ, sau đó cứ 30 ngày giảm một nửa. */
export function recencyWeight(at: Date, now: Date): number {
  const d = (now.getTime() - at.getTime()) / DAY;
  if (d > MAX_AGE_DAYS) return 0;
  return d <= 30 ? 1 : 0.5 ** ((d - 30) / 30);
}

/** Số câu mỗi part trong đề thật — ~5 điểm TOEIC một câu (495/100). */
const PART_QUESTIONS: Record<PartNumber, number> = { 1: 6, 2: 25, 3: 39, 4: 30, 5: 30, 6: 16, 7: 54 };
const POINTS_PER_QUESTION = 4.95;

const LR_MAP: Record<PartNumber, { symptom: SymptomId; sub: string; alt: string }> = {
  1: { symptom: "nghe-nham-am", sub: "ipa", alt: "chunking-nghe" },
  2: { symptom: "p2-bat-y", sub: "part2", alt: "ipa" },
  3: { symptom: "p34-troi", sub: "part3", alt: "chunking-nghe" },
  4: { symptom: "p34-troi", sub: "part3", alt: "chunking-nghe" },
  5: { symptom: "ngu-phap", sub: "part5-tense", alt: "verbs" },
  6: { symptom: "ngu-phap", sub: "connectors", alt: "translation" },
  7: { symptom: "p7-tim-dap-an", sub: "part7-questions", alt: "translation" },
};

/** Unit S&W → triệu chứng, subskill, tỉ trọng ước lượng trong thang 0–200. */
const SW_MAP: Record<string, { label: string; symptom: SymptomId; sub: string; alt: string | null; weight: number }> = {
  "speaking:q1-2": { label: "Speaking Q1–2 (đọc to)", symptom: "noi-ngac-ngu", sub: "speaking-p1", alt: "chunking-noi", weight: 0.15 },
  "speaking:q3-4": { label: "Speaking Q3–4 (mô tả tranh)", symptom: "trien-khai-y", sub: "speaking-p2", alt: null, weight: 0.15 },
  "speaking:q5-7": { label: "Speaking Q5–7 (trả lời câu hỏi)", symptom: "khong-bat-ra-cau", sub: "sentence-sprint", alt: null, weight: 0.25 },
  "speaking:q8-10": { label: "Speaking Q8–10 (thông tin cho sẵn)", symptom: "trien-khai-y", sub: "speaking-p4", alt: null, weight: 0.25 },
  "speaking:q11": { label: "Speaking Q11 (nêu ý kiến)", symptom: "trien-khai-y", sub: "writing-p3", alt: "sentence-sprint", weight: 0.2 },
  "writing:q1-5": { label: "Writing Q1–5 (câu tả ảnh)", symptom: "khong-bat-ra-cau", sub: "writing-p1", alt: "sentence-sprint", weight: 0.25 },
  "writing:q6-7": { label: "Writing Q6–7 (e-mail)", symptom: "trien-khai-y", sub: "writing-p2", alt: null, weight: 0.35 },
  "writing:q8": { label: "Writing Q8 (bài luận)", symptom: "trien-khai-y", sub: "writing-p3", alt: null, weight: 0.4 },
};

const IMPROVE_MIN_RUNS = 3;
const IMPROVE_MIN_AVG = 85;
const SW_FLOOR = 0.6;

const symptomOf = (id: SymptomId) => SYMPTOMS.find((s) => s.id === id)!;
const round5 = (n: number) => Math.max(5, Math.round(n / 5) * 5);
const pct = (x: number) => Math.round(x * 100);

function improving(practice: PracticeRun[], subId: string, since: Date): boolean {
  const runs = practice.filter((p) => p.subskillId === subId && p.at > since);
  if (runs.length < IMPROVE_MIN_RUNS) return false;
  return runs.reduce((a, r) => a + r.score, 0) / runs.length >= IMPROVE_MIN_AVG;
}

export function rankWeaknesses(input: WeaknessInput, limit = 5): WeaknessResult {
  const { now } = input;
  const lr = input.lr.filter((r) => r.gradable > 0 && recencyWeight(r.at, now) > 0);
  const sw = input.sw.filter((r) => recencyWeight(r.at, now) > 0);
  if (!lr.length && !sw.length) return { state: "empty" };

  const items: WeaknessItem[] = [];

  // ── L&R ────────────────────────────────────────────────────────────────
  if (lr.length) {
    const agg = new Map<PartNumber, { wc: number; wg: number; c: number; g: number; last: Date }>();
    for (const r of lr) {
      const w = recencyWeight(r.at, now);
      const a = agg.get(r.part) ?? { wc: 0, wg: 0, c: 0, g: 0, last: r.at };
      a.wc += r.correct * w; a.wg += r.gradable * w; a.c += r.correct; a.g += r.gradable;
      if (r.at > a.last) a.last = r.at;
      agg.set(r.part, a);
    }
    const report = diagnose({
      partScores: [...agg].map(([part, a]) => ({ part, correct: a.wc, gradable: a.wg })),
      total: input.latestTotal ?? 500,
    });
    const bySymptom = new Map<SymptomId, WeaknessItem>();
    for (const d of report.parts) {
      if (d.priority <= 0) continue;
      const a = agg.get(d.part)!;
      const map = LR_MAP[d.part];
      const target = Math.min(0.95, Math.max(report.overallAccuracy, d.accuracy + 0.1));
      const gain = (target - d.accuracy) * PART_QUESTIONS[d.part] * POINTS_PER_QUESTION;
      const below = d.relativeGap > 0 ? `, thấp hơn mặt bằng của bạn ${pct(d.relativeGap)} điểm %` : "";
      const evidence = `Part ${d.part} đúng ${pct(d.accuracy)}% (${a.c}/${a.g} câu gần đây${below})`;
      const sub = getSubskill(map.sub)!;
      const imp = improving(input.practice, sub.id, a.last);
      const prev = bySymptom.get(map.symptom);
      const bar: WeaknessBar = { label: `Part ${d.part}`, value: d.accuracy, avg: report.overallAccuracy, detail: `${a.c}/${a.g} câu` };
      if (prev) {
        prev.bars.push(bar);
        prev.area += ` · Part ${d.part}`;
        prev.evidence += `; ${evidence}`;
        prev.gainPoints += gain;
        prev.priority += d.priority;
        continue;
      }
      bySymptom.set(map.symptom, {
        key: `lr:${map.symptom}`, family: d.part <= 4 ? "listening" : "reading", symptom: symptomOf(map.symptom),
        bars: [bar], area: `Part ${d.part}`, evidence,
        gainPoints: gain, gainText: "", subskill: sub, alt: getSubskill(map.alt) ?? null,
        improving: imp, priority: d.priority,
      });
    }
    for (const it of bySymptom.values()) {
      it.gainPoints = round5(it.gainPoints);
      it.gainText = `≈ +${it.gainPoints} điểm Listening & Reading`;
      items.push(it);
    }
  }

  // ── S&W ────────────────────────────────────────────────────────────────
  for (const skill of ["speaking", "writing"] as const) {
    const runs = sw.filter((r) => r.skill === skill);
    if (!runs.length) continue;
    const byUnit = new Map<string, { w: number; wr: number; n: number; sumAvg: number; scale: number; last: Date }>();
    for (const r of runs) {
      const key = `${skill}:${r.unit}`;
      if (!SW_MAP[key]) continue;
      const w = recencyWeight(r.at, now);
      const u = byUnit.get(key) ?? { w: 0, wr: 0, n: 0, sumAvg: 0, scale: r.scale, last: r.at };
      u.w += w; u.wr += r.ratio * w; u.n += 1; u.sumAvg += r.avg;
      if (r.at > u.last) u.last = r.at;
      byUnit.set(key, u);
    }
    if (!byUnit.size) continue;
    const ratios = [...byUnit.values()].map((u) => u.wr / u.w);
    const overall = ratios.reduce((a, b) => a + b, 0) / ratios.length;
    for (const [key, u] of byUnit) {
      const ratio = u.wr / u.w;
      const gap = Math.max(overall - ratio, 0) + (ratio < SW_FLOOR ? 0.15 : 0);
      if (gap <= 0) continue;
      const m = SW_MAP[key];
      const target = Math.min(1, Math.max(overall, ratio + 0.15, SW_FLOOR + 0.1));
      const gain = round5((target - ratio) * 200 * m.weight);
      const sub = getSubskill(m.sub)!;
      items.push({
        key: `sw:${key}`, family: skill, symptom: symptomOf(m.symptom), area: m.label,
        bars: [{ label: m.label.split(" (")[0].replace(/^(Speaking|Writing) /, ""), value: ratio, avg: overall, detail: `${(u.sumAvg / u.n).toFixed(1)}/${u.scale}` }],
        evidence: `${m.label}: trung bình ${(u.sumAvg / u.n).toFixed(1)}/${u.scale} (${u.n} bài đã chấm)`,
        gainPoints: gain, gainText: `≈ +${gain} điểm ${skill === "speaking" ? "Speaking" : "Writing"}`,
        subskill: sub, alt: m.alt ? getSubskill(m.alt) ?? null : null,
        improving: improving(input.practice, sub.id, u.last),
        // Gần cùng thang với L&R: gap × √(số câu tương đương) × hệ số dễ cải thiện,
        // nhân thêm độ tin (1 bài chấm thì chưa chắc, từ 3 bài trở lên mới tính đủ).
        priority: gap * Math.sqrt(100 * m.weight) * 0.5 * Math.min(1, u.n / 3),
      });
    }
  }

  // Đã luyện tốt sau lần đo gần nhất → đẩy xuống, chờ lần đo sau xác nhận.
  for (const it of items) if (it.improving) it.priority *= 0.3;
  items.sort((a, b) => b.priority - a.priority);

  const lastMeasured = [...lr.map((r) => r.at), ...sw.map((r) => r.at)].reduce((a, b) => (b > a ? b : a));
  return { state: "ok", items: items.slice(0, limit), lastMeasured, usedLr: lr.length > 0, usedSw: sw.length > 0 };
}
