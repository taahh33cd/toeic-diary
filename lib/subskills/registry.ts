/**
 * lib/subskills/registry.ts — nguồn duy nhất khai mọi subskill.
 *
 * Hub /subskills, dashboard kỹ năng yếu và trang GV đều đọc từ đây.
 * Thêm subskill mới = thêm một mục vào SUBSKILLS (kèm `routes`), tự vào hub và gợi ý.
 * Route trong app/subskills/ mà không mục nào phủ → `npm run build` fail
 * (scripts/subskills/check-registry.ts chạy ở prebuild).
 */

/** Part TOEIC: 1–7 là L&R, "S" Speaking, "W" Writing. */
export type SubskillPart = 1 | 2 | 3 | 4 | 5 | 6 | 7 | "S" | "W";

export type SymptomId =
  | "nghe-nham-am"
  | "p2-bat-y"
  | "p34-troi"
  | "ngu-phap"
  | "doc-cham"
  | "p7-tim-dap-an"
  | "khong-bat-ra-cau"
  | "noi-ngac-ngu"
  | "trien-khai-y";

/** 4 nhóm kỹ năng — dùng để tô màu và lọc tab (màu ở --skill-* trong globals.css). */
export type SkillFamily = "listening" | "reading" | "speaking" | "writing";

export const FAMILIES: { id: SkillFamily; label: string; labelVi: string }[] = [
  { id: "listening", label: "Listening", labelVi: "Nghe" },
  { id: "reading", label: "Reading", labelVi: "Đọc" },
  { id: "speaking", label: "Speaking", labelVi: "Nói" },
  { id: "writing", label: "Writing", labelVi: "Viết" },
];

export type Symptom = { id: SymptomId; label: string; hint: string; families: SkillFamily[] };

/** 9 nhóm triệu chứng — thứ tự hiển thị trên hub. */
export const SYMPTOMS: Symptom[] = [
  { id: "nghe-nham-am", label: "Nghe nhầm âm, từ quen mà nghe không ra", hint: "Part 1–4", families: ["listening"] },
  { id: "p2-bat-y", label: "Nghe được từ nhưng không bắt được ý câu hỏi", hint: "Part 2", families: ["listening"] },
  { id: "p34-troi", label: "Hội thoại, bài nói dài bị trôi", hint: "Part 3–4", families: ["listening"] },
  { id: "ngu-phap", label: "Sai ngữ pháp, thì, từ nối", hint: "Part 5–6", families: ["reading"] },
  { id: "doc-cham", label: "Đọc chậm, câu dài hiểu sai", hint: "Part 6–7", families: ["reading"] },
  { id: "p7-tim-dap-an", label: "Part 7 không biết tìm đáp án ở đâu", hint: "Part 7", families: ["reading"] },
  { id: "khong-bat-ra-cau", label: "Có từ mà không bật ra được câu", hint: "Speaking & Writing", families: ["speaking", "writing"] },
  { id: "noi-ngac-ngu", label: "Nói ngắc ngứ, sai âm, sai nhịp", hint: "Speaking Q1–2", families: ["speaking"] },
  { id: "trien-khai-y", label: "Không biết triển khai ý", hint: "Speaking Q3–11 · Writing", families: ["speaking", "writing"] },
];

export type Subskill = {
  id: string;
  title: string;
  /** Trang vào bài (hub link tới đây). */
  href: string;
  /** Tiền tố route thuộc subskill này — check-registry dùng để phủ mọi page. */
  routes: string[];
  /**
   * Tiền tố khoá `subskill_attempts.part` của subskill này ("ipa" = bảng ipa_attempts).
   * Dashboard dùng để biết học viên đã luyện tới đâu.
   */
  attempts: string[];
  parts: SubskillPart[];
  /** Dải điểm L&R phù hợp (S&W: dải điểm tổng L&R tương ứng trình độ). */
  bandMin: number;
  bandMax: number;
  symptoms: SymptomId[];
  /** Tác dụng — một câu, nói với học viên. */
  benefit: string;
};

export const SUBSKILLS: Subskill[] = [
  {
    id: "ipa", title: "IPA / Phát âm", href: "/subskills/ipa", routes: ["/subskills/ipa"], attempts: ["ipa"],
    parts: [1, 2, "S"], bandMin: 10, bandMax: 990, symptoms: ["nghe-nham-am", "noi-ngac-ngu"],
    benefit: "Nhận ra từng âm khi nghe và phát âm đúng khi đọc to.",
  },
  {
    id: "chunking-nghe", title: "Chunking · Nghe", href: "/subskills/chunking/nghe/l1", routes: ["/subskills/chunking"], attempts: ["chunking-nghe"],
    parts: [3, 4], bandMin: 10, bandMax: 990, symptoms: ["nghe-nham-am", "p34-troi"],
    benefit: "Bám theo cụm nghĩa thay vì từng từ, đỡ bị trôi khi nghe câu dài.",
  },
  {
    id: "chunking-noi", title: "Chunking · Nói", href: "/subskills/chunking/noi/l1", routes: ["/subskills/chunking"], attempts: ["chunking-noi"],
    parts: ["S"], bandMin: 10, bandMax: 990, symptoms: ["noi-ngac-ngu"],
    benefit: "Ngắt nghỉ đúng cụm khi đọc to, nghe tự nhiên hơn.",
  },
  {
    id: "part2", title: "Part 2 theo loại câu hỏi", href: "/subskills/listening/part2",
    routes: ["/subskills/listening/part2", "/subskills/part2"], attempts: ["part2"],
    parts: [2], bandMin: 10, bandMax: 990, symptoms: ["p2-bat-y"],
    benefit: "Bắt từ để hỏi đầu câu và né các bẫy lặp từ, sai loại câu hỏi.",
  },
  {
    id: "part3", title: "Part 3 & 4 · Drill + nghe sâu", href: "/subskills/listening/part3", routes: ["/subskills/listening/part3"], attempts: ["part3-"],
    parts: [3, 4], bandMin: 10, bandMax: 990, symptoms: ["p34-troi"],
    benefit: "Đọc trước câu hỏi, bắt tín hiệu và paraphrase trong hội thoại dài.",
  },
  {
    id: "part5-tense", title: "Part 5 · Thì", href: "/subskills/reading/part5", routes: ["/subskills/reading/part5"], attempts: ["r5-"],
    parts: [5, 6], bandMin: 10, bandMax: 990, symptoms: ["ngu-phap"],
    benefit: "Nhận dấu hiệu thời gian và chọn đúng thì trong vài giây.",
  },
  {
    id: "connectors", title: "Từ nối", href: "/subskills/reading/connectors", routes: ["/subskills/reading/connectors"], attempts: ["conn-"],
    parts: [5, 6, 7], bandMin: 10, bandMax: 990, symptoms: ["ngu-phap", "doc-cham"],
    benefit: "Chọn đúng từ nối theo quan hệ ý: nguyên nhân, tương phản, điều kiện…",
  },
  {
    id: "verbs", title: "Động từ bất quy tắc", href: "/subskills/verbs", routes: ["/subskills/verbs"], attempts: ["verb-"],
    parts: [5], bandMin: 10, bandMax: 990, symptoms: ["ngu-phap"],
    benefit: "Thuộc V2/V3 theo quy luật, hết sai dạng động từ ở Part 5.",
  },
  {
    id: "translation", title: "Dịch Anh–Việt", href: "/subskills/translation", routes: ["/subskills/translation"], attempts: ["tr-"],
    parts: [6, 7], bandMin: 10, bandMax: 990, symptoms: ["doc-cham"],
    benefit: "Hiểu đúng câu dài: chủ ngữ thật, mệnh đề phụ, cụm danh từ.",
  },
  {
    id: "part7-read", title: "Part 7 · Đọc & dịch", href: "/subskills/reading/part7", routes: ["/subskills/reading/part7"], attempts: [],
    parts: [7], bandMin: 300, bandMax: 990, symptoms: ["doc-cham", "p7-tim-dap-an"],
    benefit: "Đọc trọn một bài Part 7 và kiểm tra mình hiểu đúng tới đâu.",
  },
  {
    id: "part7-questions", title: "Part 7 · Dạng câu hỏi", href: "/subskills/reading/part7-questions",
    routes: ["/subskills/reading/part7-questions"], attempts: ["p7q"],
    parts: [7], bandMin: 300, bandMax: 990, symptoms: ["p7-tim-dap-an"],
    benefit: "Biết mỗi dạng câu hỏi cần quét chỗ nào trong bài.",
  },
  {
    id: "sentence-sprint", title: "Đặt câu nhanh", href: "/subskills/sentence-sprint", routes: ["/subskills/sentence-sprint"], attempts: ["ss-"],
    parts: ["S", "W"], bandMin: 10, bandMax: 990, symptoms: ["khong-bat-ra-cau"],
    benefit: "Cho sẵn từ, dựng câu trong thời gian đếm ngược — gõ hoặc nói.",
  },
  {
    id: "speaking-p1", title: "Speaking Part 1 · Đọc to", href: "/subskills/speaking/part1", routes: ["/subskills/speaking/part1"], attempts: ["sp1-"],
    parts: ["S"], bandMin: 10, bandMax: 990, symptoms: ["noi-ngac-ngu"],
    benefit: "Phát âm, nối âm, trọng âm, ngữ điệu và ngắt nghỉ khi đọc đoạn văn.",
  },
  {
    id: "speaking-p2", title: "Speaking Part 2 · Mô tả ảnh", href: "/subskills/speaking/part2", routes: ["/subskills/speaking/part2"], attempts: ["sp2-"],
    parts: ["S"], bandMin: 10, bandMax: 990, symptoms: ["trien-khai-y"],
    benefit: "Mô tả ảnh theo khung: bối cảnh → người → vật → cảm nhận.",
  },
  {
    id: "speaking-p4", title: "Speaking Part 4 · Bảng thông tin", href: "/subskills/speaking/part4", routes: ["/subskills/speaking/part4"], attempts: ["sp4-"],
    parts: ["S"], bandMin: 300, bandMax: 990, symptoms: ["trien-khai-y"],
    benefit: "Tìm nhanh thông tin trên lịch trình và trả lời đủ ý.",
  },
  {
    id: "writing-p1", title: "Writing Part 1 · Câu tả ảnh", href: "/subskills/writing/part1", routes: ["/subskills/writing/part1"], attempts: ["wp1-"],
    parts: ["W"], bandMin: 10, bandMax: 990, symptoms: ["khong-bat-ra-cau", "trien-khai-y"],
    benefit: "Viết một câu đúng ngữ pháp với hai từ cho sẵn.",
  },
  {
    id: "writing-p2", title: "Writing Part 2 · E-mail", href: "/subskills/writing/part2", routes: ["/subskills/writing/part2"], attempts: ["wp2-"],
    parts: ["W"], bandMin: 300, bandMax: 990, symptoms: ["trien-khai-y"],
    benefit: "Trả lời e-mail đủ các yêu cầu, đúng giọng văn.",
  },
  {
    id: "writing-p3", title: "Writing Part 3 · Bài luận", href: "/subskills/writing/part3", routes: ["/subskills/writing/part3"], attempts: ["wp3-"],
    parts: ["W"], bandMin: 400, bandMax: 990, symptoms: ["trien-khai-y"],
    benefit: "Lập dàn ý, viết câu chủ đề và ví dụ cho bài luận 300 từ.",
  },
];

/** Trang điều hướng (không phải bài luyện) — check-registry bỏ qua. */
export const NAV_ROUTES = [
  "/subskills",
  "/subskills/progress",
  "/subskills/listening",
  "/subskills/reading",
  "/subskills/speaking",
  "/subskills/writing",
];

export function subskillsBySymptom(id: SymptomId): Subskill[] {
  return SUBSKILLS.filter((s) => s.symptoms.includes(id));
}

export function getSubskill(id: string): Subskill | undefined {
  return SUBSKILLS.find((s) => s.id === id);
}

/** subskill_attempts.part → id subskill (null nếu không thuộc subskill nào). */
export function subskillOfAttempt(part: string): string | null {
  for (const s of SUBSKILLS)
    if (s.attempts.some((pre) => part === pre || part.startsWith(pre.endsWith("-") ? pre : pre + "-")))
      return s.id;
  return null;
}

/** Kỹ năng chính của một subskill: part đầu tiên quyết định (1–4 Nghe, 5–7 Đọc, S, W). */
export function familyOf(parts: SubskillPart[]): SkillFamily {
  const p = parts[0];
  if (p === "S") return "speaking";
  if (p === "W") return "writing";
  return p <= 4 ? "listening" : "reading";
}

export function familyLabel(f: SkillFamily): string {
  return FAMILIES.find((x) => x.id === f)!.label;
}

export function partLabel(p: SubskillPart): string {
  return p === "S" ? "Speaking" : p === "W" ? "Writing" : `Part ${p}`;
}

/** "Part 5, 6" / "Speaking" — gộp part L&R liền nhau cho gọn. */
export function partsLabel(parts: SubskillPart[]): string {
  const lr = parts.filter((p): p is Exclude<SubskillPart, "S" | "W"> => typeof p === "number");
  const out: string[] = [];
  if (lr.length) out.push(`Part ${lr.join(", ")}`);
  if (parts.includes("S")) out.push("Speaking");
  if (parts.includes("W")) out.push("Writing");
  return out.join(" · ");
}

export function bandLabel(s: Pick<Subskill, "bandMin" | "bandMax">): string {
  if (s.bandMin <= 10 && s.bandMax >= 990) return "Mọi trình độ";
  if (s.bandMin <= 10) return `Dưới ${s.bandMax}`;
  if (s.bandMax >= 990) return `${s.bandMin}+`;
  return `${s.bandMin}–${s.bandMax}`;
}
