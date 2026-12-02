-- 022_khoa0_subscription.sql — Gói Tự luyện (Khoá 0) chuyển sang thuê bao theo tháng.
--
-- Chạy tay trên Supabase. An toàn khi chạy lại (IF NOT EXISTS).
-- Đã chạy qua Supabase MCP trên project tcpolxjxtgptbzpbtwvq.
--   profiles.premium_until      → hết hạn Gói Tự luyện (NULL = chưa từng mua gói tháng).
--                                 Người mua 49k trọn đời cũ vẫn nằm ở enrolled_courses chứa 0.
--   course_purchases.plan_months → 1 / 6 / 12; NULL = đơn trọn đời cũ.
--   course_purchases.order_code  → mã đơn số của payOS (đối soát tự động).
--   course_purchases.checkout_url, qr_* → link/QR payOS để mở lại đơn đang chờ.

ALTER TABLE profiles ADD COLUMN IF NOT EXISTS premium_until TIMESTAMPTZ;
ALTER TABLE course_purchases ADD COLUMN IF NOT EXISTS plan_months INTEGER;
ALTER TABLE course_purchases ADD COLUMN IF NOT EXISTS order_code BIGINT;
ALTER TABLE course_purchases ADD COLUMN IF NOT EXISTS checkout_url TEXT;
ALTER TABLE course_purchases ADD COLUMN IF NOT EXISTS qr_bank_bin TEXT;
ALTER TABLE course_purchases ADD COLUMN IF NOT EXISTS qr_account_number TEXT;
ALTER TABLE course_purchases ADD COLUMN IF NOT EXISTS qr_account_name TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS course_purchases_order_code_key ON course_purchases(order_code);
