-- Web admin (/hq): admin tổng (role admin) + sub-admin (role staff).
--   hq_members : sub-admin do admin tổng tạo; perms = quyền được cấp thêm;
--                disabled = đã khoá (cũng dùng để khoá tài khoản admin khác)
--   hq_audit   : nhật ký thao tác trong web admin
--   vocab_decks.review_* : hàng chờ duyệt. Bản đang chờ là cột sheet; với bộ đã
--                đăng, học viên vẫn thấy thẻ cũ tới khi được duyệt.
CREATE TABLE IF NOT EXISTS hq_members (
  user_id              text PRIMARY KEY,
  email                text NOT NULL,
  name                 text NOT NULL,
  perms                text[] NOT NULL DEFAULT '{}',
  disabled             boolean NOT NULL DEFAULT false,
  must_change_password boolean NOT NULL DEFAULT true,
  created_by           text,
  created_at           timestamptz NOT NULL DEFAULT now(),
  updated_at           timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE hq_members ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS hq_audit (
  id          bigserial PRIMARY KEY,
  actor_id    text NOT NULL,
  action      text NOT NULL,
  deck_id     text,
  target_user text,
  detail      jsonb,
  at          timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE hq_audit ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS hq_audit_at_idx ON hq_audit (at DESC);
CREATE INDEX IF NOT EXISTS hq_audit_actor_idx ON hq_audit (actor_id, at DESC);

ALTER TABLE vocab_decks
  ADD COLUMN IF NOT EXISTS review_status text,          -- null | pending | returned
  ADD COLUMN IF NOT EXISTS review_note text,            -- ghi chú khi trả lại
  ADD COLUMN IF NOT EXISTS review_requested_by text,
  ADD COLUMN IF NOT EXISTS review_requested_at timestamptz,
  ADD COLUMN IF NOT EXISTS last_edited_by text;
