-- 033: Ngôn ngữ giao diện (VI/EN) của học viên. Rỗng = tiếng Việt.
-- Spec: docs/superpowers/specs/2026-12-16-ui-language-design.md
-- ĐÃ ÁP DỤNG qua Supabase MCP trên project tcpolxjxtgptbzpbtwvq (2026-12-16).

ALTER TABLE profiles ADD COLUMN IF NOT EXISTS ui_locale TEXT;
