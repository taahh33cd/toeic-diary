/**
 * 5 bài chép chính tả mẫu mở công khai (không cần đăng nhập), chủ web chọn
 * giới hạn 5 bài (12/2026). Lấy từ đề EST 2026 Test 1, bài được làm nhiều nhất.
 * Trang: app/chep-chinh-ta-toeic/[mau]/page.tsx — chế độ khách (không lưu
 * tiến độ, không có Level 4 AI), xem components/practice/guest.ts.
 */
export type DictationSample = {
  slug: string;
  lessonId: string;
  part: 1 | 2 | 3 | 4;
  /** Tên ngắn cho danh sách, breadcrumb */
  label: string;
};

export const DICTATION_SAMPLES: DictationSample[] = [
  { slug: "part-1-cau-1", lessonId: "d6e1e815-ba86-4367-ae80-43109daa1dca", part: 1, label: "Part 1 · Câu 1" },
  { slug: "part-1-cau-2", lessonId: "30e22641-6cc5-4002-979b-59bbd3613692", part: 1, label: "Part 1 · Câu 2" },
  { slug: "part-2-cau-7", lessonId: "a04522d2-2168-4b98-81a0-8e542005f4a3", part: 2, label: "Part 2 · Câu 7" },
  { slug: "part-3-cau-32-34", lessonId: "aaefb956-d491-4d36-99cd-b5c5cd553875", part: 3, label: "Part 3 · Câu 32–34" },
  { slug: "part-4-cau-71-73", lessonId: "b0397bf7-a0ae-4ddb-b663-9e8435a2daf4", part: 4, label: "Part 4 · Câu 71–73" },
];

export const SAMPLE_BASE = "/chep-chinh-ta-toeic";
export const samplePath = (slug: string) => `${SAMPLE_BASE}/${slug}`;
export const SAMPLE_PATHS: readonly string[] = DICTATION_SAMPLES.map((s) => samplePath(s.slug));
