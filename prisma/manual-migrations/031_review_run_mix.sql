-- Giao ôn nhiều bộ một lúc: bài gộp nhớ các bộ gốc (lib/vocab/review-run.ts)
ALTER TABLE vocab_review_runs ADD COLUMN IF NOT EXISTS mix_of text[] NOT NULL DEFAULT '{}';
