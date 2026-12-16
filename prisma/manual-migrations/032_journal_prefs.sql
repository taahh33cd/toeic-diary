-- 032: Tuỳ chỉnh giao diện nhật ký (tên cuốn sổ, màu, kiểu giấy, chữ tiêu đề).
-- Một object JSON, kiểm tra bằng parsePrefs (lib/journal/prefs.ts). Rỗng = đọc journal_theme cũ.
-- ĐÃ ÁP DỤNG qua Supabase MCP trên project tcpolxjxtgptbzpbtwvq (2026-12-16).

ALTER TABLE profiles ADD COLUMN IF NOT EXISTS journal_prefs JSONB;
