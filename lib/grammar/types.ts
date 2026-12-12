export interface ExplanationOptions {
  intro?: string;
  A?: string;
  B?: string;
  C?: string;
  D?: string;
}

export interface GrammarQuestion {
  id: string;
  question: string;
  options: Record<string, string>;
  correct_answer: string;
  grammar_type: string;
  explanation_reason: string;
  explanation_grammar: string;
  translation: string;
  core_vocabulary: Array<{ word: string; type: string; meaning: string }>;
  /**
   * Bậc khó do scripts/grammar/build-questions.mjs gán, theo phân vị toàn bank.
   *
   * Trừ thẻ bật `ramped`: thẻ đó xếp hạng câu theo bậc ngữ pháp rồi chia ba
   * phần đều TRONG NỘI BỘ THẺ, để nhãn của câu không cãi nhau với thứ tự đề.
   * Nghĩa là nhãn của thẻ ramped không so sánh được với nhãn của thẻ khác.
   */
  difficulty?: "easy" | "medium" | "hard";
  /**
   * Giải thích viết lại theo từng đáp án (lib/grammar/explanation-rewrites.ts),
   * server gắn vào trước khi gửi xuống client. Có trường này thì giao diện dùng
   * nó thay cho việc tự tách explanation_reason.
   */
  explanation_options?: ExplanationOptions;
  // Allow extra fields present in raw data
  [key: string]: unknown;
}

export interface TopicConfig {
  id: string;
  slug: string;
  name: string;
  /**
   * Đề của thẻ này đã được rải lại cho độ khó tăng dần từ test 1 đến test cuối
   * (scripts/grammar/build-questions.mjs). Bật cờ thì THỨ TỰ ĐỀ CHÍNH LÀ thứ tự
   * độ khó, nên nhãn Dễ/TB/Khó của đề lấy theo vị trí thay vì so điểm với các
   * thẻ khác — xem test-difficulty.ts.
   *
   * Phải đặt NGAY TRƯỚC testSizes: build-questions.mjs đọc lại file này bằng
   * regex và chỉ tìm cờ ở đó (script có kiểm tra, đặt sai chỗ là nó dừng).
   */
  ramped?: boolean;
  testSizes: number[];
  emoji: string;
  color: string;
}

export interface QuizResumeState {
  answers: Record<string, string>;
  elapsed: number;
  savedAt: number;
}

/**
 * Lịch sử làm bài server gửi xuống màn hình kết quả (QuizResult).
 * Tính từ lib/grammar/dashboard.ts ở trang đề / trang ôn câu sai.
 */
export interface QuizHistory {
  /** Độ khó cả đề (lib/grammar/test-difficulty.ts) */
  testDifficulty?: "easy" | "medium" | "hard";
  /** Số đề của chủ điểm — để gợi ý "Làm Test kế" */
  totalTests?: number;
  /** % lần gần nhất làm chính đề này, null nếu chưa làm */
  prevPct?: number | null;
  /** Số lần đã nộp đề này trước lượt hiện tại */
  attemptsBefore?: number;
  /** % đúng của chủ điểm trước lượt này = topicCorrect / topicAnswered */
  topicCorrect?: number;
  topicAnswered?: number;
  /** Câu trong đề này đã từng làm đúng trước đây */
  everCorrectIds?: string[];
  /** Chế độ ôn: số câu còn trong ngân hàng của chủ điểm trước lượt này */
  bankOpen?: number;
}

/**
 * Bản gọn của một câu hỏi — chỉ hai trường cần để đếm và chia đề.
 * Dùng cho các trang chỉ thống kê (xem question-index.generated.ts).
 */
export interface GrammarQuestionIndex {
  id: string;
  grammar_type: string;
  /** Cần cho test-difficulty.ts tính nhãn độ khó cả đề */
  difficulty?: "easy" | "medium" | "hard";
}
