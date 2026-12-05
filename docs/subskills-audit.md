# QC chuyên môn khu /subskills — 2026-12-05

Đã soát: 18 khu, ~11.900 câu trắc nghiệm + ~900 câu điền.
Cách soát: máy quét 100% (`npx tsx scripts/subskills/audit.ts`), sau đó người đọc mẫu ở mỗi khu
(`… --sample N [khu]`). Riêng các bộ Part 2 *medium/hard* (Yes/No, câu hỏi đuôi, câu hỏi lựa chọn) đã đọc hết.

## 1. Bản đồ chức năng

Bậc điểm là tổng điểm L&R, lấy từ dữ liệu đang có (`catalog.meta.ts`, band trong từng khu).
Triệu chứng đánh số theo `docs/skills-dashboard-spec.md`.
Chất lượng: **A** dùng được ngay · **B** dùng được nhưng còn lỗi cần sửa · **C** có lỗi làm sai việc học.

| Khu | Rèn cái gì | Tăng điểm part | Hợp với | Triệu chứng | Chất lượng |
|---|---|---|---|---|---|
| IPA (3 phần × 3 mức) | Phân biệt cặp âm tối thiểu, nguyên âm đôi, phụ âm | L1–2, S Q1–2 | 10–700 | 1, 8 | A |
| Part 2 · 10 loại câu hỏi × 3 mức | Nhận loại câu hỏi, loại đáp án lặp từ / sai loại câu hỏi | L2 | Easy 10–500 · Medium 300–650 · Hard 450+ | 2 | Easy **A** · Medium **C** · Hard **A** |
| Part 3/4 drills (5 cấp) | Phân loại câu hỏi, đoán trước, bắt paraphrase, câu hàm ý, câu bảng biểu | L3–4 | 10–990 theo cấp | 3 | A |
| Nghe sâu Part 3/4 (230 đoạn ETS) | Nghe → transcript → nhại → nghe chay | L3–4 | 400+ | 3 | A |
| Chunking (Nghe / Nói) | Cắt câu thành cụm nghĩa, ngắt nhịp khi đọc | L3–4, S Q1–2 | 300–800 | 1, 5, 8 | A |
| Part 5 · Thì (8/12 thì có bài) | Nhận diện → dấu hiệu → chia → phân biệt 2 thì → đề thật | R5–6 | 10–990 theo cấp | 4 | A |
| Từ nối (6 nhóm) | Liên từ / giới từ / trạng từ nối cùng nghĩa, khác loại | R5–7 | 300–990 | 4 | A |
| Động từ bất quy tắc (6 nhóm) | V2/V3 theo quy luật biến đổi | R5, W Q1–5 | 10–650 | 4, 7 | A |
| Dịch Anh–Việt (11 nhóm) | Sửa 11 phản xạ dịch hỏng (bị động, tham chiếu, từ đa nghĩa…) | R6–7 | 300–800 | 5 | A |
| Part 7 · dạng câu hỏi | Hiểu đề → chọn chiến lược đọc → tìm căn cứ | R7 | 450–990 | 6 | A (đã sửa vị trí đáp án) |
| Đặt câu nhanh (Viết / Nói) | Từ đã biết → bật ra câu trong thời gian đếm ngược | S Q5–11, W Q1–7 | 300–750 | 7 | A |
| Speaking P1 (5 kỹ năng, 37 bộ) | Phát âm, nối âm, trọng âm, ngữ điệu, ngắt nghỉ | S Q1–2 | 10–150 S | 8 | B (đã gom bộ lặp, sửa khoá ngắt nghỉ) |
| Speaking P2 (miêu tả ảnh) | Bối cảnh, người, vật, vị trí, suy luận; mô tả theo bước; từ vựng ảnh | S Q3–4, W Q1–5 | 10–160 S | 9 | B |
| Speaking P4 (bảng biểu) | Đọc bảng, nói số/giờ, đính chính, liệt kê | S Q8–10 | 100–200 S | 9 | A |
| Writing P1 (5 tầng) | Thì/bị động, giới từ, câu mô tả ảnh | W Q1–5 | 0–150 W | 7, 9 | B |
| Writing P2 (e-mail) | Đọc đề, đúng vai, đúng loại nhiệm vụ, khuôn câu | W Q6–7 | 0–150+ W | 9 | A |
| Writing P3 (luận) | Nhận dạng đề, luận điểm, thân bài, ví dụ | W Q8 | ≤90–170+ W | 9 | A |

## 2. Đã sửa trong đợt này

1. **Vị trí đáp án bị lệch** (đoán theo vị trí là ăn điểm). Các khu này không xáo phương án lúc hiển thị:
   Speaking P2 có 66% đáp án là A, Writing P2 chỉ 1% là D, Speaking P4 chỉ 3% là D, IPA 4 phương án 73% là C.
   Đã đổi chỗ phương án đúng sang vị trí xoay vòng và sửa luôn chữ cái trong lời giải
   (`scripts/subskills/rebalance-keys.py`, 1.153 câu). Bỏ qua câu có phương án "Cả A và B" và câu mà lời giải
   nhắc "khuôn A/B" của giáo trình. Sau khi sửa: A/B/C/D ≈ 25% ở cả 4 khu.
2. **Part 7, bước chọn chiến lược**: đáp án đúng nằm ở vị trí đầu 90% số câu. Đã xáo theo id câu trong
   `Part7QuestionsClient.tsx`.
3. **Speaking P1 · Ngắt nghỉ — 15 câu sai khoá, mỗi câu lặp ở 15 bộ = 225 chỗ.** Khoá cắt đôi một cụm nghĩa
   ("The award, presented / annually…", "Please sign at / the bottom", "…encouraged to / take…"). Ở 8 bộ, phương án
   đúng có sẵn nhưng bị chấm sai. Đã chuyển khoá sang phương án đúng, hoặc sửa phương án được chấm đúng
   thành cách ngắt đúng, và viết lại lời giải.
4. **Part 2 · câu hỏi đuôi (hard, bài Ghép)**: "The updated project timeline wasn't distributed…, was it?" có khoá
   "That's true, the revised schedule was sent…", tức là tự mâu thuẫn. Đã chuyển khoá sang
   "That's right, the team lead is still compiling…" và viết lại lời giải. Không đụng chữ có audio.

5. **Động từ bất quy tắc L6**: 59 phương án là từ bịa (buyed, sellen…) → thay bằng dạng có thật (buy, to sell, selling…).
6. **Part 5**: viết thêm Quá khứ tiếp diễn, Quá khứ hoàn thành, Tương lai hoàn thành (6 level × 20 câu mỗi thì). Hub ghi đúng số thì có bài.
7. **Part 2 Medium bài 4** (chờ sinh audio, xem mục 3.1): viết lại phương án nhiễu 130 câu theo kiểu ETS; sửa 3 câu Where Easy
   và bài Ghép Yes/No Medium.
8. **Speaking P1 lặp câu**: 5 kỹ năng × 20 bộ lặp → 37 bộ không trùng câu, kể cả giữa các cấp độ
   (Phát âm 13, Nối âm 5, Trọng âm 6, Ngữ điệu 7, Ngắt nghỉ 6). Tiến độ cũ (130 lượt làm) đã chuyển sang bộ mới chứa
   nhiều câu của bộ cũ nhất, theo `scripts/subskills/sp1-progress-map.json`. Nối âm: bỏ phiên âm `(/…/)` chỉ có ở phương án
   đúng (lộ đáp án), chuyển vào lời giải.
9. **Ngắt nghỉ**: đổi sang dạng "chạm đánh dấu mọi chỗ ngắt" (chấm theo chỗ bắt buộc + chỗ "cũng được"). Đọc lại cả
   433 câu, sửa khoá ngắt sai (tách động từ khỏi tân ngữ ở câu ngắn, ngắt thừa).

10. **"Đáp án đúng là phương án dài nhất"** (mẹo đoán): kéo dài phương án nhiễu (vẫn sai) ở ~330 câu. Tỉ lệ đáp án dài nhất:
    Writing P3 75→38%, Writing P2 63→40%, Speaking P1 64→39%, Speaking P2 58→40%. Nối âm: bỏ đuôi «(co-min)» chỉ có ở đáp án —
    4 câu trong đó còn có 2 đáp án đúng (vd «tur - nit» và «tur - nit (tur-nit)»).
11. **Speaking P2 · Vị trí bộ 5**: 39 câu mất đề (chỉ còn «Câu nào miêu tả đúng nhất?») → khôi phục đề từ bộ 1–4. Câu phản chiếu
    (5 bộ) có đáp án «Cả A và C…» trỏ sai chữ cái sau khi cân vị trí → đổi đáp án thành câu đúng, bỏ tham chiếu chữ cái.

12. **Writing P1 lời giải** (500 câu trắc nghiệm): tầng 4 (điền từ) giải thích chỗ trống cần loại từ gì → loại từ sai loại →
    vì sao đáp án hợp ảnh; tầng 5 (chọn câu) tách Ai – Làm gì – Ở đâu và chỉ ý sai của từng câu nhiễu. Kèm sửa 52 câu tầng 4
    có đáp án «is + động từ nguyên mẫu» (vd «is ___» → «push») thành V-ing / V3.
13. **Registry** `lib/subskills/registry.ts`: 18 subskill × 9 triệu chứng, nguồn của hub `/subskills` (giờ nhóm theo triệu chứng).
    `npm run build` chạy `scripts/subskills/check-registry.ts` trước: fail nếu route chưa khai, href chết, hoặc catalog lệch dải.
    Dải Part 3 hết lệch: nhãn cấp lấy từ `PART3_LEVEL_BANDS` của catalog (bỏ "100-300…900+" trong data).
14. **Speaking P2 lặp câu**: bỏ 76 câu trùng (cùng đề + đáp án) — Vị trí 52, Bối cảnh 18, Suy luận 6; Vị trí chia đều lại
    còn 20–22 câu/bộ. Vẫn 5 bộ nên tiến độ đã lưu giữ nguyên. Miêu tả vật đo lại không còn trùng (số cũ đo trước khi khôi phục đề bộ 5).
15. **Catalog lộ trình** thêm 208 mục: Part 7 dạng câu hỏi, Đặt câu nhanh, Chunking Nói, subskill Speaking P1/P2/P4 và
    Writing P1–3 (bộ 1 × 3 cấp). Mang `addedOn` = 2026-12-05: chỉ lộ trình lập từ ngày đó mới được giao (lộ trình cũ giữ nguyên).
    Subskill Nói/Viết vào kho Nói/Viết (chỉ khi học viên chọn luyện S&W); bằng chứng chỉ tính lượt làm xong (`finalOnly`).

## 3. Còn tồn, cần anh/chị quyết

| # | Vấn đề | Mức | Đề xuất |
|---|---|---|---|
| 1 | **Part 2 Medium, bài 4 "Nghe và chọn" có nhiều đáp án đúng.** Ví dụ "Should we discuss the budget today or wait for the full report?" — cả 4 phương án đều trả lời được. Hỏng gần hết: Yes/No, câu hỏi đuôi, câu hỏi lựa chọn, When, Why; hỏng một phần: Where (#3,4,5,10,12), Which (#3,4,6,7,10,11,13), What (#2,7,9,11), How (#4,6,12), Who (#2). Khoảng 100/140 câu. Bộ Hard cùng dạng thì chuẩn ETS (phương án nhiễu lặp từ, sai loại câu hỏi). Bài Ghép Yes/No Medium #0 cũng có 2 đáp án đúng. | Cao | **Đã viết lại chữ** trên nhánh `claude/zen-cannon-zktf1p` (mục 2.7). Còn: chạy `node scripts/subskills/build-part2-audio.mjs` (cần `AZURE_SPEECH_KEY`), commit `part2-audio.json`, rồi mới đưa lên main — chưa có audio mới thì audio sẽ đọc phương án cũ. |
| 4 | Đáp án dài nhất còn cao ở Speaking P4 (52%) và Writing P1 (42%) — ngoài phạm vi đợt này. | Thấp | Sửa khi viết thêm câu; audit in tỉ lệ này cho từng khu. |

## 4. Chạy lại

```bash
npx tsx scripts/subskills/audit.ts               # bảng tóm tắt; thoát mã 1 nếu có lỗi chắc chắn
npx tsx scripts/subskills/audit.ts --sample 5 ipa
npx tsx scripts/subskills/audit.ts --json out.json
```
Lỗi chắc chắn: khoá nằm ngoài phương án, phương án trùng nhau, phương án/đáp án rỗng, trùng id trong một bài.
Cảnh báo: lời giải khẳng định một chữ cái khác khoá, câu trùng y hệt, thiếu lời giải.
Thống kê: phân bố vị trí đáp án, tỉ lệ đáp án là phương án dài nhất, tỉ lệ câu trùng.
