-- Xưởng soạn bộ (web admin /hq): bộ thư viện do admin soạn bằng 5 cột rồi đăng.
--   library_status : null = bộ thường | draft | published | archived
--   sheet          : 5 cột thô admin đang soạn {word,pos,ipa,meaning,example}; lưu nháp ở đây
--   sheet_dirty    : bản soạn khác bản đang đăng (bộ đã đăng sửa tiếp nhưng chưa bấm cập nhật)
--   publish_at     : hẹn giờ; thư viện chỉ hiện bộ khi publish_at <= now()
--   notify_pending : còn phải gửi push "Bộ mới" khi tới giờ (cron daily-student gửi)
ALTER TABLE vocab_decks
  ADD COLUMN IF NOT EXISTS library_status text,
  ADD COLUMN IF NOT EXISTS sheet jsonb,
  ADD COLUMN IF NOT EXISTS sheet_dirty boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS publish_at timestamptz,
  ADD COLUMN IF NOT EXISTS published_at timestamptz,
  ADD COLUMN IF NOT EXISTS notify_pending boolean NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS vocab_decks_library_status_idx ON vocab_decks (library_status);
CREATE INDEX IF NOT EXISTS vocab_decks_cloned_from_idx ON vocab_decks (cloned_from);
