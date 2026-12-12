# Khoá 0 — mô hình subscription (chốt 12/2026)

Spec đã thống nhất với chủ web. Giá + định hướng marketing: `docs/marketing.md`.

## Gói & quyền truy cập
- Tên hiển thị: **Gói Tự luyện** (trong code vẫn là Khoá 0, course id 0).
- 3 gói: 1 / 6 / 12 tháng. Gói 12 tháng gắn nhãn "Khuyên dùng" (~25k/tháng).
- Gia hạn cộng nối tiếp vào ngày hết hạn hiện tại (không mất ngày còn lại).
- Người đang có Khoá 0 trọn đời (49k cũ): giữ trọn đời.
- Miễn phí không giới hạn như cũ: admin/teacher, HV nội bộ (có `studentCode`), HV khoá 1–3.
- User miễn phí: giữ 120 phút dùng thử trọn đời. Không có trial riêng.
- Hết hạn: vẫn xem lịch sử/kết quả cũ, chỉ khoá làm bài mới. Không có ngày ân hạn.
- Chấm Writing/Speaking bằng AI: giới hạn 20 bài/tháng. Bài nộp giáo viên chấm tay: không thuộc Khoá 0.
- Nhắc gia hạn: thông báo trên web, trước 3 ngày và vào ngày hết hạn.

## Thanh toán
- Đối soát tự động (bỏ duyệt tay). Đã chốt: payOS + tài khoản cá nhân KienlongBank (miễn phí, có webhook).
- Không làm mã giảm giá.

## Không làm / để sau
- Affiliate: để sau; định hướng cho HV hiện tại làm affiliate.
- Khoá 0 và Khoá 2 tách biệt — không trừ tiền chéo.

## Trang home
- Khung Khoá 0 lớn với 3 gói + nút CTA nổi bật, cho khách và user miễn phí.
- User đang có gói: ẩn khung bán, thay bằng "Còn X ngày".

## Vận hành (code)
- Dữ liệu: `profiles.premium_until` (hạn gói), `course_purchases.plan_months` / `order_code` (payOS). Migration: `prisma/manual-migrations/022_khoa0_subscription.sql`.
- Quyền: `lib/access.ts` (`hasActiveSubscription`, `hasTeacherSupport`). Hạn mức AI: `lib/submissions/quota.ts`.
- Giá/gói: `lib/payment/khoa0-plans.ts`. Kích hoạt đơn: `lib/payment/grant.ts`. Nhắc gia hạn: `lib/payment/reminders.ts` (cron daily-student).
- payOS bật khi Vercel có đủ `PAYOS_CLIENT_ID`, `PAYOS_API_KEY`, `PAYOS_CHECKSUM_KEY`. Webhook: `https://toeic-dictation-diary.vercel.app/api/payment/payos/webhook`. Chưa có khoá thì tự rơi về chuyển khoản Techcombank + admin duyệt ở `/admin/purchases`.
