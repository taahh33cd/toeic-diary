-- Tuỳ chỉnh Học / Ôn từ vựng của từng người (lib/vocab/settings.ts).
-- Một dòng JSON mỗi tài khoản, dùng chung mọi bộ thẻ và mọi máy.
CREATE TABLE IF NOT EXISTS vocab_user_settings (
  user_id    text PRIMARY KEY,
  settings   jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE vocab_user_settings ENABLE ROW LEVEL SECURITY;
