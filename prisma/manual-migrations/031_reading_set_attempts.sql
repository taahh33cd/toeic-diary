-- 031: Thi thử Reading Part 7 theo set (/reading-practice/set/[level]).
-- Một dòng = một lần nộp set. Điểm từng bài vẫn ghi vào reading_attempts như bài lẻ
-- (chỉ bài có ít nhất 1 câu trả lời); bảng này giữ tổng kết để so theo mức.
-- ĐÃ ÁP DỤNG qua Supabase MCP trên project tcpolxjxtgptbzpbtwvq (2026-12-15).

CREATE TABLE IF NOT EXISTS reading_set_attempts (
  id                  TEXT         PRIMARY KEY,
  user_id             TEXT         NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  level               TEXT         NOT NULL,          -- "warmup" | "half" | "full"
  passage_ids         JSONB        NOT NULL,          -- string[] theo thứ tự trong set
  correct             INTEGER      NOT NULL,
  total               INTEGER      NOT NULL,
  duration_seconds    INTEGER      NOT NULL,          -- thời gian đã dùng (không tính lúc tạm dừng)
  time_limit_seconds  INTEGER      NOT NULL,
  timed_out           BOOLEAN      NOT NULL DEFAULT FALSE,
  completed_at        TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS reading_set_attempts_user_level_idx
  ON reading_set_attempts (user_id, level);

-- Như các bảng attempts khác: chỉ đọc/ghi qua route đã xác thực ⇒ bật RLS, không policy.
ALTER TABLE reading_set_attempts ENABLE ROW LEVEL SECURITY;
