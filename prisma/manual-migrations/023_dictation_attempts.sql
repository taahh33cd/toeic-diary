-- 023_dictation_attempts.sql — Nhật ký từng lần nộp bài nghe chép (docs/dictation-dashboard-spec.md).
--
-- Chạy tay trên Supabase. An toàn khi chạy lại (IF NOT EXISTS).
-- Đã chạy qua Supabase MCP trên project tcpolxjxtgptbzpbtwvq.
--   user_progress chỉ giữ lần nộp cuối (học viên làm lại tới khi ≥70), nên không biết
--   họ nghe sai gì. Bảng này giữ mọi lần nộp; mistakes = chữ gõ SAI Ở LẦN THỬ ĐẦU của
--   từng chỗ trống/từ: [{ "e": "đáp án", "g": "học viên gõ" }]. Phân loại lỗi làm lúc đọc
--   (lib/dictation/mistakes.ts) để đổi cách phân loại không phải sửa dữ liệu.
--   Chỉ đọc/ghi qua Prisma ở server (RLS bật, không có policy).

CREATE TABLE IF NOT EXISTS dictation_attempts (
  id                 TEXT         PRIMARY KEY,
  user_id            TEXT         NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  lesson_id          TEXT         NOT NULL REFERENCES lessons(id) ON DELETE CASCADE,
  part               INTEGER      NOT NULL,
  level              INTEGER      NOT NULL,
  attempt_no         INTEGER      NOT NULL,
  score              INTEGER      NOT NULL,
  total              INTEGER      NOT NULL,
  mistakes           JSONB        NOT NULL DEFAULT '[]'::jsonb,
  time_spent_seconds INTEGER,
  created_at         TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS dictation_attempts_user_created_idx ON dictation_attempts (user_id, created_at);
ALTER TABLE dictation_attempts ENABLE ROW LEVEL SECURITY;
