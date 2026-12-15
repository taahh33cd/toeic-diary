-- Giao ôn tập một bộ từ + cuộc đua trên lớp (lib/vocab/review-run.ts).
-- Một "run" = một lần giao ôn: tạo kèm một BTVN gói (skipLearn) cho lớp/HV,
-- có mã 5 số để vào nhanh bằng QR. Điểm từng HV nằm ở vocab_review_players.
CREATE TABLE IF NOT EXISTS vocab_review_runs (
  id             text PRIMARY KEY,
  code           text NOT NULL,
  deck_id        text NOT NULL,
  teacher_id     text NOT NULL,
  title          text NOT NULL,
  hw_id          text NOT NULL,
  modes          text[] NOT NULL DEFAULT '{}',
  learn          boolean NOT NULL DEFAULT false,
  words          text[] NOT NULL DEFAULT '{}',
  class_ids      text[] NOT NULL DEFAULT '{}',
  codes          text[] NOT NULL DEFAULT '{}',
  status         text NOT NULL DEFAULT 'lobby',
  time_limit_sec integer,
  started_at     timestamptz,
  ended_at       timestamptz,
  created_at     timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE vocab_review_runs ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS vocab_review_runs_code_idx ON vocab_review_runs (code, status);
CREATE INDEX IF NOT EXISTS vocab_review_runs_teacher_idx ON vocab_review_runs (teacher_id, created_at DESC);

CREATE TABLE IF NOT EXISTS vocab_review_players (
  run_id       text NOT NULL,
  user_id      text NOT NULL,
  student_code text NOT NULL,
  name         text NOT NULL,
  score        integer NOT NULL DEFAULT 0,
  answered     integer NOT NULL DEFAULT 0,
  correct      integer NOT NULL DEFAULT 0,
  streak       integer NOT NULL DEFAULT 0,
  best_streak  integer NOT NULL DEFAULT 0,
  progress     integer NOT NULL DEFAULT 0,
  wrong        jsonb NOT NULL DEFAULT '{}'::jsonb,
  live         boolean NOT NULL DEFAULT false,
  joined_at    timestamptz NOT NULL DEFAULT now(),
  finished_at  timestamptz,
  updated_at   timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (run_id, user_id)
);
ALTER TABLE vocab_review_players ENABLE ROW LEVEL SECURITY;
