# Dashboard + Progress khu Luyện đề, gỡ Nhật ký lỗi/Paraphrase — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Gỡ 2 trang Nhật ký lỗi/Paraphrase (học viên + giáo viên), rồi cho `/skills` dashboard Overview + tab Progress đồng bộ với các khu khác.

**Architecture:** Một hàm thuần `buildSkillsDashboard()` (test bằng `node --test`) nhận dữ liệu đã nạp và danh mục đề, trả mọi con số cho cả 2 trang. Một file server nạp Prisma song song, nuốt lỗi từng truy vấn. Trang render ở server; phần động (CountUp, tooltip) là client nhỏ. Biểu đồ SVG tay.

**Tech Stack:** Next.js App Router (đọc `node_modules/next/dist/docs/` khi cần API), Prisma, TypeScript, `node --test` (strip-types).

**Spec:** `docs/superpowers/specs/2026-12-17-skills-dashboard-design.md`

## Global Constraints

- UI ít chữ: chỉ nhãn ngắn + số theo mockup "mức giữa"; chi tiết vào `title`/tooltip.
- Không thêm thư viện; không xoá dữ liệu Firebase.
- Màu từ biến CSS, có dark mode; màu khu chàm qua biến dưới `.theme-skills`.
- Hiệu ứng tắt khi `prefers-reduced-motion`.
- Lỗi DB không được làm sập trang.
- Deploy: push thẳng `main` (AGENTS.md), kiểm live với tài khoản `TEST`.

## Review Focus

1. HV mới, không có lượt nào → mọi thẻ hiện trạng thái trống có nút bắt đầu, không NaN/“0%” giả. (test `empty input` ở Task 4)
2. Lượt full làm thiếu part (total null, partScores một phần) → không vào biểu đồ điểm, vẫn góp vào Part. (test ở Task 4)
3. Lượt part đang dở (correct/gradable null) → không tính vào % đúng, chỉ vào `resume`. (test ở Task 4)
4. Lượt có `testSlug` không còn trong danh mục → không làm vỡ đếm đề, vẫn hiện ở "Gần đây". (test ở Task 4)
5. Ngày theo giờ VN: lượt 23:30 VN không bị đếm sang ngày khác ở heatmap/ngày luyện. (test ở Task 4)

---

### Task 1: Gỡ Nhật ký lỗi/Paraphrase phía học viên

**Files:** Modify `lib/journal/chapters.ts`, `app/(student)/journal/scores/page.tsx`, `app/(student)/journal/scores/_scores-client.tsx`

- [ ] Bỏ 2 mục `?tab=errorlog`, `?tab=paraphrase` trong `chapters.ts`.
- [ ] `page.tsx`: nếu `tab === "errorlog" || tab === "paraphrase"` → `redirect("/journal/scores")` cho mọi HV; bỏ biến `needAttempts` (luôn nạp).
- [ ] `_scores-client.tsx`: xoá `AddSessionForm`, `SessionCard`, `AggChart`, `DashboardTab`, `LogTab`, `AddParaphraseForm`, `ParaFlashcardModal`, `ParaphraseCard`, `ParaphraseTab`, khối render `mainTab === "errorlog" | "paraphrase"`, state/memo liên quan; rồi xoá hằng/hàm/import chỉ chúng dùng (`LS_TYPES`, `RD_TYPES`, `PARA_SRS`, `isParaDue`, `Counter`, `TabBtn`, helper Firebase errorLog/paraphrase…) — để `tsc` + eslint no-unused chỉ đường.
- [ ] Verify: `npx tsc --noEmit` sạch; `npx eslint "app/(student)/journal/scores"` sạch.
- [ ] Commit.

### Task 2: Gỡ phía giáo viên + dọn helper

**Files:** Modify `app/(teacher)/admin/students/[code]/page.tsx`, `lib/homework/suggest.ts`, `app/api/admin/homework/suggest/route.ts`, `lib/vocab/from-content.ts`, `components/vocab/FromContentPicker.tsx`, `app/api/flashcards/ai/from-content/route.ts`, `lib/firebase/helpers.ts`, `lib/firebase/types.ts`

- [ ] Admin: xoá `ErrorLogSection`, tab `"errors"` khỏi `TabKey`, danh sách tab và parse `?tab=` (giá trị cũ `errors` rơi về `"scores"`).
- [ ] `suggest.ts`: xoá nguồn 4, `ERROR_MAP`, tham số `errorLog` của `suggestForStudent`, dòng chú thích số 4; route bỏ `errorLog` khỏi type và lời gọi.
- [ ] From-content: bỏ `"error-log"` khỏi `ContentSource` (cả 2 file), `NGUON`, mục picker và 2 nhánh RTDB trong `from-content.ts`.
- [ ] Xoá helper `addErrorLog…/paraphrase…` trong `helpers.ts` không còn ai import; giữ type `ErrorLogEntry`/`ParaphraseEntry` nếu `Student` vẫn khai báo field (dữ liệu vẫn còn).
- [ ] Verify: `npx tsc --noEmit`, `npm test`, `npx eslint` các file đã sửa.
- [ ] Commit.

### Task 3: Deploy Phần 1

- [ ] `git push origin main`; theo dõi deployment Vercel tới READY.
- [ ] Live với `TEST`: `/journal/scores?tab=errorlog` và `?tab=paraphrase` về Kết quả, menu chương Tiến độ không còn 2 mục.

### Task 4: Header tabs + `buildSkillsDashboard`

**Files:** Modify `components/layout/header-zones.ts`, `components/layout/header-zones.test.ts`, `package.json` (script test); Create `lib/skills/dashboard.ts`, `lib/skills/dashboard.test.ts`

**Interfaces — Produces:**
```ts
// header-zones.ts: zone /skills tabs = Overview(/skills, match ["/skills"]) + Progress(/skills/progress, match ["/skills/progress"])
// activeZoneTab: chọn tab có match dài nhất khớp pathname.

export type RunStatus = "in_progress" | "done";
export interface PartRun { skill: "listening" | "reading"; part: number; testSlug: string; title: string; href: string;
  status: RunStatus; correct: number | null; gradable: number | null; answered: number; at: Date }
export interface FullRun { examSlug: string; testNumber: number | null; title: string; href: string; status: RunStatus;
  correct: number | null; gradable: number | null; total: number | null; listening: number | null; reading: number | null;
  partScores: { part: number; correct: number; gradable: number }[] | null; parts: number[]; answered: number; at: Date }
export interface SwSub { skill: "speaking" | "writing"; unit: string; testKey: string; title: string;
  status: "draft" | "submitted" | "graded"; band: number | null; at: Date }
export interface SkillsCatalog {
  listening: Record<1 | 2 | 3 | 4, { slug: string; href: string; questions: number }[]>;
  fullSets: { slug: string; title: string; tests: number }[];
  sw: { speaking: Record<string, number>; writing: Record<string, number> }; // unit → số bộ đề (writing q1-5 = số câu)
}
export interface SkillsInput { parts: PartRun[]; fulls: FullRun[]; subs: SwSub[];
  q15Best: Record<string, number>; catalog: SkillsCatalog; now: Date }
export function buildSkillsDashboard(i: SkillsInput): SkillsDashboard
// SkillsDashboard = { kpi, resume, suggest, parts, skills, full, trend, progressKpi, heatmap, sw, recent } — xem spec mục "Dữ liệu".
```
Quy ước số: % làm tròn số nguyên; `null` = không có dữ liệu (UI hiện "–"). `PART_Q = {1:6,2:25,3:39,4:30,5:30,6:16,7:54}` cho tổng câu lượt full dở. Part yếu: `pct30 < 65` và `n ≥ 10`. Ngày: `vnDay` từ `lib/reading/dashboard`.

- [ ] Test `header-zones`: `/skills/progress` → tab `/skills/progress`; `/skills/listening` → `/skills`; Dictation cũ không đổi.
- [ ] Viết `dashboard.test.ts` (fixtures nhỏ), các ca:
  - `empty input`: `kpi.latestFull === null`, `kpi.submitted === 0`, `resume === null`, `suggest === null`, mọi `parts[p].pct30 === null`, `full[0].next.n === 1`, `trend.length === 0`.
  - resume chọn lượt `in_progress` mới nhất; part dở: `total` = `questions` của đề trong catalog; full dở parts [1..7] → total 200.
  - % Part gộp part-run (P1-4) + `partScores` full; lượt dở không tính; `delta = pct30 - pctPrev30`.
  - full thiếu part (total null) không vào `trend`, vẫn góp `parts`.
  - `skills.listening.done` = số slug khác nhau đã nộp có trong catalog; slug lạ không tính nhưng vẫn ở `recent`.
  - `skills.reading` lấy từ `partScores` P5–7; `skills.writing.pending` đếm `submitted`; band TB bài `graded`.
  - `suggest` = Part yếu nhất (P1–4 → href đề chưa làm đầu tiên của part; P5–7 → đề full kế tiếp).
  - `heatmap` 84 ô; lượt `2026-12-16T16:30:00Z` (23:30 VN) rơi vào ngày `2026-12-16`.
  - `full[s].tests[n].best` = total cao nhất; `next` = đề dở, không thì số nhỏ nhất chưa làm.
- [ ] Run `node --test lib/skills/dashboard.test.ts` → FAIL (chưa có module).
- [ ] Implement `lib/skills/dashboard.ts`; thêm 2 file test vào script `test`.
- [ ] `npm test` PASS; commit.

### Task 5: Nạp dữ liệu + trang Overview

**Files:** Create `lib/skills/dashboard-server.ts`, `components/skills/SkillsDashboard.tsx`; Modify `app/skills/page.tsx`, `app/skills/layout.tsx`, `app/globals.css`

**Interfaces — Consumes:** Task 4. **Produces:** `loadSkillsDashboard(userId: string): Promise<SkillsDashboard>`; component `SkillsOverview({ d, displayName })`, các thẻ con export để Progress dùng lại (`Kpis`, `PartBars`).

- [ ] `dashboard-server.ts`: Promise.all các truy vấn (`partPracticeAttempt`, `fullTestAttempt` kèm `partScores` + `config.parts`, `skillSubmission`, `subskillAttempt` Q15), mỗi truy vấn `.catch(() => [])`; map sang `PartRun/FullRun/SwSub` (tái dùng `parsePracticeAttemptSlug`, `practiceTestTitle`, `fullTestNumber`, `shortTestTitle`); dựng `SkillsCatalog` từ `listPracticeTests`, `PART_SETS`, `EXAM_SETS.filter(available)`+`listTests`, và độ dài `Q12_TESTS`, `SPEAKING_Q34_TESTS`, `Q57_TESTS`, `SPEAKING_Q810_TESTS`, `Q11_TESTS`, `WRITING_Q1_5`, `Q67_TESTS`, `Q8_PROMPTS`.
- [ ] Layout `/skills`: thêm class `theme-skills` + biến `--skills-accent` (sáng `#4f46e5`, tối `#818cf8`) và `--skills-accent-soft`; trong `globals.css` mở rộng selector `.theme-reading .rd-in/.rd-bar/.rd-col/.rd-tile` + reduced-motion sang `.theme-skills`.
- [ ] Overview theo mockup "mức giữa": hero (chào + 3 KPI `CountUp`), lưới `lg:grid-cols-[minmax(300px,360px)_minmax(0,1fr)]` — trái dính: Làm tiếp, Theo Part; phải: 4 thẻ kỹ năng (link `/skills/{slug}`), dải Full Test mỗi bộ đề. Mobile: `order` để Theo Part xuống cuối. Xoá hằng `C` cũ.
- [ ] Verify: preview dev `/skills` với `TEST` — sáng/tối, 375/1280px; console sạch; `tsc`.
- [ ] Commit.

### Task 6: Tab Progress

**Files:** Create `app/skills/progress/page.tsx`, `components/skills/SkillsProgress.tsx` (+ `ScoreTrend.tsx` client cho tooltip nếu cần)

- [ ] Trang: 3 KPI; biểu đồ đường SVG Total/L/R (chú thích "Total / L / R", `<title>` mỗi điểm; < 2 lượt → ô nét đứt + nút "Thi Full Test"); Theo Part · 30 ngày (↑/↓); Lịch luyện · 12 tuần; Speaking · Writing; Gần đây (5 dòng, "Tất cả" → `/journal/scores`).
- [ ] Verify như Task 5 cho `/skills/progress`; tab header đúng tab đang chọn.
- [ ] Commit.

### Task 7: Kiểm tra cuối + deploy

- [ ] `npm test`, `npx tsc --noEmit`, `npx next build` sạch.
- [ ] Push `main`, chờ Vercel READY, kiểm live `/skills`, `/skills/progress` với `TEST` (screenshot).
