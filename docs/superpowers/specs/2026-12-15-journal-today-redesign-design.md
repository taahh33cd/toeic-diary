# Trang Hôm nay (/journal) — làm lại

Mockup đã duyệt: https://claude.ai/artifact/QbK3zUZE9ob2uk7JGvfCFq

## Vì sao
Trang cũ lặp thông tin (chuỗi ngày, Level, nhịp 7 ngày hiện 2 lần), nói ngược nhau
(khung Mục tiêu "Gần nhất 10" vs ô Điểm "Chưa có điểm"; dải tuần "chưa học" vs chuỗi 2 ngày),
đặt sai tên (ô "Dictation Progress" thật ra đếm Nhật ký lỗi) và quá nhiều chữ.
Mục tiêu: mở sổ là trả lời ngay 3 câu — còn cách đích bao xa, hôm nay làm gì, thầy nói gì.

## Phạm vi
Cả hai bản: học viên có mã (`_dashboard-client.tsx`) và tự học (`SelfToday.tsx`, cả dùng thử).
Hai bản dùng chung bộ khối trong `components/journal/today/`.

## Bố cục (trên → dưới)
1. **Đích đến** — điểm hiện tại (có mã: điểm thi gần nhất từ điểm tự nhập + thi thử online,
   không có thì điểm ước tính; tự học: điểm ước tính, dùng thử thì khoá), thanh bắt đầu → mục tiêu,
   số ngày tới kỳ thi, số điểm cần/ngày, Nghe/Đọc. Có mã: thêm mục tiêu Part tháng (MonthPartGoals) và S&W nếu có.
2. **Hôm nay** — vòng tiến độ x/y, việc cần làm (icon, lý do ngắn, phút), BTVN tick tại chỗ,
   tick hết thì pháo giấy. | **Cột bên**: chuỗi ngày (lửa) + Level/XP còn thiếu; phút học tuần này.
3. **Góc giáo viên** (chỉ có mã) — nhận xét mới nhất, số bài S/W chờ chấm / đã chấm, buổi học tới.
4. **Bản đồ năng lực** Part 1–7 (+ S/W nếu có) — tô dòng yếu nhất, nút "Luyện ngay".
5. **Lỗi hay gặp** | **Tổng kết tuần**.

Bỏ: ô Điểm TOEIC, ô Dictation Progress, ô Tiến độ kỹ năng, dòng "S/W chờ chấm" trong việc,
Cột mốc ở bản tự học (đã có ở trang Tổng kết).

## Màu = ý nghĩa
Cam việc cần làm/CTA · Xanh lá xong/đạt/tiến · Đỏ quá hạn/yếu <60%/đi xuống ·
Vàng cần chú ý 60–74% · Xanh dương từ giáo viên · Xám chưa có dữ liệu.

## Cách làm (đã chọn)
- Bản có mã dùng chung bộ nạp dữ liệu server của bản tự học (`loadSelfProfile`, `loadSelfToday`,
  khoá theo userId) cho năng lực, ước tính, lỗi, phút học, chuỗi ngày, việc gợi ý. Firebase giữ phần
  của giáo viên (BTVN, mục tiêu, lịch, nhận xét, điểm tự nhập).
- Hiệu ứng bằng CSS keyframes + một hook đếm số; tắt hết khi `prefers-reduced-motion`.
- Việc của bản tự học tự xong theo dữ liệu (không tick tay); BTVN bản có mã tick được như cũ.

## Lệch so với mockup (quyết định của người làm)
- Biểu đồ phút học là "Tuần này" (T2→CN) cho khớp Tổng kết tuần, không phải "7 ngày qua".
- Không hiện "+40 XP" khi xong việc (hệ thống không cộng khoản này).
