/**
 * scripts/roadmap/catalog-source.ts — dựng catalog từ các registry nội dung thật.
 *
 * Dùng chung bởi hai script:
 *   • build-catalog.ts  — ghi kết quả ra lib/roadmap/catalog.generated.ts
 *   • check-catalog.ts  — dựng lại trong bộ nhớ rồi so với file đã commit, để
 *     bắt trường hợp nội dung đã đổi mà catalog chưa sinh lại.
 *
 * Nguyên tắc:
 *
 *   1. CHỈ lấy mục có dữ liệu thật. 7/12 thì Part 5 đang để `levels: []`, nhiều
 *      nhóm liên từ chưa có câu — những mục đó bị loại ở đây, không phải chờ
 *      học viên bấm vào mới phát hiện trang trống.
 *   2. Khoá `evidence` phải khớp ĐÚNG tuple (part, questionWord) mà client ghi
 *      vào subskill_attempts, nếu không việc sẽ không bao giờ tự tích xong.
 *      Các hằng khoá đó lấy thẳng từ chính helper của từng khu (tenseToPartKey,
 *      groupToPartKey…) chứ không chép tay.
 *   3. File sinh ra KHÔNG sửa tay. Sửa thì sửa catalog.meta.ts rồi chạy lại.
 */

import {
  PART2_SETS,
  PART2_MEDIUM_SETS,
  PART2_HARD_SETS,
} from "../../lib/subskills/index";
import { PART3_LEVELS, part3AttemptKey } from "../../lib/subskills/part3/index";
import { TENSES } from "../../lib/subskills/reading/index";
import { tenseToPartKey } from "../../lib/subskills/reading/types";
import { CONNECTOR_GROUPS } from "../../lib/subskills/connectors/index";
import { groupToPartKey as connPartKey } from "../../lib/subskills/connectors/types";
import { VERB_GROUPS } from "../../lib/subskills/verbs/index";
import { groupToPartKey as verbPartKey } from "../../lib/subskills/verbs/types";
import { TOPIC_METAS, getTopicConfig } from "../../lib/subskills/translation";
import { topicToPartKey } from "../../lib/subskills/translation/types";
import { levelsOf, attemptPart as chunkPartKey } from "../../lib/subskills/chunking/index";
import { IPA_SECTIONS, ipaExerciseCount } from "../../lib/subskills/ipa/index";
import { TOPICS as GRAMMAR_TOPICS, getTestSlice } from "../../lib/grammar/topics";
import { grammarQuestions } from "../../lib/grammar/questions";
import { TEST_DIFFICULTY, DIFFICULTY_LABEL } from "../../lib/grammar/test-difficulty";
import { listPracticeTests, countByPart } from "../../lib/listening-practice/index";
import { practiceAttemptSlug } from "../../lib/listening-practice/adapt";
import { EXAM_SETS, listTests } from "../../lib/full-tests/index";
import { Q12_TESTS } from "../../lib/skills/speaking-q1-2";
import { SPEAKING_Q34_TESTS } from "../../lib/skills/speaking-q3-4";
import { Q57_TESTS } from "../../lib/skills/speaking-q5-7";
import { SPEAKING_Q810_TESTS } from "../../lib/skills/speaking-q8-10";
import { Q11_TESTS } from "../../lib/skills/speaking-q11";
import { LESSONS as P7Q_LESSONS } from "../../lib/subskills/part7-questions/index";
import { P7Q_PART, P7Q_PASS } from "../../lib/subskills/part7-questions/types";
import { TOPICS as SPRINT_TOPICS, levelsOf as sprintLevelsOf, attemptPart as sprintPartKey } from "../../lib/subskills/sentence-sprint/index";
import { SPEAKING_SKILLS, getSkillTests as sp1Tests, dbPart as sp1Part } from "../../lib/subskills/speaking/index";
import { SPEAKING_P2_SKILLS, getPart2SkillTests, dbPart2 } from "../../lib/subskills/speaking-part2/index";
import { SPEAKING_P4_SKILLS, getPart4SkillTests, dbPart4 } from "../../lib/subskills/speaking-part4/index";
import { WRITING_P1_SKILLS, getSkillTests as wp1Tests, dbPartW1 } from "../../lib/subskills/writing-part1/index";
import { WRITING_P2_SKILLS, getSkillTestsP2, dbPartW2 } from "../../lib/subskills/writing-part2/index";
import { WRITING_P3_SKILLS, getSkillTestsP3, dbPartW3 } from "../../lib/subskills/writing-part3/index";

import {
  AREA_META,
  DIFFICULTY_BANDS,
  DIFFICULTY_RANK,
  EXAM_STYLE_MIN_ACCURACY,
  GRAMMAR_MIN_ACCURACY,
  SHADOW_TASK_SENTENCES,
  LEVEL_BANDS,
  NEW_AREAS_ADDED_ON,
  PART3_LEVEL_BANDS,
  grammarMinutes,
  partPracticeMinutes,
} from "../../lib/roadmap/catalog.meta";
import { BASELINE_EXAM_SLUG, BASELINE_TEST_SLUG } from "../../lib/roadmap/config";
import type { CatalogItem, PartNumber } from "../../lib/roadmap/types";

export function buildCatalog(): { items: CatalogItem[]; skipped: string[] } {
const items: CatalogItem[] = [];
const skipped: string[] = [];

function push(item: CatalogItem) {
  items.push(item);
}

function bandFrom(
  table: Record<string, [number, number]>,
  key: string,
): [number, number] {
  return table[key] ?? [10, 990];
}

// ── Part 2 · 10 loại câu hỏi × 3 mức ────────────────────────────────────────
{
  const m = AREA_META.part2;
  const tiers = [
    { diff: "easy", sets: PART2_SETS },
    { diff: "medium", sets: PART2_MEDIUM_SETS },
    { diff: "hard", sets: PART2_HARD_SETS },
  ] as const;

  for (const { diff, sets } of tiers) {
    for (const set of sets as unknown as {
      part: string;
      questionWord: string;
      labelVi: string;
      passThreshold: number;
      exercises: { title: string; items: unknown[] }[];
    }[]) {
      if (!set.exercises?.length) {
        skipped.push(`part2 ${set.questionWord}/${diff}: không có bài`);
        continue;
      }
      const [bandMin, bandMax] = bandFrom(DIFFICULTY_BANDS, diff);
      const diffLabel = diff === "easy" ? "Cơ bản" : diff === "medium" ? "Khá" : "Khó";
      const href =
        diff === "easy"
          ? `/subskills/listening/part2/${set.questionWord}`
          : `/subskills/listening/part2/${set.questionWord}?d=${diff}`;

      // MỘT MỤC = MỘT BÀI CON, không phải cả bộ 4 bài.
      // Cả bộ là ~30 phút, to hơn lát ngân sách của một ngày 45 phút, nên nếu
      // để nguyên thì học viên yếu Part 2 không bao giờ được giao bài Part 2 —
      // planner luôn bốc trượt. Mỗi bài con 14 câu ≈ 8 phút thì vừa vặn, và
      // người học 15 phút/ngày cũng theo được.
      set.exercises.forEach((ex, exIdx) => {
        if (!ex.items?.length) {
          skipped.push(`part2 ${set.questionWord}/${diff}/bài ${exIdx + 1}: rỗng`);
          return;
        }
        const prevInSet =
          exIdx > 0 ? [`sub.part2.${set.questionWord}.${diff}.ex${exIdx}`] : [];
        const prevTier =
          exIdx > 0
            ? []
            : diff === "medium"
              ? [`sub.part2.${set.questionWord}.easy.ex${set.exercises.length}`]
              : diff === "hard"
                ? [`sub.part2.${set.questionWord}.medium.ex${set.exercises.length}`]
                : [];

        push({
          id: `sub.part2.${set.questionWord}.${diff}.ex${exIdx + 1}`,
          title: `Part 2 · ${set.labelVi} (${diffLabel}) — ${ex.title}`,
          difficulty: { level: diff, label: diffLabel },
          href,
          kind: "subskill",
          parts: m.parts,
          skill: m.skill,
          tags: m.tags,
          bandMin,
          bandMax,
          estMinutes: m.estMinutes,
          rank: DIFFICULTY_RANK[diff] * 10 + exIdx,
          prereq: [...prevInSet, ...prevTier],
          evidence: {
            source: "subskill",
            // "part2" | "part2-medium" | "part2-hard" — lấy thẳng từ bộ đề
            part: set.part,
            questionWord: set.questionWord,
            exerciseIndex: exIdx,
            minScore: set.passThreshold ?? m.minScore,
            minExercises: 1,
          },
        });
      });
    }
  }
}

// ── Part 3/4 · 5 cấp × các drill ────────────────────────────────────────────
{
  const m = AREA_META.part3;
  for (const lv of PART3_LEVELS as unknown as {
    level: string;
    title: string;
    passThreshold: number;
    drills: { id: string; title?: string; label?: string }[];
  }[]) {
    if (!lv.drills?.length) {
      skipped.push(`part3 ${lv.level}: không có drill`);
      continue;
    }
    const [bandMin, bandMax] = bandFrom(PART3_LEVEL_BANDS, lv.level);
    const rank = Number(String(lv.level).replace("l", "")) || 1;
    lv.drills.forEach((drill, idx) => {
      push({
        id: `sub.part3.${lv.level}.${drill.id}`,
        title: `Part 3-4 · ${lv.title} — ${drill.title ?? drill.label ?? drill.id}`,
        href: `/subskills/listening/part3/${lv.level}/${drill.id}`,
        kind: "subskill",
        parts: m.parts,
        skill: m.skill,
        tags: m.tags,
        bandMin,
        bandMax,
        estMinutes: m.estMinutes,
        rank: rank * 10 + idx,
        prereq: [],
        evidence: {
          source: "subskill",
          part: part3AttemptKey(lv.level as never),
          questionWord: drill.id,
          minScore: lv.passThreshold ?? m.minScore,
          minExercises: 1,
        },
      });
    });
  }
}

// ── Part 5 · 12 thì × 6 cấp (chỉ thì nào đã có câu) ─────────────────────────
{
  const m = AREA_META.part5Tense;
  for (const tense of TENSES as unknown as {
    slug: string;
    name: string;
    importance: number;
    levels: { slug: string; name: string; passThreshold: number; questions?: unknown[] }[];
  }[]) {
    if (!tense.levels?.length) {
      skipped.push(`part5 ${tense.slug}: chưa có dữ liệu`);
      continue;
    }
    for (const lv of tense.levels) {
      if (!lv.questions?.length) {
        skipped.push(`part5 ${tense.slug}/${lv.slug}: cấp rỗng`);
        continue;
      }
      const [bandMin, bandMax] = bandFrom(LEVEL_BANDS, lv.slug);
      const rank = Number(lv.slug.replace("l", "")) || 1;
      push({
        id: `sub.part5.${tense.slug}.${lv.slug}`,
        title: `Part 5 · ${tense.name} — ${lv.name}`,
        href: `/subskills/reading/part5/${tense.slug}/${lv.slug}`,
        kind: "subskill",
        parts: m.parts,
        skill: m.skill,
        tags: m.tags,
        bandMin,
        bandMax,
        estMinutes: m.estMinutes,
        rank,
        prereq:
          rank > 1 ? [`sub.part5.${tense.slug}.l${rank - 1}`] : [],
        evidence: {
          source: "subskill",
          part: tenseToPartKey(tense.slug),
          questionWord: lv.slug,
          minScore: lv.passThreshold ?? m.minScore,
          minExercises: 1,
        },
      });
    }
  }
}

// ── Liên từ · 10 nhóm × 6 cấp (chỉ nhóm đã có câu) ──────────────────────────
{
  const m = AREA_META.connectors;
  for (const g of CONNECTOR_GROUPS as unknown as {
    slug: string;
    name: string;
    levels: { slug: string; name: string; passThreshold: number; questions?: unknown[] }[];
  }[]) {
    if (!g.levels?.length) {
      skipped.push(`connectors ${g.slug}: chưa có dữ liệu`);
      continue;
    }
    for (const lv of g.levels) {
      if (!lv.questions?.length) {
        skipped.push(`connectors ${g.slug}/${lv.slug}: cấp rỗng`);
        continue;
      }
      const [bandMin, bandMax] = bandFrom(LEVEL_BANDS, lv.slug);
      const rank = Number(lv.slug.replace("l", "")) || 1;
      push({
        id: `sub.conn.${g.slug}.${lv.slug}`,
        title: `Từ nối · ${g.name} — ${lv.name}`,
        href: `/subskills/reading/connectors/${g.slug}/${lv.slug}`,
        kind: "subskill",
        parts: m.parts,
        skill: m.skill,
        tags: m.tags,
        bandMin,
        bandMax,
        estMinutes: m.estMinutes,
        rank,
        prereq: rank > 1 ? [`sub.conn.${g.slug}.l${rank - 1}`] : [],
        evidence: {
          source: "subskill",
          part: connPartKey(g.slug),
          questionWord: lv.slug,
          minScore: lv.passThreshold ?? m.minScore,
          minExercises: 1,
        },
      });
    }
  }
}

// ── Động từ bất quy tắc ─────────────────────────────────────────────────────
{
  const m = AREA_META.verbs;
  for (const g of VERB_GROUPS as unknown as {
    slug: string;
    name: string;
    levels: { slug: string; name: string; passThreshold: number; questions?: unknown[] }[];
  }[]) {
    for (const lv of g.levels ?? []) {
      if (!lv.questions?.length) {
        skipped.push(`verbs ${g.slug}/${lv.slug}: cấp rỗng`);
        continue;
      }
      const [bandMin, bandMax] = bandFrom(LEVEL_BANDS, lv.slug);
      const rank = Number(lv.slug.replace("l", "")) || 1;
      push({
        id: `sub.verbs.${g.slug}.${lv.slug}`,
        title: `Động từ · ${g.name} — ${lv.name}`,
        href: `/subskills/verbs/${g.slug}/${lv.slug}`,
        kind: "subskill",
        parts: m.parts,
        skill: m.skill,
        tags: m.tags,
        bandMin,
        bandMax,
        estMinutes: m.estMinutes,
        rank,
        prereq: rank > 1 ? [`sub.verbs.${g.slug}.l${rank - 1}`] : [],
        evidence: {
          source: "subskill",
          part: verbPartKey(g.slug),
          questionWord: lv.slug,
          minScore: lv.passThreshold ?? m.minScore,
          minExercises: 1,
        },
      });
    }
  }
}

// ── Dịch Anh–Việt ───────────────────────────────────────────────────────────
{
  const m = AREA_META.translation;
  for (const topic of TOPIC_METAS as unknown as { slug: string; name: string }[]) {
    const cfg = getTopicConfig(topic.slug) as unknown as {
      levels: { slug: string; name: string; passThreshold?: number; questions?: unknown[] }[];
    } | null;
    if (!cfg?.levels?.length) {
      skipped.push(`translation ${topic.slug}: chưa có dữ liệu`);
      continue;
    }
    for (const lv of cfg.levels) {
      if (!lv.questions?.length) {
        skipped.push(`translation ${topic.slug}/${lv.slug}: cấp rỗng`);
        continue;
      }
      const [bandMin, bandMax] = bandFrom(LEVEL_BANDS, lv.slug);
      const rank = Number(lv.slug.replace("l", "")) || 1;
      push({
        id: `sub.translation.${topic.slug}.${lv.slug}`,
        title: `Dịch · ${topic.name} — ${lv.name}`,
        href: `/subskills/translation/${topic.slug}/${lv.slug}`,
        kind: "subskill",
        parts: m.parts,
        skill: m.skill,
        tags: m.tags,
        bandMin,
        bandMax,
        estMinutes: m.estMinutes,
        rank,
        prereq: rank > 1 ? [`sub.translation.${topic.slug}.l${rank - 1}`] : [],
        evidence: {
          source: "subskill",
          part: topicToPartKey(topic.slug),
          questionWord: lv.slug,
          minScore: lv.passThreshold ?? m.minScore,
          minExercises: 1,
        },
      });
    }
  }
}

// ── Chunking · nhánh Nghe ───────────────────────────────────────────────────
{
  const m = AREA_META.chunking;
  for (const lv of levelsOf("nghe") as unknown as {
    slug: string;
    title?: string;
    name?: string;
    passThreshold?: number;
  }[]) {
    const [bandMin, bandMax] = bandFrom(LEVEL_BANDS, lv.slug);
    const rank = Number(lv.slug.replace("l", "")) || 1;
    push({
      id: `sub.chunking.nghe.${lv.slug}`,
      title: `Chunking nghe · ${lv.title ?? lv.name ?? lv.slug}`,
      href: `/subskills/chunking/nghe/${lv.slug}`,
      kind: "subskill",
      parts: m.parts,
      skill: m.skill,
      tags: m.tags,
      bandMin,
      bandMax,
      estMinutes: m.estMinutes,
      rank,
      prereq: rank > 1 ? [`sub.chunking.nghe.l${rank - 1}`] : [],
      evidence: {
        source: "subskill",
        part: chunkPartKey("nghe"),
        questionWord: lv.slug,
        minScore: lv.passThreshold ?? m.minScore,
        minExercises: 1,
      },
    });
  }
}

// ── IPA ─────────────────────────────────────────────────────────────────────
{
  const m = AREA_META.ipa;
  for (const section of IPA_SECTIONS) {
    for (const diff of ["easy", "medium", "hard"] as const) {
      const count = ipaExerciseCount(section.key, diff);
      if (!count) {
        skipped.push(`ipa ${section.key}/${diff}: không có bài`);
        continue;
      }
      const [bandMin, bandMax] = bandFrom(DIFFICULTY_BANDS, diff);
      const diffLabel = diff === "easy" ? "Cơ bản" : diff === "medium" ? "Khá" : "Khó";
      push({
        id: `ipa.${section.key}.${diff}`,
        title: `Phát âm · ${section.label} — ${diffLabel}`,
        difficulty: { level: diff, label: diffLabel },
        href:
          diff === "easy"
            ? `/subskills/ipa/${section.key}`
            : `/subskills/ipa/${section.key}?d=${diff}`,
        kind: "ipa",
        parts: m.parts,
        skill: m.skill,
        tags: m.tags,
        bandMin,
        bandMax,
        estMinutes: m.estMinutes,
        rank: DIFFICULTY_RANK[diff],
        prereq:
          diff === "easy"
            ? []
            : diff === "medium"
              ? [`ipa.${section.key}.easy`]
              : [`ipa.${section.key}.medium`],
        evidence: {
          source: "ipa",
          section: section.key,
          difficulty: diff,
          minScore: m.minScore,
          // Không bắt làm hết cả bộ 10 bài mới tính xong — quá nặng cho một việc.
          minExercises: Math.min(3, count),
        },
      });
    }
  }
}

// ── Thẻ ngữ pháp ────────────────────────────────────────────────────────────
{
  const m = AREA_META.grammar;
  for (const topic of GRAMMAR_TOPICS as unknown as {
    id: string;
    slug: string;
    name: string;
    testSizes: number[];
  }[]) {
    topic.testSizes.forEach((_declared, idx) => {
      const testNo = idx + 1;
      // `testSizes` có thể khai nhiều đề hơn số câu thật → đề rỗng, trang trả
      // 404. Chỉ đưa vào kho đề có câu hỏi, đúng như trang sẽ dựng; số câu lấy
      // theo câu thật để điều kiện "đủ câu" của tự chấm luôn đạt được.
      const size = getTestSlice(grammarQuestions, topic.id, idx, topic.testSizes).length;
      if (size === 0) {
        skipped.push(`grammar ${topic.slug}/${testNo}: đề rỗng (chưa có câu hỏi)`);
        return;
      }
      // Đề con càng về sau càng khó → chỉ mở cho tầm điểm cao hơn.
      const bandMin = idx < 2 ? 10 : idx < 6 ? 350 : 500;
      push({
        id: `grammar.${topic.slug}.${testNo}`,
        title: `Ngữ pháp · ${topic.name} — Đề ${testNo}`,
        // Cùng nhãn trang /grammar hiện ở danh sách đề.
        difficulty: (() => {
          const level = TEST_DIFFICULTY[topic.id]?.[idx] ?? "medium";
          return { level, label: DIFFICULTY_LABEL[level] };
        })(),
        href: `/grammar/${topic.slug}/${testNo}`,
        kind: "grammar",
        parts: m.parts,
        skill: m.skill,
        tags: m.tags,
        bandMin,
        bandMax: 990,
        estMinutes: grammarMinutes(size),
        rank: testNo,
        prereq: testNo > 1 ? [`grammar.${topic.slug}.${testNo - 1}`] : [],
        evidence: {
          source: "grammar",
          topicSlug: topic.slug,
          // grammar_attempts ghi từng CÂU và không ghi số thứ tự đề, nên điều
          // kiện nói theo câu: làm đủ số câu của đề này kể từ lúc được giao.
          // (Bản đầu đếm luỹ kế cả các đề trước — sai từ khi evidence có cửa sổ
          // thời gian, vì khi đó "đề 3" đòi 55 câu làm trong đúng tuần được giao.)
          minQuestions: size,
          minAccuracy: GRAMMAR_MIN_ACCURACY,
        },
      });
    });
  }
}

// ── Luyện từng part (Part 1, Part 2 — 9 bộ CA) ──────────────────────────────
{
  for (const entry of listPracticeTests()) {
    for (const part of [1, 2] as const) {
      const count = countByPart(entry, part);
      if (!count) {
        skipped.push(`practice ${entry.slug}/part${part}: không có câu`);
        continue;
      }
      const slug = practiceAttemptSlug(entry.testNumber, part);
      push({
        id: `practice.listening.part${part}.${entry.slug}`,
        title: `Luyện Part ${part} · ${entry.title}`,
        // Trang nhận SỐ đề (/skills/listening/part1/2); `slug` chỉ là khoá lượt làm.
        href: `/skills/listening/part${part}/${entry.testNumber}`,
        kind: "part_practice",
        parts: [part as PartNumber],
        skill: "listening",
        tags: ["exam-format"],
        bandMin: 10,
        bandMax: 990,
        estMinutes: partPracticeMinutes(count),
        rank: entry.testNumber,
        prereq: [],
        evidence: {
          source: "part_practice",
          skill: "listening",
          part: part as PartNumber,
          testSlug: slug,
          minAccuracy: EXAM_STYLE_MIN_ACCURACY,
        },
      });
    }
  }
}

// ── Nói · 5 dạng câu, mỗi dạng nhiều bộ đề ─────────────────────────────────
//
// Mỗi bộ đề là một mục riêng (href có slug bộ đề). Chỉ lấy vài bộ đầu của mỗi
// dạng: lộ trình nhiều lắm giao một bài Nói/Viết mỗi tuần, nhét cả 129 bộ vào
// catalog chỉ làm kho phình to mà chẳng bao giờ dùng tới.
{
  const m = AREA_META.speaking;
  const MAX_PER_UNIT = 6;
  const units: { unit: string; label: string; tests: { slug: string }[] }[] = [
    { unit: "q1-2", label: "Đọc to đoạn văn", tests: Q12_TESTS as unknown as { slug: string }[] },
    { unit: "q3-4", label: "Mô tả tranh", tests: SPEAKING_Q34_TESTS as unknown as { slug: string }[] },
    { unit: "q5-7", label: "Trả lời câu hỏi", tests: Q57_TESTS as unknown as { slug: string }[] },
    { unit: "q8-10", label: "Trả lời theo thông tin", tests: SPEAKING_Q810_TESTS as unknown as { slug: string }[] },
    { unit: "q11", label: "Nêu ý kiến", tests: Q11_TESTS as unknown as { slug: string }[] },
  ];

  for (const u of units) {
    if (!u.tests?.length) {
      skipped.push(`speaking ${u.unit}: chưa có bộ đề`);
      continue;
    }
    u.tests.slice(0, MAX_PER_UNIT).forEach((t, idx) => {
      push({
        id: `sw.speaking.${u.unit}.${t.slug}`,
        title: `Nói · ${u.label} — ${t.slug}`,
        href: `/skills/speaking/${u.unit}/${t.slug}`,
        kind: "submission",
        parts: m.parts,
        skill: m.skill,
        tags: m.tags,
        bandMin: 10,
        bandMax: 990,
        estMinutes: m.estMinutes,
        rank: idx + 1,
        prereq: [],
        evidence: {
          source: "submission",
          skill: "speaking",
          unit: u.unit,
          testKey: t.slug,
        },
      });
    });
  }
}

// ── Viết · 3 dạng câu, KHÔNG có slug bộ đề ─────────────────────────────────
//
// Ba khu Viết đều chọn đề ngay trong trang, đường dẫn dừng ở unit. Nên mỗi unit
// chỉ có một mục, và mục đó phải `repeatable` — nếu không thì sau ba tuần là
// hết bài Viết để giao. Bằng chứng tính theo cửa sổ thời gian từ ngày giao nên
// mỗi lần giao vẫn đòi một bài mới.
{
  const m = AREA_META.writing;
  const units = [
    { unit: "q1-5", label: "Mô tả tranh bằng câu", minutes: 15 },
    { unit: "q6-7", label: "Viết email", minutes: 25 },
    { unit: "q8", label: "Viết luận", minutes: 35 },
  ];

  for (const u of units) {
    push({
      id: `sw.writing.${u.unit}`,
      title: `Viết · ${u.label}`,
      href: `/skills/writing/${u.unit}`,
      kind: "submission",
      parts: m.parts,
      skill: m.skill,
      tags: m.tags,
      bandMin: 10,
      bandMax: 990,
      estMinutes: u.minutes,
      rank: 1,
      prereq: [],
      repeatable: true,
      evidence: { source: "submission", skill: "writing", unit: u.unit },
    });
  }
}

// ── Part 7 · dạng câu hỏi (từ 2026-12-05, chỉ lộ trình mới) ───────────────
{
  const m = AREA_META.part7Questions;
  for (const l of P7Q_LESSONS) {
    if (!l.items?.length) { skipped.push(`p7q ${l.slug}: rỗng`); continue; }
    const adv = l.level === "nang-cao";
    push({
      id: `sub.p7q.${l.slug}`,
      title: `Part 7 dạng câu hỏi · ${l.title}`,
      ...(l.level === "co-ban" || l.level === "nang-cao"
        ? { difficulty: adv ? { level: "hard" as const, label: "Nâng cao" } : { level: "easy" as const, label: "Cơ bản" } }
        : {}),
      href: `/subskills/reading/part7-questions/${l.slug}`,
      kind: "subskill",
      parts: m.parts,
      skill: m.skill,
      tags: m.tags,
      bandMin: adv ? 500 : 300,
      bandMax: 990,
      estMinutes: m.estMinutes,
      rank: adv ? 2 : 1,
      prereq: adv ? [`sub.p7q.${l.type}-co-ban`].filter((id) => P7Q_LESSONS.some((x) => `sub.p7q.${x.slug}` === id)) : [],
      addedOn: NEW_AREAS_ADDED_ON,
      evidence: { source: "subskill", part: P7Q_PART, questionWord: l.slug, minScore: P7Q_PASS, minExercises: 1 },
    });
  }
}

// ── Đặt câu nhanh · chủ đề × nhánh × cấp (kho Nói/Viết) ────────────────────
{
  const m = AREA_META.sentenceSprint;
  for (const t of SPRINT_TOPICS) {
    for (const branch of ["viet", "noi"] as const) {
      for (const lv of sprintLevelsOf(branch)) {
        const rank = Number(lv.slug.replace("l", "")) || 1;
        push({
          id: `sub.sprint.${t.slug}.${branch}.${lv.slug}`,
          title: `Đặt câu nhanh · ${t.name} · ${branch === "viet" ? "Viết" : "Nói"} — ${lv.name}`,
          href: `/subskills/sentence-sprint/${t.slug}/${branch}/${lv.slug}`,
          kind: "subskill",
          parts: m.parts,
          skill: branch === "viet" ? "writing" : "speaking",
          tags: m.tags,
          bandMin: 10,
          bandMax: 990,
          estMinutes: m.estMinutes,
          rank,
          prereq: rank > 1 ? [`sub.sprint.${t.slug}.${branch}.l${rank - 1}`] : [],
          addedOn: NEW_AREAS_ADDED_ON,
          evidence: { source: "subskill", part: sprintPartKey(t.slug, branch), questionWord: lv.slug, minScore: lv.passThreshold, minExercises: 1 },
        });
      }
    }
  }
}

// ── Chunking · nhánh Nói (kho Nói/Viết) ────────────────────────────────────
{
  const m = AREA_META.chunkingSpeak;
  for (const lv of levelsOf("noi") as unknown as { slug: string; title?: string; name?: string; passThreshold?: number }[]) {
    const rank = Number(lv.slug.replace("l", "")) || 1;
    push({
      id: `sub.chunking.noi.${lv.slug}`,
      title: `Chunking nói · ${lv.title ?? lv.name ?? lv.slug}`,
      href: `/subskills/chunking/noi/${lv.slug}`,
      kind: "subskill",
      parts: m.parts,
      skill: m.skill,
      tags: m.tags,
      bandMin: 10,
      bandMax: 990,
      estMinutes: m.estMinutes,
      rank,
      prereq: rank > 1 ? [`sub.chunking.noi.l${rank - 1}`] : [],
      addedOn: NEW_AREAS_ADDED_ON,
      evidence: { source: "subskill", part: chunkPartKey("noi"), questionWord: lv.slug, minScore: lv.passThreshold ?? m.minScore, minExercises: 1 },
    });
  }
}

// ── Subskill Nói/Viết · mỗi kỹ năng × 3 cấp, bộ 1 (kho Nói/Viết) ──────────
//
// Chỉ bộ 1 của mỗi cấp: đủ để planner giao "luyện kỹ năng X" mà kho không phình.
// `finalOnly`: Writing P1 lưu cả bản ghi từng câu (item_idx ≠ null), không được tính là xong bài.
{
  const m = AREA_META.swSubskill;
  const DIFFS = ["easy", "medium", "hard"] as const;
  const VI = { easy: "Dễ", medium: "Trung bình", hard: "Khó" } as const;
  const groups: {
    key: string; label: string; route: string; skill: "speaking" | "writing"; band: [number, number];
    skills: { id: string; labelVi: string; active?: boolean }[];
    tests: (id: string) => unknown[] | undefined;
    part: (id: string, d: (typeof DIFFS)[number]) => string;
  }[] = [
    { key: "sp1", label: "Speaking P1", route: "/subskills/speaking/part1", skill: "speaking", band: [10, 990], skills: SPEAKING_SKILLS, tests: sp1Tests, part: sp1Part },
    { key: "sp2", label: "Speaking P2", route: "/subskills/speaking/part2", skill: "speaking", band: [10, 990], skills: SPEAKING_P2_SKILLS, tests: getPart2SkillTests, part: dbPart2 },
    { key: "sp4", label: "Speaking P4", route: "/subskills/speaking/part4", skill: "speaking", band: [300, 990], skills: SPEAKING_P4_SKILLS, tests: getPart4SkillTests, part: dbPart4 },
    { key: "wp1", label: "Writing P1", route: "/subskills/writing/part1", skill: "writing", band: [10, 990], skills: WRITING_P1_SKILLS, tests: wp1Tests, part: dbPartW1 },
    { key: "wp2", label: "Writing P2", route: "/subskills/writing/part2", skill: "writing", band: [300, 990], skills: WRITING_P2_SKILLS, tests: getSkillTestsP2, part: dbPartW2 },
    { key: "wp3", label: "Writing P3", route: "/subskills/writing/part3", skill: "writing", band: [400, 990], skills: WRITING_P3_SKILLS, tests: getSkillTestsP3, part: dbPartW3 },
  ];
  for (const g of groups) {
    for (const sk of g.skills) {
      if (sk.active === false || !g.tests(sk.id)?.length) { skipped.push(`${g.key} ${sk.id}: chưa có bộ`); continue; }
      DIFFS.forEach((d, i) => {
        push({
          id: `sub.${g.key}.${sk.id}.${d}`,
          title: `${g.label} · ${sk.labelVi} — ${VI[d]}`,
          difficulty: { level: d, label: VI[d] },
          href: `${g.route}/${sk.id}`,
          kind: "subskill",
          parts: m.parts,
          skill: g.skill,
          tags: m.tags,
          bandMin: g.band[0],
          bandMax: g.band[1],
          estMinutes: m.estMinutes,
          rank: i + 1,
          prereq: i ? [`sub.${g.key}.${sk.id}.${DIFFS[i - 1]}`] : [],
          addedOn: NEW_AREAS_ADDED_ON,
          evidence: { source: "subskill", part: g.part(sk.id, d), questionWord: "1", minScore: m.minScore, minExercises: 1, finalOnly: true },
        });
      });
    }
  }
}

// ── Shadow · đọc theo audio sau dictation, một mục mỗi Part 1–4 ────────────
//
// `repeatable`: học viên tự chọn bài dictation trong trang danh sách, catalog
// chỉ có một mục mỗi part. Cửa sổ bằng chứng tính từ ngày giao nên mỗi lần giao
// vẫn đòi câu shadow MỚI trong khoảng đó.
{
  const m = AREA_META.shadow;
  for (const part of [1, 2, 3, 4] as const) {
    push({
      id: `shadow.part${part}`,
      title: `Shadow ${SHADOW_TASK_SENTENCES} câu Part ${part}`,
      href: `/practice/part-${part}`,
      kind: "shadow",
      parts: [part],
      skill: m.skill,
      tags: m.tags,
      bandMin: 10,
      bandMax: 990,
      estMinutes: m.estMinutes,
      rank: 1,
      prereq: [],
      repeatable: true,
      evidence: { source: "shadow", part, minSentences: SHADOW_TASK_SENTENCES },
    });
  }
}

// ── Full test · mốc kiểm tra ────────────────────────────────────────────────
{
  const m = AREA_META.fullTest;
  for (const exam of EXAM_SETS) {
    if (!exam.available) continue;
    for (const test of listTests(exam.slug) as unknown as {
      slug: string;
      title: string;
      testNumber: number;
      locked?: boolean;
      missingAnswers?: unknown[];
    }[]) {
      if (test.missingAnswers?.length) {
        skipped.push(`fulltest ${test.slug}: thiếu đáp án`);
        continue;
      }
      // Đề khoá thì trang trả 404 cho mọi người — không đưa vào kho.
      if (test.locked) {
        skipped.push(`fulltest ${test.slug}: đề đang khoá`);
        continue;
      }
      // Đề đầu vào KHÔNG được giao lại làm mốc kiểm tra: học viên nhớ đáp án thì
      // điểm tháng sau tăng ảo và cả lộ trình đi sai hướng.
      if (exam.slug === BASELINE_EXAM_SLUG && test.slug === BASELINE_TEST_SLUG) {
        skipped.push(`fulltest ${test.slug}: là đề đầu vào, giữ riêng`);
        continue;
      }
      push({
        id: `fulltest.${exam.slug}.${test.slug}`,
        title: `Thi thử · ${test.title}`,
        // Trang nhận SỐ đề (/skills/full-tests/est-2026/2); `test.slug` chỉ là
        // khoá lượt làm (evidence.testSlug).
        href: `/skills/full-tests/${exam.slug}/${test.testNumber}`,
        kind: "full_test",
        parts: m.parts,
        skill: m.skill,
        tags: m.tags,
        bandMin: 10,
        bandMax: 990,
        estMinutes: m.estMinutes,
        rank: test.testNumber,
        prereq: [],
        evidence: {
          source: "full_test",
          examSlug: exam.slug,
          testSlug: test.slug,
        },
      });
    }
  }
}


items.sort((a, b) => a.id.localeCompare(b.id));
return { items, skipped };
}
