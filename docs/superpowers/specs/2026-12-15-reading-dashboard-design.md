# Dashboard /reading-practice — Đợt 1

Mockup đã duyệt: `docs/mockups/reading-dashboard.html` (bỏ khối "Luyện theo set", để Đợt 2).

## Vì sao

Part 7 khó nhất ở **thời gian** (54 câu ~55 phút) và **dạng câu hỏi**. Trang hiện tại chỉ có 3 ô số và
3 dòng loại bài; muốn chọn bài phải vào từng loại. Dashboard cần trả lời: đọc bài nào tiếp, đọc có kịp giờ
không, hay sai dạng nào. Phần lớn người mở trang là người mới (11 người từng làm, 3 người trong 30 ngày) nên
trạng thái chưa có dữ liệu phải đẹp và có ích.

## Mục tiêu / không làm

- Làm: hero + 4 KPI, cột trái dính (Nên đọc tiếp, Tốc độ đọc, Dạng câu hỏi, Hoạt động 28 ngày), cột phải chọn
  bài (tab đơn/đôi/ba, lọc Tất cả/Chưa làm/Dưới 50%, nhóm loại văn bản có % đúng), chuyển động vừa phải, sửa
  streak theo giờ VN.
- Không làm: thi thử theo set (Đợt 2), đổi DB, đổi trang làm bài, đổi trang Tiến độ.
- Phản mục tiêu: chậm trang (giữ 1 lượt truy vấn gọn), chuyển động gây rối hoặc chạy khi người dùng bật giảm
  chuyển động.

## Cách làm (đã chọn)

Các cách đã cân nhắc: (a) 2 cột kiểu Dictation, (b) xếp dọc kiểu Ngữ pháp, (c) lai. Chọn (a): Reading là luồng
"chọn bài → làm", danh sách 105 bài cần ở ngay trang; số liệu phân tích để cột trái dính. Người dùng đã duyệt.

- **Tính số liệu thuần** ở `lib/reading/dashboard.ts` (không đụng Prisma) + `lib/reading/question-kind.ts`
  (đoán dạng câu từ chữ của đề: Chi tiết, Suy luận, Ý chính/mục đích, NOT true, Đồng nghĩa, Chèn câu). Kiểm bằng
  script `scripts/reading-practice/check-dashboard.ts` (node:assert, chạy bằng tsx).
- `answers` lưu dạng `{"0":"B","1":"C"}`, chỉ số = vị trí câu theo `orderIndex` tăng dần. Câu bỏ trống không tính
  vào % theo dạng.
- % theo dạng và % theo loại văn bản chỉ lấy **lần đầu** làm mỗi bài (làm lại ngay thường ~100%, làm lệch số).
  Dạng có < 5 câu gắn nhãn "ít dữ liệu".
- Tốc độ = `durationSeconds / số câu`, chỉ lượt có giờ. 10 lượt gần nhất so với 10 lượt trước đó (cần ≥ 3 lượt
  trước mới hiện so sánh). Chuẩn 60s/câu.
- Bài nên đọc tiếp: chưa có dữ liệu → bài đơn đầu tiên. Có dạng yếu (≥ 5 câu, < 80%) → bài chưa làm có nhiều câu
  dạng đó nhất (hoà thì theo thứ tự đơn→đôi→ba, orderIndex). Không có dạng yếu → bài chưa làm tiếp theo theo
  thứ tự. Làm hết → bài điểm tốt nhất thấp nhất. Kèm nút "Làm lại" bài có điểm tốt nhất < 50 thấp nhất.
- `/reading-practice/[type]` chuyển hướng về `/reading-practice?tab=<type>`; nút quay lại ở trang làm bài trỏ về
  đó. Link bài giữ `?cat=` như cũ để nút "bài tiếp" vẫn đi theo nhóm.
- Chuyển động bằng CSS (hiện dần lần lượt, thanh chạy bằng `scaleX`), số đếm chạy bằng 1 client component nhỏ;
  tất cả tắt khi `prefers-reduced-motion`.
- Màn < 1024px: xếp chồng, cột trái không dính.

## Để người làm tự quyết

Tách component, tên class CSS, thời lượng chuyển động cụ thể.
