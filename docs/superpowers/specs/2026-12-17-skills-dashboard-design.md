# Thiết kế: Dashboard + tab Progress cho khu Luyện đề (/skills) và gỡ Nhật ký lỗi / Paraphrase

Ngày: 2026-12-17 · Trạng thái: chờ duyệt

## Mục đích

1. **Gỡ hai trang cũ** `/journal/scores?tab=errorlog` (Nhật ký lỗi) và `?tab=paraphrase`
   khỏi web — cả phía học viên lẫn phía giáo viên.
2. **Khu Luyện đề `/skills` có dashboard và tab Progress** như các khu Dictation, Reading,
   Ngữ pháp; đồng thời nâng giao diện (màu, bố cục, hiệu ứng) cho đồng bộ với các khu đó.

Lý do của chủ web: học viên mở `/skills` phải **thấy ngay mình cần làm gì** — làm tiếp bài
dở / bài nên luyện, và chọn kỹ năng — nên giao diện **ít chữ**: nhãn ngắn + con số, không
câu giải thích. Mức chữ đã chốt bằng mockup thứ 3 ("mức giữa", xem cuối tài liệu).

## Mục tiêu / không làm / tránh

**Mục tiêu**
- Overview `/skills`: lời chào + 3 số, thẻ "Làm tiếp", độ chính xác theo Part, 4 thẻ kỹ năng
  có tiến độ, dải Full Test có điểm từng đề.
- Progress `/skills/progress`: 3 số, biểu đồ điểm Full Test, Part 30 ngày có mức tăng/giảm,
  lịch luyện 12 tuần, Speaking/Writing, 5 lượt gần đây.
- Header khu Mock Tests có 2 tab Overview / Progress.
- Theo dark mode, dùng biến màu chung; màu chàm vẫn là màu riêng của khu.

**Không làm**
- Không đổi các trang con `/skills/[skill]`, `/skills/[skill]/[unit]`, `/skills/full-tests`.
- Không làm lại lịch sử đầy đủ — Progress chỉ 5 lượt gần nhất, link "Tất cả" sang
  `/journal/scores` (trang đó đã có lịch sử mọi lượt).
- Không xoá dữ liệu Firebase (`students/{code}/errorLog`, `paraphraseLog`) — chỉ ngừng đọc/ghi.
- Không thêm thư viện biểu đồ (đã chọn cách A).

**Tránh (dù chạy được vẫn coi là hỏng)**
- Thêm câu mô tả / hướng dẫn dài trên thẻ — vi phạm yêu cầu "ít chữ".
- Ô trống trông như lỗi khi học viên chưa có dữ liệu (đa số chưa làm Speaking/Writing,
  chưa ai luyện Reading theo part).
- Lỗi DB làm sập cả trang `/skills` — các trang khác đều nuốt lỗi và hiện phần còn lại.

## Hiện trạng (đã đọc code + dữ liệu thật ngày 2026-12-17)

- `app/skills/page.tsx`: bảng màu viết cứng (`#f6f6fb`…), không theo dark mode; một dòng
  tiến độ chỉ đếm Writing Q1-5; 4 thẻ kỹ năng + thẻ Full Test.
- Header khu: `components/layout/header-zones.ts`, zone `/skills` có `tabs: []`.
- Dữ liệu thật: luyện part Listening 233 lượt / 16 HV; Full Test EST 2026 68 lượt / 13 HV
  (EST 2024: 1 lượt dở); Speaking/Writing ~74 bài, gần như chỉ 1 người; luyện part Reading 0.
- Nguồn số liệu (Postgres, Prisma):
  - `part_practice_attempts` — luyện lẻ part (skill, part, testSlug, status, correct, gradable,
    answers, completedAt/updatedAt).
  - `full_test_attempts` — thi trọn đề (examSlug, testSlug, status, total/listening/reading,
    `partScores` = `[{part, correct, gradable}]`).
  - `skill_submissions` — bài Speaking/Writing (skill, unit, testKey, status
    draft/submitted/graded, `band`).
  - `subskill_attempts` với `part = Q15_PART_KEY` — Writing Q1-5 tự chấm (điểm 0-100 mỗi câu).
  - `lib/journal/attempts.ts` `loadAttemptHistory()` đã gom 2 bảng đầu về `AttemptItem`
    (có `testHref`, `status`, `answered`) — tái dùng.
- Mẫu giao diện để theo: `/reading-practice` (hero + KPI, aside dính bên trái, `reveal()`,
  `CountUp`, keyframes `rd-up/rd-grow/rd-rise` scope trong `.theme-reading`).

## Cách làm (Approaches)

- **A — đã chọn.** Một hàm thuần tổng hợp số liệu `lib/skills/dashboard.ts` (có test
  `node --test`), dùng chung cho Overview và Progress. Trang render ở server, biểu đồ vẽ
  SVG tay như Reading. Không thêm thư viện, nhẹ, nhìn đồng bộ.
- B — thêm thư viện biểu đồ: vẽ nhanh hơn nhưng thêm ~100KB và lệch phong cách. Bỏ.
- C — gộp Progress vào Overview như Ngữ pháp: chủ web chọn có tab Progress riêng. Bỏ.

## Phần 1 — Gỡ Nhật ký lỗi và Paraphrase

Học viên:
- `lib/journal/chapters.ts`: bỏ 2 mục `?tab=errorlog`, `?tab=paraphrase`.
- `app/(student)/journal/scores/page.tsx`: `tab=errorlog|paraphrase` → `redirect("/journal/scores")`
  (mọi HV, kể cả HV tự học — trước đây HV tự học bị đẩy sang `/journal/errors`; giờ cùng về Kết quả).
- `_scores-client.tsx`: xoá `LogTab`, `DashboardTab`, `ParaphraseTab` và mọi thứ chỉ chúng dùng
  (state `errorlogTab`, `paraphraseEntries`, `dueParaCount`, `ReviewDrawer` nếu không còn ai dùng…).
  `mainTab` chỉ còn "scores".

Giáo viên:
- `app/(teacher)/admin/students/[code]/page.tsx`: bỏ tab "📒 Nhật ký lỗi" và hàm render của nó.
- `lib/homework/suggest.ts`: bỏ nguồn 4 (sổ lỗi RTDB) — tham số `errorLog`, vòng lặp, chú thích
  đầu file; `app/api/admin/homework/suggest/route.ts` ngừng đọc `errorLog`.
- `lib/vocab/from-content.ts`: bỏ nguồn `"error-log"` ("Sổ lỗi của bạn") ở cả liệt kê nguồn và
  lấy nội dung; bỏ lựa chọn đó ở UI gọi tới.

Dọn: hàm Firebase `errorLog`/`paraphraseLog` trong `lib/firebase/helpers.ts` và type trong
`lib/firebase/types.ts` — xoá những gì không còn ai import (kiểm bằng `tsc`).

Giữ nguyên: dữ liệu Firebase, trang `/journal/errors` ("Lỗi tự ghi"), tag `paraphrase` của
catalog/subskill, tab "paraphrase" trong `PostReadingModal` của Reading (không liên quan).

Giao riêng: commit + deploy phần này trước, kiểm trên web rồi mới làm Phần 2.

## Phần 2 — /skills

### Header
`header-zones.ts`: zone `/skills` có
`tabs: [{ href: "/skills", label: "Overview", match: ["/skills"] }, { href: "/skills/progress", label: "Progress", match: ["/skills/progress"] }]`.
Lưu ý thứ tự khớp: `activeZoneTab` lấy tab **đầu tiên** khớp và `under()` coi
`/skills/progress` là con của `/skills` ⇒ đổi `activeZoneTab` sang chọn tab có `match` dài
nhất (không ảnh hưởng zone Dictation vì các match của nó không lồng nhau). Thêm ca vào `header-zones.test.ts`.
Route tĩnh `app/skills/progress/page.tsx` thắng `[skill]` nên không đụng route động.

### Dữ liệu — `lib/skills/dashboard.ts` (thuần, không gọi DB)
Đầu vào: danh sách lượt part + full (dạng gần `AttemptItem` + `partScores`), bài S/W
(skill, unit, testKey, status, band, ngày), điểm Writing Q1-5, tổng số đề mỗi kỹ năng,
`now`. Đầu ra (tên gợi ý):
- `kpi`: `latestFull` (total của lượt full gần nhất có total), `submitted` (lượt part+full đã nộp
  + bài S/W status ≠ draft), `listeningPct` (đúng/tổng câu Listening P1-4, mọi lượt đã nộp).
- `resume`: lượt `in_progress` mới nhất (part hoặc full) → tiêu đề ngắn, `answered/total`, href.
  Total câu: lấy từ `gradable` nếu có, không thì số câu của đề (builder tự tìm nguồn).
- `suggest`: Part có tỉ lệ đúng thấp nhất trong 30 ngày (tối thiểu ~10 câu), kèm href đề
  chưa làm kế tiếp của Part đó; không đủ dữ liệu → null.
- `parts[1..7]`: `{ pct30, pctPrev30, delta, n }` — gộp luyện part + `partScores` full test.
  `pct30` null nếu không có câu nào.
- `skills.{listening,reading,speaking,writing}`: `{ done, total, pct? , pending?, band? }`.
  Listening: số đề khác nhau đã nộp / tổng đề có trong kho; % đúng.
  Reading: đề mẫu Part 5 ở `/skills/reading/part5` (`McqExamClient`) **không lưu kết quả**
  và chưa ai luyện Reading theo part ⇒ thẻ Reading lấy % đúng từ `partScores` P5–7 của các
  lượt Full Test; thanh tiến độ = số lượt full có phần Reading / tổng đề full. Không có gì
  → thanh trống + "–". (Lưu kết quả đề mẫu Part 5 nằm ngoài phạm vi.)
  Speaking/Writing: số bộ đề khác nhau đã nộp / tổng bộ đề; số bài chờ chấm; band TB của bài
  đã chấm. Writing Q1-5 tính "đã làm" theo `subskill_attempts`.
- `full`: mỗi bộ đề đang mở (`EXAM_SETS.available`) → 10 ô `{ n, best | null, inProgress }`
  và `next` = đề dở hoặc đề chưa làm nhỏ nhất.
- `trend`: các lượt full đủ 7 part theo thời gian `{ at, total, listening, reading }`.
- `progressKpi`: `best`, `gain` (best − total lượt đầu), `activeDays30`.
- `heatmap`: 84 ngày (giờ VN, dùng `vnDay` của reading) → số lượt mỗi ngày.
- `sw`: từng unit S/W có dữ liệu → giá trị hiển thị (band / "x/5" / "chờ chấm").
- `recent`: 5 lượt gần nhất (part, full, S/W) → nhãn ngắn + giá trị + href.

Tổng đề mỗi kỹ năng: lấy từ chính nguồn mà các trang unit đang dùng (catalog listening,
`PART_SETS`, danh sách đề trong `lib/skills/*`), không chép số cứng từ `READY` của
`SkillUnitList`. Gom vào một hàm server nhỏ, ví dụ `lib/skills/catalog-counts.ts`.

Nạp dữ liệu: `lib/skills/dashboard-server.ts` truy vấn song song (Promise.all), mỗi truy vấn
`.catch` riêng; lỗi → phần đó rỗng, trang vẫn hiện.

### Overview `/skills` (theo mockup "mức giữa")
- Hero: "Xin chào, {tên}!" + 1 dòng phụ ngắn; bên phải 3 ô số: Full Test · Đã nộp · Listening.
- ≥1024px: lưới 2 cột như Reading — trái dính (~220–380px), phải phần còn lại.
  - Trái: thẻ **Làm tiếp** (viền chàm; tên bài, `x/y câu`, thanh, nút "Làm tiếp"; dòng
    "Nên luyện: Part N" nếu có `suggest`). Không có bài dở → thẻ thành gợi ý (Part yếu hoặc
    Full Test kế tiếp), nút "Bắt đầu". Không có gì → nút "Bắt đầu" vào Listening Part 1.
  - Trái: thẻ **Theo Part** — P1–P7, thanh + %. Part yếu (dưới ngưỡng, ví dụ < 65%) tô vàng;
    chưa có dữ liệu → thanh viền nét đứt + "–".
  - Phải: 4 thẻ kỹ năng — icon, tên, thanh tiến độ, đúng 1 dòng số (ví dụ "12/32 đề · 78%",
    "3 bài · 1 chờ chấm", "5 bài · band 140"). Cả thẻ là link sang `/skills/{slug}`.
  - Phải: thẻ **Full Test** — tiêu đề bộ đề + "x/10"; 10 ô: đã làm = điểm, ô kế tiếp = viền
    chàm + ▶, còn lại = số đề mờ. Mỗi ô là link vào đề. Mỗi bộ đề đang mở một dải
    (hiện là EST 2026 và EST 2024).
- <1024px xếp chồng theo thứ tự: hero → Làm tiếp → 4 kỹ năng → Full Test → Theo Part.

### Progress `/skills/progress`
- 3 ô số: Cao nhất · Tăng · Ngày luyện (30 ngày).
- Biểu đồ đường SVG: Total (đặc), L (chấm), R (gạch) + chú thích "Total / L / R"; rê chuột
  hiện điểm từng lượt. < 2 lượt full → ô trống nét đứt + nút "Thi Full Test".
- 2 cột: **Theo Part · 30 ngày** (thanh + % + ↑/↓ so với 30 ngày trước, ẩn Part không có
  dữ liệu) và **Lịch luyện · 12 tuần** (lưới ô, đậm theo số lượt; có thể tái dùng
  `components/progress/HeatmapCalendar` nếu hợp, không thì vẽ riêng).
- 2 cột: **Speaking · Writing** (unit → band / x/5 / chờ chấm; không có → nút "Bắt đầu")
  và **Gần đây** (5 dòng: nhãn ngắn + giá trị; link "Tất cả" → `/journal/scores`).

### Giao diện và hiệu ứng
- Bỏ hằng `C` viết cứng; dùng `var(--bg-primary)`, `var(--text-*)`, `var(--border)`, `FS` scale.
  Màu khu: biến mới (ví dụ `--skills-accent`) cho chàm, có giá trị riêng dark mode, đặt dưới
  một class `.theme-skills` trên layout `/skills`.
- Hiệu ứng: thẻ hiện dần lần lượt (như `reveal()`), số chạy (`CountUp`), thanh giãn ra, cột
  mọc lên, thẻ/ô nhấc nhẹ khi rê chuột. Keyframes `rd-*` đang scope trong `.theme-reading` —
  mở rộng selector sang `.theme-skills` (không nhân bản keyframes). Tắt hết khi
  `prefers-reduced-motion`.
- Chữ: chỉ nhãn ngắn và số như mockup; chi tiết (ngày, đề, số câu) để trong `title`/tooltip.

## Phần để builder tự quyết
- Tên file/component cụ thể, ngưỡng "Part yếu" và số câu tối thiểu cho `suggest`.
- Có tách component client cho tooltip biểu đồ hay dùng `<title>` SVG.
- Có dùng lại `HeatmapCalendar` hay không.

## Các quyết định do Claude tự chốt (chủ web kiểm khi đọc)
- Mỗi bộ đề Full Test đang mở có một dải 10 ô (EST 2026 và EST 2024).
- "Đã nộp" ở hero tính cả bài Speaking/Writing đã gửi chấm.
- HV tự học vào link `?tab=errorlog` cũ giờ về trang Kết quả, không còn sang `/journal/errors`.
- Overview trên điện thoại đặt "Theo Part" xuống cuối để 2 việc chính lên trước.

## Kiểm tra khi xong
- `npm test` (gồm test mới của `lib/skills/dashboard.ts` và `header-zones`), `tsc`, `next build`.
- Xem `/skills` và `/skills/progress` ở dev với tài khoản `TEST`: sáng/tối, 375px/1280px,
  tài khoản không có dữ liệu.
- `/journal/scores?tab=errorlog` và `?tab=paraphrase` chuyển về Kết quả; menu không còn 2 mục;
  trang giáo viên không còn tab; gợi ý BTVN vẫn chạy.
- Deploy `main`, kiểm lại trên toeicdiary.com với `TEST`.

## Sửa sau khi xem bản live (2026-12-17, chiều)

Chủ web thấy bản "mức giữa" vẫn quá tối giản ⇒ **quay về nội dung đầy đủ của mockup đầu**
(mô tả ngắn dưới tên, chú thích nguồn số, câu "Đã làm x/y câu · lưu … trước", "còn n đề
chưa làm"), và đổi bố cục Overview sang **phương án B**:

- Hero: eyebrow "Luyện đề · 4 kỹ năng", lời chào, dòng phụ "Luyện theo đúng format và giao
  diện đề thi thật."; 4 ô số: Full Test gần nhất · Lượt đã nộp · Đúng Listening · Bài S/W đã chấm.
- Cột trái: **mỗi kỹ năng một hàng** — tên + mô tả (vd "Part 1-4 · 47 đề"), chip theo Part
  (P1–P4 / P5–P7, % 30 ngày, Part yếu tô vàng, chưa có "–") hoặc theo câu S/W (đã chấm /
  band / chờ chấm), thanh tiến độ + dòng số. Dưới các hàng: thẻ Full Test (ô ghi "Test n" + điểm).
- Cột phải (dính): thẻ Làm tiếp + "Nên luyện: Part n · x%, còn m đề chưa làm".
- Không còn thẻ "Theo Part" và "Speaking và Writing" riêng ở Overview (đã nằm trong hàng).
- Progress quay về mockup đầu: 4 ô (Điểm cao nhất · So với đề đầu · Câu đã làm · Ngày luyện / 30),
  "Điểm Full Test theo thời gian" (chú thích Total / Listening / Reading), "Từng Part · 30 ngày
  gần nhất", "Lịch luyện · 12 tuần" + chú thích, bảng Speaking và Writing + "Xem bài nộp",
  "10 lượt gần nhất" có cột chế độ (Thi thử / Luyện tập / Đang làm) + "Toàn bộ lịch sử ở Kết quả".
