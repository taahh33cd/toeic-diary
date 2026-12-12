-- BTVN từ vựng dạng gói (Học + Luyện nhớ): tiến độ của từng HV cho từng bộ
-- trong từng BTVN. Khoá theo (user, hw, deck) chứ không theo vị trí mục, để
-- giáo viên đổi thứ tự bài không làm lệch tiến độ.
--   state: { flipped[], learnDone, started, modes{ [quizType]: {first{}, cleared[], done} }, missed{} }
CREATE TABLE IF NOT EXISTS vocab_hw_progress (
  user_id      text NOT NULL,
  hw_id        text NOT NULL,
  deck_id      text NOT NULL,
  student_code text NOT NULL,
  state        jsonb NOT NULL DEFAULT '{}'::jsonb,
  done_at      timestamptz,
  created_at   timestamptz NOT NULL DEFAULT now(),
  updated_at   timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, hw_id, deck_id)
);
ALTER TABLE vocab_hw_progress ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS vocab_hw_progress_hw_idx ON vocab_hw_progress (hw_id, deck_id);
