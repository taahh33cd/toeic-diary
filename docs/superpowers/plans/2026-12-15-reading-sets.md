# Reading Sets (Đợt 2) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Thêm thi thử theo set có bấm giờ vào /reading-practice.

**Architecture:** Logic thuần `lib/reading/sets.ts` (chọn bài, kiểm set, chấm). Route `/reading-practice/set/[level]` (server: chọn/kiểm `ids`, nạp bài) → `SetClient` (client: đồng hồ chung, chuyển bài, tự nộp, kết quả). API `POST /api/reading/set-attempt` chấm và ghi trong 1 transaction. Khung bài đọc / câu hỏi tách ra `components/reading/practice/` dùng chung với `PracticeClient`.

**Tech Stack:** Next.js App Router, Prisma, Supabase (DDL qua MCP), tsx + node:assert.

**Spec:** `docs/superpowers/specs/2026-12-15-reading-sets-design.md`

## Global Constraints

- `LEVELS`: `warmup` {single:3} "Khởi động"; `half` {single:5,double:1,triple:1} "Nửa Part 7"; `full` {single:10,double:2,triple:3} "Trọn Part 7". Giờ = số câu × 60s.
- Thứ tự set: single → double → triple.
- Hết giờ: tự nộp, `timedOut = true`. Câu bỏ trống tính sai trong điểm set.
- Chỉ bài có ≥ 1 câu trả lời mới ghi `reading_attempts`.
- Server chấm; payload client chỉ gồm đáp án + giây.

## Review Focus

- `ids` trong URL bị sửa tay (lặp, sai loại, thiếu, id lạ) → server chọn set mới, không crash → test `validate`.
- Kho thiếu bài chưa làm → lấy thêm bài đã làm, set vẫn đủ cỡ → test `pick-fallback`.
- Kho thiếu hẳn bài của một loại → set nhỏ hơn nhưng vẫn hợp lệ → test `pick-short`.
- Nộp khi chưa trả lời câu nào (hết giờ) → set vẫn được ghi, không có dòng reading_attempts → test `grade-empty`.
- Tải lại trang giữa chừng → giữ đáp án + giờ (kiểm tay ở Task 5).

---

### Task 1: Logic set thuần

**Files:** Create `lib/reading/sets.ts`; Test `scripts/reading-practice/check-sets.ts`

**Produces:**
- `type SetLevel = "warmup" | "half" | "full"`; `LEVELS: Record<SetLevel, { label: string; desc: string; counts: Record<PassageType, number> }>`; `isSetLevel(x: string): x is SetLevel`
- `pickSet(level, pool: { id; type; questionCount }[], doneIds: Set<string>, rand?: () => number): string[]`
- `validateSet(level, ids: string[], pool): boolean` — đúng số lượng từng loại, không lặp, id có trong kho, đúng thứ tự loại.
- `gradeSet(passages: { id; questions: { correct: string }[] }[], answers: Record<string, Record<string, string>>): { perPassage: { passageId; correct; total; answered; score }[]; correct; total }`

- [ ] Test: `pick-prefers-new` (đủ bài mới → không lấy bài đã làm), `pick-order`, `pick-fallback`, `pick-short`, `validate` (đúng / lặp / sai loại / id lạ / sai thứ tự), `grade` (điểm từng bài, tổng), `grade-empty`.
- [ ] Chạy fail → viết → chạy pass → commit.

### Task 2: Tách khung dùng chung

**Files:** Create `components/reading/practice/shared.tsx`; Modify `app/reading-practice/[type]/[id]/PracticeClient.tsx`

**Produces:** `PassageTexts({ texts, fontSize })`, `QuestionCard({ q, index, selected, submitted, active, onSelect, vocab })`, `questionVocab(q, label, index): SaveItemInput[]`, `renderExplanation`, `formatClock`, `navBtnStyle`, `fontBtnStyle`, `SECONDS_PER_QUESTION`, type `PracticeQuestion`, `PracticePassage`, `passageTitle`, `TYPE_LABEL`.

- [ ] Di chuyển nguyên văn (không đổi style), PracticeClient dùng lại.
- [ ] Kiểm: tsc sạch; mở 1 bài lẻ, làm + nộp, giải thích và nút lưu từ hiện như cũ.
- [ ] Commit.

### Task 3: Bảng + API

**Files:** Create `prisma/manual-migrations/031_reading_set_attempts.sql`; Modify `prisma/schema.prisma` (model `ReadingSetAttempt`, quan hệ Profile); Create `app/api/reading/set-attempt/route.ts`

- [ ] Áp migration qua Supabase MCP `apply_migration`; `prisma generate`.
- [ ] Route: auth → `isSetLevel` + `validateSet` (400 nếu sai) → nạp câu → `gradeSet` → transaction: `readingAttempt.createMany` (bài answered > 0) + `readingSetAttempt.create` → trả `{ perPassage, correct, total }`.
- [ ] Commit.

### Task 4: Màn set

**Files:** Create `app/reading-practice/set/[level]/page.tsx`, `app/reading-practice/set/[level]/SetClient.tsx`

- [ ] Page: level sai → notFound; `ids` hợp lệ → nạp bài theo thứ tự; không → `pickSet` + redirect.
- [ ] SetClient: header (mức, thanh bài 1…N có chấm đã làm, đồng hồ đếm ngược đỏ khi < 60s, tạm dừng, cỡ chữ, Nộp có xác nhận nếu còn câu trống), split view dùng `PassageTexts`/`QuestionCard`, nút Bài trước/Bài sau ở footer; localStorage `reading-set:<level>:<ids>` + con trỏ `reading-set:current:<level>`; tự nộp khi hết giờ.
- [ ] Kết quả: như spec; xem lại dùng lại split view với `submitted`.
- [ ] Commit.

### Task 5: Dashboard + kiểm tra + deploy

**Files:** Create `components/reading/SetsBand.tsx` (client, đọc localStorage cho "Làm tiếp"); Modify `app/reading-practice/page.tsx`

- [ ] Page truy vấn `readingSetAttempt` của user, tính best (correct/total cao nhất, hoà thì giờ ít hơn) + số lần theo mức.
- [ ] Kiểm local bằng TEST: tạo set Khởi động, chọn vài đáp án, tải lại (giữ nguyên), nộp, xem kết quả + xem lại, dashboard cập nhật; set giờ cực ngắn bằng cách chỉnh localStorage để thử tự nộp; mobile 375px.
- [ ] `npm run build`, commit, push, kiểm production.
