# Reading Dashboard (Đợt 1) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Thay trang `/reading-practice` bằng dashboard 2 cột (gợi ý bài, tốc độ đọc, dạng câu, hoạt động, chọn bài ngay trên trang).

**Architecture:** Hàm thuần `buildReadingDashboard()` tính mọi số liệu từ passages + attempts; page server lấy data bằng 2 truy vấn Prisma rồi render các thẻ; phần chọn bài (tab/lọc) và số đếm là client component nhỏ. Chuyển động bằng CSS trong `.theme-reading`.

**Tech Stack:** Next.js App Router (server components), Prisma, inline style + CSS trong `app/globals.css`, kiểm bằng `tsx` + `node:assert`.

**Spec:** `docs/superpowers/specs/2026-12-15-reading-dashboard-design.md` · mockup `docs/mockups/reading-dashboard.html`

## Global Constraints

- Ngưỡng màu: < 50 đỏ (`--accent-red`), 50–79 vàng (`--accent-yellow`), ≥ 80 xanh (`--accent-green`).
- Chuẩn tốc độ: 60 giây/câu. Dạng < 5 câu: nhãn "ít dữ liệu". Dạng yếu: ≥ 5 câu và < 80%.
- Ngày tính theo giờ Việt Nam (`Asia/Ho_Chi_Minh`).
- `answers` = `{"0":"B",...}`, chỉ số theo `orderIndex` tăng dần; câu không có key = bỏ trống, không tính vào % theo dạng.
- % theo dạng và theo loại văn bản: chỉ lượt đầu tiên của mỗi bài. Điểm ô bài / "điểm TB": lần tốt nhất.
- Mọi chuyển động tắt khi `prefers-reduced-motion: reduce`.
- File mới trong `scripts/` phải là module (có `import`).

## Review Focus

- Học viên chưa làm bài nào: mọi thẻ hiện trạng thái rỗng có hướng dẫn, không chia cho 0, không NaN → test `empty`.
- Lượt cũ không có `durationSeconds` (hoặc = 0): không vào tốc độ; nếu không lượt nào có giờ thì `speed = null` → test `speed-null`.
- Làm hết mọi bài: gợi ý = bài điểm tốt nhất thấp nhất, không crash → test `all-done`.
- Lượt làm trỏ tới bài đã xoá khỏi kho: bị bỏ qua → test `orphan`.
- `?tab=` sai giá trị: rơi về `single`.

---

### Task 1: Đoán dạng câu + tính số liệu (lib thuần)

**Files:**
- Create: `lib/reading/question-kind.ts`
- Create: `lib/reading/dashboard.ts`
- Test: `scripts/reading-practice/check-dashboard.ts`

**Interfaces:**
- Produces:
  - `type QuestionKind = "main" | "detail" | "inference" | "not" | "synonym" | "insert"`; `KIND_LABEL: Record<QuestionKind,string>` (Ý chính / mục đích, Chi tiết, Suy luận, NOT true, Từ đồng nghĩa, Chèn câu); `KIND_HINT: Record<QuestionKind,string>` (ví dụ cụm từ tiếng Anh); `classifyQuestion(text: string): QuestionKind`. Thứ tự regex: synonym (`closest in meaning`) → insert (`\[\d\]`, `best belong`) → not (`\bNOT\b`, phân biệt hoa) → main (`purpose|mainly|main topic|primarily|why .* (written|sent)`) → inference (`most likely|suggest|impl|indicated about|probably|true about|infer|mean when`) → detail.
  - `buildReadingDashboard(input: { passages: DashPassage[]; attempts: DashAttempt[]; now?: Date }): ReadingDashboard` với
    - `DashPassage = { id; type: "single"|"double"|"triple"|string; category: string|null; orderIndex: number; questions: { text: string; correct: string }[] }` (questions đã sắp theo orderIndex)
    - `DashAttempt = { passageId; score: number; answers: unknown; durationSeconds: number|null; completedAt: Date }`
    - `ReadingDashboard = { streak; doneCount; totalCount; avgBest: number|null; secPerQ: number|null; best: Record<passageId,{score:number; secPerQ:number|null}>; speed: null | { overall; byType: Record<"single"|"double"|"triple", number|null>; recent: number[] /* tối đa 10, cũ→mới */; delta: number|null /* TB 10 gần nhất − TB 10 trước, âm = nhanh hơn */ }; kinds: { kind; label; hint; answered; correct; pct: number|null; few: boolean }[] /* có dữ liệu xếp pct tăng dần, chưa có dữ liệu cuối */; categories: Record<string,{ done; total; pct: number|null }> /* key = category hoặc type cho double/triple */; activity: { key: string; count: number }[] /* 28 ngày cũ→mới */; activeDays; next: { passageId; type; category; orderIndex; questionCount; reason: string; weakKind: QuestionKind|null; kindCount: number } | null; retry: { passageId; type; category; orderIndex; score } | null }`

- [ ] **Step 1: Viết test** `check-dashboard.ts` với dữ liệu giả 4 bài (2 single cat A, 1 double, 1 triple), các case:
  - `classify`: "What is the purpose of the e-mail?"→main; "The word \"fair\" ... is closest in meaning to"→synonym; "What is NOT mentioned"→not; "What is most likely true about Ms. Lee?"→inference; "When will the event begin?"→detail; "In which of the positions marked [1], [2], [3], and [4]..."→insert.
  - `empty`: attempts = [] → doneCount 0, avgBest null, secPerQ null, speed null, mọi `kinds[].pct` null, activity dài 28 toàn 0, next = bài single orderIndex nhỏ nhất, retry null.
  - `first-try`: bài làm 2 lần (lần 1 sai câu suy luận, lần 2 đúng hết) → kind inference đếm theo lần 1; `best[id].score` = lần 2.
  - `blank`: câu không có key trong answers không tăng `answered`.
  - `speed-null`: mọi `durationSeconds` null → `speed === null`, `best[id].secPerQ === null`.
  - `speed`: lượt 120s cho bài 2 câu → secPerQ 60; byType chỉ có loại đã có giờ.
  - `next-weak`: suy luận ≥ 5 câu và < 80% → `next` là bài chưa làm có nhiều câu suy luận nhất, `weakKind === "inference"`.
  - `all-done`: làm hết → `next` = bài best thấp nhất; `retry` = bài best < 50 thấp nhất (null nếu không có).
  - `orphan`: attempt có passageId lạ → bị bỏ qua, doneCount không đổi.
  - `streak-vn`: now = 2026-12-15T01:00Z (08:00 VN), lượt lúc 2026-12-14T18:30Z (01:30 VN ngày 15) và 2026-12-13T10:00Z → streak 2.
- [ ] **Step 2:** `npx tsx scripts/reading-practice/check-dashboard.ts` → FAIL (module chưa có).
- [ ] **Step 3:** Viết `question-kind.ts` và `dashboard.ts`. `reason` cho next: chưa có dữ liệu → "Bắt đầu từ bài ngắn nhất của Part 7."; có dạng yếu → `"<Label> là dạng bạn sai nhiều nhất (<pct>%) — bài này có <n> câu dạng đó."`; không → "Bài tiếp theo bạn chưa đọc."; làm hết → "Bạn đã đọc hết — làm lại bài điểm thấp nhất."
- [ ] **Step 4:** chạy lại → in "OK" và exit 0.
- [ ] **Step 5:** Chạy thử trên DB thật bằng tài khoản TEST (script nhỏ in `kinds`, `speed`, `next`) để soát số hợp lý; commit.

### Task 2: Giao diện dashboard + chọn bài

**Files:**
- Modify: `app/reading-practice/page.tsx` (viết lại)
- Create: `components/reading/ReadingDashboard.tsx` (server: `NextCard`, `SpeedCard`, `KindsCard`, `ActivityCard`, `Kpis`)
- Create: `components/reading/PassageBrowser.tsx` (client: tab + lọc + lưới ô bài)
- Create: `components/reading/CountUp.tsx` (client)
- Modify: `app/reading-practice/[type]/page.tsx` → `redirect(\`/reading-practice?tab=${type}\`)` (type sai → notFound như cũ)
- Modify: `app/reading-practice/[type]/[id]/page.tsx` backHref → `/reading-practice?tab=${type}`
- Modify: `app/globals.css` (khối `.theme-reading` animation)

**Interfaces:**
- Consumes: `buildReadingDashboard`, `ReadingDashboard`, `KIND_LABEL`.
- Produces: `PassageBrowser` props `{ initialTab: "single"|"double"|"triple"; groups: Record<"single"|"double"|"triple", { category: string|null; label: string; pct: number|null; items: { id; orderIndex; questionCount; best: number|null; secPerQ: number|null }[] }[]> }`. Link ô bài: `/reading-practice/${type}/${id}?cat=${encodeURIComponent(category) | "all"}`.

- [ ] **Step 1:** Page: 2 truy vấn (`readingPassage.findMany` kèm `questions {text, correct}` theo orderIndex; `readingAttempt.findMany` của user), gọi `buildReadingDashboard`, đọc `searchParams.tab`. Layout: hero (eyebrow, "Xin chào, {tên}!", câu dẫn Part 7, 4 KPI) → lưới `lg:grid-cols-[minmax(330px,380px)_minmax(0,1fr)]`, aside `lg:sticky lg:top-[84px]`.
- [ ] **Step 2:** Thẻ trái theo mockup, mỗi thẻ có trạng thái rỗng (chữ như mockup chế độ "Học viên mới"); `ActivityCard` ẩn khi chưa có lượt nào. Tên nhóm hiển thị: bỏ tiền tố chữ cái, dịch sang tiếng Việt (A Email – Thư, B Thông báo – Memo – Bài báo, C Quảng cáo, D Trang web, E Chuỗi tin nhắn – Chat, F Khác).
- [ ] **Step 3:** `PassageBrowser`: tab (đếm done/total), chip lọc Tất cả / Chưa làm / Dưới 50% (chip cuối chỉ hiện khi có bài < 50), đổi tab cập nhật `?tab=` bằng `history.replaceState`. Ô bài: điểm màu + `Ns/câu` nếu có.
- [ ] **Step 4:** CSS: `.rd-in` (fade-up, `animation-delay` qua `style`), `.rd-bar` (`transform-origin:left`, keyframe scaleX 0→1), hover ô bài nhấc 2px; khối `@media (prefers-reduced-motion: reduce)` tắt hết.
- [ ] **Step 5:** `npx tsc --noEmit -p tsconfig.json` sạch (đọc toàn bộ), `npx eslint app/reading-practice components/reading lib/reading` sạch; commit.

### Task 3: Kiểm tra & deploy

- [ ] **Step 1:** Dev server, đăng nhập TEST, xem `/reading-practice` desktop + mobile (375px), đổi tab/lọc, vào 1 bài và bấm quay lại → về đúng tab; `/reading-practice/double` chuyển hướng đúng; console sạch.
- [ ] **Step 2:** `npm run build` qua.
- [ ] **Step 3:** Commit, push `main`, chờ Vercel, kiểm tra https://toeicdiary.com/reading-practice bằng TEST.
