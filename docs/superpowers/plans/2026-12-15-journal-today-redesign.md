# Trang Hôm nay /journal — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Thay hai trang Hôm nay (có mã / tự học) bằng một bộ khối chung theo mockup đã duyệt.

**Architecture:** Logic thuần (màu theo nghĩa, tính dải mục tiêu, gộp điểm) ở `lib/journal/today/view.ts`, test bằng `node --test`. Khối giao diện ở `components/journal/today/*` + `today.module.css` (keyframes). `page.tsx` nạp `loadSelfProfile` + `loadSelfToday` cho cả hai bản; bản có mã ghép thêm Firebase ở client.

**Tech Stack:** Next 16 App Router, React 19, Prisma, Firebase RTDB hooks, CSS modules.

**Spec:** `docs/superpowers/specs/2026-12-15-journal-today-redesign-design.md`

## Global Constraints
- Màu: cam `#C4622D` (chữ `#B4541F`), xanh lá `#2F7A55`, đỏ `#B5483A`, vàng `#E0A33A` (chữ `#7A520C`), xanh dương `#2F6A9E`, xám `#DCD2C4`.
- Ngưỡng năng lực: ≥75 xanh lá, 60–74 vàng, <60 đỏ, null xám.
- Mọi animation tắt khi `prefers-reduced-motion: reduce`.
- Dùng thử: không gửi dữ liệu thật vào phần bị khoá (dùng bản mẫu, như `Locked` hiện có).
- Không file trong `lib/journal/today/view.ts` import alias `@/` (để `node --test` chạy được).

## Review Focus
- Học viên có mã chưa có điểm nào và chưa luyện online → khung Đích đến hiện lời mời nhập điểm, không hiện "0".
- Chưa đặt mục tiêu (có mã) → khung Đích đến mời đặt mục tiêu, các khối khác vẫn hiện.
- Điểm hiện tại vượt mục tiêu → thanh đầy 100%, chữ "Đã đạt mục tiêu" màu xanh lá.
- Không có việc nào hôm nay → vòng 0/0 không chia cho 0; hiện "Hôm nay không có việc".
- Hạn thi đã qua → chip đỏ "Đã qua hạn · đặt hạn mới".

---

### Task 1: Logic thuần + test
**Files:** Create `lib/journal/today/view.ts`, `lib/journal/today/view.test.ts`
**Produces:**
- `type Tone = "good" | "warn" | "bad" | "none"`; `abilityTone(v: number | null): Tone`
- `TONE_COLOR: Record<Tone, { fill: string; text: string; faint: string }>`
- `trackPct(cur: number | null, start: number, target: number): number` (0–100, kẹp)
- `pointsPerDay(cur, target, daysLeft): string | null` ("2,8"; null khi không cần/không tính được)
- `latestScore(list: { score: number; date: string; l?: number; r?: number }[]): { score; date; l?; r?; delta: number | null } | null`
- `weakestRow<T extends { value: number | null }>(rows: T[]): T | null`
- [ ] Test: abilityTone(75)=good, (74)=warn, (59)=bad, (null)=none; trackPct(615,450,750)=55, (800,450,750)=100, (null,…)=0, (300,450,750)=0; pointsPerDay(615,750,48)="2,8", (760,750,10)=null, (615,750,0)=null; latestScore chọn ngày mới nhất, delta so lần liền trước, [] → null; weakestRow bỏ null.
- [ ] `node --test lib/journal/today/view.test.ts` FAIL → viết code → PASS → commit.

### Task 2: Bộ khối giao diện
**Files:** Create in `components/journal/today/`: `today.module.css`, `useCountUp.ts`, `Card.tsx`, `DestinationHero.tsx`, `TodayCard.tsx`, `StreakCard.tsx`, `WeekCard.tsx`, `AbilityMap.tsx`, `ErrorsCard.tsx`, `RecapCard.tsx`, `TeacherCorner.tsx`, `Confetti.tsx`.
**Interfaces (props):**
- `DestinationHero({ label, current: {score,l?,r?,delta}|null, locked, start, target, max, daysLeft: number|null, sourceLabel, editHref, emptyCta?: {label,href}, children })`
- `TodayCard({ name, dateLabel, items: TodayItem[], onToggleTask? })`; `TodayItem = { key, href, title, reason?, minutes?, tone: "bad"|"todo"|"teacher", done, icon: IconKey, tasks?: {id,label,done}[] }`
- `StreakCard({ streak, best?, level, xpToNext })`, `WeekCard({ days: {label,minutes,today,future}[], minutes, prevMinutes, plan })`
- `AbilityMap({ rows: AbilityRow[], locked, practiceHref })`, `ErrorsCard({ rows, locked })`, `RecapCard({ recap, locked, ctaHref })`
- `TeacherCorner({ note: {text,ts,hwLabel?}|null, swPending, swGraded, nextClass: ScheduleItem|null })`
- [ ] `npx tsc --noEmit` sạch → commit.

### Task 3: Ghép bản tự học
**Files:** Modify `components/journal/self/SelfToday.tsx` (dùng khối Task 2, bỏ Cột mốc).
- [ ] tsc + eslint sạch → commit.

### Task 4: Ghép bản có mã
**Files:** Modify `app/(student)/journal/page.tsx` (nạp profile/today cho bản có mã, onlineLatest kèm listening/reading), `app/(student)/journal/_dashboard-client.tsx` (thay toàn bộ ô cũ; bỏ ScoreTile, DictationProgressTile, SkillProgressTile, ScheduleTile, FeedbackTile, SwWorkTile, WeekStrip).
- Việc: quá hạn (bad) → BTVN (todo, tick tại chỗ) → việc server từ `loadSelfToday().tasks` → lớp hôm nay (teacher).
- [ ] tsc + eslint + `next build` sạch → commit.

### Task 5: Kiểm tra & deploy
- [ ] Trang xem trước dùng dữ liệu giả (không commit) chụp desktop + 390px, so với mockup.
- [ ] Push `main`, chờ Vercel, đăng nhập `TEST` kiểm tra /journal thật.
