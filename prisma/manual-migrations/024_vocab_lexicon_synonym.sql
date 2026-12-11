-- 024_vocab_lexicon_synonym.sql — Game "Săn từ đồng nghĩa" (Part 7 paraphrase).
--
-- Chạy tay trên Supabase. An toàn khi chạy lại (IF NOT EXISTS).
-- Đã chạy qua Supabase MCP trên project tcpolxjxtgptbzpbtwvq.
--   vocab_lexicon.synonym: câu hỏi do AI soạn một lần cho mỗi từ, dùng chung mọi học viên
--     {"sentence": "...", "answer": "...", "distractors": ["..","..",".."], "note": "..."}
--     hoặc {"none": true} khi từ không có đồng nghĩa dùng được (để khỏi gọi AI lại).

ALTER TABLE vocab_lexicon ADD COLUMN IF NOT EXISTS synonym JSONB;
