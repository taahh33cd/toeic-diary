-- Mục tiêu của nhật ký tự học, lưu theo tài khoản (học viên có mã vẫn dùng
-- mục tiêu trên Firebase). Điểm mục tiêu dùng cột có sẵn toeic_target.
ALTER TABLE profiles
  ADD COLUMN IF NOT EXISTS goal_exam_month      text,        -- 'YYYY-MM', tháng dự thi
  ADD COLUMN IF NOT EXISTS goal_minutes_per_day integer,     -- số phút học mỗi ngày đã chọn
  ADD COLUMN IF NOT EXISTS goal_start_score     integer,     -- điểm lúc bắt đầu (tự khai hoặc từ bài kiểm tra)
  ADD COLUMN IF NOT EXISTS goal_set_at          timestamptz; -- null = chưa qua màn "Lần đầu mở nhật ký"
