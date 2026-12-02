-- 021_grammar_attempt_kind.sql — Đánh dấu lượt ôn trong grammar_attempts.
--
-- Chạy tay trên Supabase. An toàn khi chạy lại (IF NOT EXISTS).
-- Đã chạy qua Supabase MCP trên project tcpolxjxtgptbzpbtwvq.
--   kind = NULL     → làm cả đề (/grammar/[topic]/[test])
--   kind = 'retry'  → "Ôn X câu sai" ngay sau khi nộp đề (tập con của đề)
--   kind = 'review' → ôn từ ngân hàng câu sai (/grammar/review/[topic])
--   Dashboard /grammar chỉ tính điểm đề và xu hướng trên kind = NULL.

ALTER TABLE grammar_attempts ADD COLUMN IF NOT EXISTS kind TEXT;
