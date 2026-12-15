# Thi thử theo set có bấm giờ — /reading-practice (Đợt 2)

## Vì sao

Part 7 khó vì thời gian. Bài lẻ có bấm giờ nhưng không tạo áp lực phân bổ giờ cho nhiều bài liên tiếp như đề thật.
Set = nhiều bài nối nhau, một đồng hồ chung, nộp một lần.

## Đã chốt với chủ dự án

- **Set ngẫu nhiên** mỗi lần, ưu tiên bài chưa đọc; so tiến bộ theo mức, không theo từng set.
- **Hết giờ tự nộp** như thi thật; câu chưa làm tính sai.
- **Giao diện như màn luyện Reading** (chia đôi bài đọc / câu hỏi, 2 tab trên điện thoại dọc).
- **Cách làm 1:** màn set mới; tách khung bài đọc + khung câu hỏi (kèm giải thích, lưu từ vựng) ra component dùng
  chung cho cả màn bài lẻ và màn set.

## Quyết định của người làm (đã báo, chủ dự án không phản đối)

- 3 mức: Khởi động = 3 đơn; Nửa Part 7 = 5 đơn + 1 đôi + 1 ba; Trọn Part 7 = 10 đơn + 2 đôi + 3 ba. Giờ = số câu × 60s.
  Thứ tự trong set: đơn → đôi → ba (như đề thật).
- Chọn bài: theo từng loại, bài chưa làm xáo ngẫu nhiên trước, thiếu thì lấy bài đã làm (xáo).
- URL giữ set: `/reading-practice/set/<level>?ids=a,b,c`. Không có/sai `ids` → server chọn và chuyển hướng.
- Làm tiếp: đáp án, giờ đã dùng, bài đang xem lưu localStorage theo set; dashboard có nút "Làm tiếp" nếu còn set dở
  của mức đó. Đồng hồ không chạy khi trang đóng.
- Có tạm dừng che bài như bài lẻ. Không có quiz từ vựng trước bài và bài tập sau đọc trong set.
- Lưu khi nộp (server chấm, không tin điểm client): mỗi bài có ≥ 1 câu trả lời → 1 dòng `reading_attempts`
  (score theo bài, `duration_seconds` = thời gian bài đó đang mở); thêm bảng `reading_set_attempts`
  (level, passage_ids, correct, total, duration_seconds, time_limit_seconds, timed_out, completed_at).
  Migration tay `031_reading_set_attempts.sql`, áp qua Supabase MCP, RLS bật không policy (như bảng attempts khác).
- Màn kết quả: điểm tổng, giờ dùng / giờ cho phép, nhãn "Hết giờ" nếu tự nộp, % từng bài + giờ từng bài, % theo dạng
  câu trong set, xem lại từng bài kèm giải thích, "Làm set mới cùng mức", "Về tổng quan".
- Dashboard: khối "Luyện theo set" (nâu, như mockup) trên phần Chọn bài: 3 ô mức, mỗi ô có tốt nhất (đúng/tổng ·
  thời gian) và số lần đã làm.

## Không làm

Set cố định, bảng xếp hạng, lưu set dở lên server, đổi màn bài lẻ ngoài phần tách component.
