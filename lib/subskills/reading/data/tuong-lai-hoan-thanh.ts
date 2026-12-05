import type { Part5Level } from "@/lib/subskills/reading/types";

export const tuongLaiHoanThanhLevels: Part5Level[] = [
  // ── L1: Tense Recognition ─────────────────────────────────────────────────────
  {
    level: 1,
    slug: "l1",
    name: "Nhận diện thì",
    nameEn: "Tense Recognition",
    description: "Đọc câu và xác định đây là thì gì?",
    instruction:
      "Đọc từng câu và chọn tên thì đúng. Chú ý dạng will have + V3 và mốc 'by + thời điểm tương lai'.",
    difficulty: "easy",
    passThreshold: 80,
    questions: [
      {
        kind: "mcq",
        id: "tlht-l1-q01",
        sentence: "By next June, the company will have opened three new branches.",
        translation: "Đến tháng Sáu năm sau, công ty sẽ mở xong ba chi nhánh mới.",
        grammarHint: "Chú ý: 'will have opened' (will have + V3) → Tương lai hoàn thành",
        question: "Câu trên thuộc thì nào?",
        options: {
          A: "Tương lai hoàn thành (will have + V3)",
          B: "Tương lai đơn (will + V)",
          C: "Tương lai tiếp diễn (will be + V-ing)",
          D: "Hiện tại hoàn thành (have/has + V3)",
        },
        correct: "A",
        explanation:
          "'will have opened' có dạng will have + V3 → Tương lai hoàn thành.",
        explanationVi:
          "Nhận diện bằng cấu trúc will have + V3. Thì này diễn tả hành động sẽ hoàn tất trước một mốc trong tương lai.",
      },
      {
        kind: "mcq",
        id: "tlht-l1-q02",
        sentence: "By the end of this year, we will have hired 50 new staff members.",
        translation: "Đến cuối năm nay, chúng tôi sẽ tuyển được 50 nhân viên mới.",
        grammarHint: "Chú ý: 'will have hired' (will have + V3) → Tương lai hoàn thành",
        question: "Câu trên thuộc thì nào?",
        options: {
          A: "Tương lai tiếp diễn (will be + V-ing)",
          B: "Hiện tại hoàn thành (have/has + V3)",
          C: "Tương lai hoàn thành (will have + V3)",
          D: "Quá khứ hoàn thành (had + V3)",
        },
        correct: "C",
        explanation:
          "'will have hired' có dạng will have + V3 → Tương lai hoàn thành.",
        explanationVi:
          "Nhận diện bằng cấu trúc will have + V3. Thì này diễn tả hành động sẽ hoàn tất trước một mốc trong tương lai.",
      },
      {
        kind: "mcq",
        id: "tlht-l1-q03",
        sentence: "The renovation will have been completed by the time you return.",
        translation: "Đến lúc bạn quay lại thì việc cải tạo sẽ được hoàn tất.",
        grammarHint: "Chú ý: 'will have been completed' (will have been + V3) → Tương lai hoàn thành (bị động)",
        question: "Câu trên thuộc thì nào?",
        options: {
          A: "Hiện tại hoàn thành (have/has + V3)",
          B: "Tương lai hoàn thành (will have + V3)",
          C: "Quá khứ hoàn thành (had + V3)",
          D: "Tương lai hoàn thành tiếp diễn (will have been + V-ing)",
        },
        correct: "B",
        explanation:
          "'will have been completed' có dạng will have been + V3 → Tương lai hoàn thành (bị động).",
        explanationVi:
          "Nhận diện bằng cấu trúc will have been + V3. Bị động vì chủ ngữ nhận hành động. Thì này diễn tả hành động sẽ hoàn tất trước một mốc trong tương lai.",
      },
      {
        kind: "mcq",
        id: "tlht-l1-q04",
        sentence: "By 2030, the city will have built a new subway line.",
        translation: "Đến năm 2030, thành phố sẽ xây xong một tuyến tàu điện ngầm mới.",
        grammarHint: "Chú ý: 'will have built' (will have + V3) → Tương lai hoàn thành",
        question: "Câu trên thuộc thì nào?",
        options: {
          A: "Quá khứ hoàn thành (had + V3)",
          B: "Tương lai hoàn thành tiếp diễn (will have been + V-ing)",
          C: "Tương lai đơn (will + V)",
          D: "Tương lai hoàn thành (will have + V3)",
        },
        correct: "D",
        explanation:
          "'will have built' có dạng will have + V3 → Tương lai hoàn thành.",
        explanationVi:
          "Nhận diện bằng cấu trúc will have + V3. Thì này diễn tả hành động sẽ hoàn tất trước một mốc trong tương lai.",
      },
      {
        kind: "mcq",
        id: "tlht-l1-q05",
        sentence: "By Friday, the team will have finished the first draft.",
        translation: "Đến thứ Sáu, nhóm sẽ làm xong bản nháp đầu tiên.",
        grammarHint: "Chú ý: 'will have finished' (will have + V3) → Tương lai hoàn thành",
        question: "Câu trên thuộc thì nào?",
        options: {
          A: "Tương lai hoàn thành tiếp diễn (will have been + V-ing)",
          B: "Tương lai đơn (will + V)",
          C: "Tương lai hoàn thành (will have + V3)",
          D: "Tương lai tiếp diễn (will be + V-ing)",
        },
        correct: "C",
        explanation:
          "'will have finished' có dạng will have + V3 → Tương lai hoàn thành.",
        explanationVi:
          "Nhận diện bằng cấu trúc will have + V3. Thì này diễn tả hành động sẽ hoàn tất trước một mốc trong tương lai.",
      },
      {
        kind: "mcq",
        id: "tlht-l1-q06",
        sentence: "By the time the guests arrive, the caterers will have set up the tables.",
        translation: "Lúc khách đến, bên phục vụ tiệc sẽ bày xong bàn.",
        grammarHint: "Chú ý: 'will have set up' (will have + V3) → Tương lai hoàn thành",
        question: "Câu trên thuộc thì nào?",
        options: {
          A: "Tương lai hoàn thành (will have + V3)",
          B: "Tương lai đơn (will + V)",
          C: "Tương lai tiếp diễn (will be + V-ing)",
          D: "Hiện tại hoàn thành (have/has + V3)",
        },
        correct: "A",
        explanation:
          "'will have set up' có dạng will have + V3 → Tương lai hoàn thành.",
        explanationVi:
          "Nhận diện bằng cấu trúc will have + V3. Thì này diễn tả hành động sẽ hoàn tất trước một mốc trong tương lai.",
      },
      {
        kind: "mcq",
        id: "tlht-l1-q07",
        sentence: "The report will have been reviewed by the board before the meeting.",
        translation: "Báo cáo sẽ được hội đồng xem xong trước cuộc họp.",
        grammarHint: "Chú ý: 'will have been reviewed' (will have been + V3) → Tương lai hoàn thành (bị động)",
        question: "Câu trên thuộc thì nào?",
        options: {
          A: "Tương lai tiếp diễn (will be + V-ing)",
          B: "Hiện tại hoàn thành (have/has + V3)",
          C: "Quá khứ hoàn thành (had + V3)",
          D: "Tương lai hoàn thành (will have + V3)",
        },
        correct: "D",
        explanation:
          "'will have been reviewed' có dạng will have been + V3 → Tương lai hoàn thành (bị động).",
        explanationVi:
          "Nhận diện bằng cấu trúc will have been + V3. Bị động vì chủ ngữ nhận hành động. Thì này diễn tả hành động sẽ hoàn tất trước một mốc trong tương lai.",
      },
      {
        kind: "mcq",
        id: "tlht-l1-q08",
        sentence: "By next month, Ms. Cruz will have worked here for ten years.",
        translation: "Đến tháng sau, cô Cruz sẽ làm ở đây tròn mười năm.",
        grammarHint: "Chú ý: 'will have worked' (will have + V3) → Tương lai hoàn thành",
        question: "Câu trên thuộc thì nào?",
        options: {
          A: "Hiện tại hoàn thành (have/has + V3)",
          B: "Tương lai hoàn thành (will have + V3)",
          C: "Quá khứ hoàn thành (had + V3)",
          D: "Tương lai hoàn thành tiếp diễn (will have been + V-ing)",
        },
        correct: "B",
        explanation:
          "'will have worked' có dạng will have + V3 → Tương lai hoàn thành.",
        explanationVi:
          "Nhận diện bằng cấu trúc will have + V3. Thì này diễn tả hành động sẽ hoàn tất trước một mốc trong tương lai.",
      },
      {
        kind: "mcq",
        id: "tlht-l1-q09",
        sentence: "By tomorrow morning, the servers will have been upgraded.",
        translation: "Đến sáng mai, máy chủ sẽ được nâng cấp xong.",
        grammarHint: "Chú ý: 'will have been upgraded' (will have been + V3) → Tương lai hoàn thành (bị động)",
        question: "Câu trên thuộc thì nào?",
        options: {
          A: "Tương lai hoàn thành (will have + V3)",
          B: "Quá khứ hoàn thành (had + V3)",
          C: "Tương lai hoàn thành tiếp diễn (will have been + V-ing)",
          D: "Tương lai đơn (will + V)",
        },
        correct: "A",
        explanation:
          "'will have been upgraded' có dạng will have been + V3 → Tương lai hoàn thành (bị động).",
        explanationVi:
          "Nhận diện bằng cấu trúc will have been + V3. Bị động vì chủ ngữ nhận hành động. Thì này diễn tả hành động sẽ hoàn tất trước một mốc trong tương lai.",
      },
      {
        kind: "mcq",
        id: "tlht-l1-q10",
        sentence: "By the end of the quarter, sales will have doubled.",
        translation: "Đến cuối quý, doanh số sẽ tăng gấp đôi.",
        grammarHint: "Chú ý: 'will have doubled' (will have + V3) → Tương lai hoàn thành",
        question: "Câu trên thuộc thì nào?",
        options: {
          A: "Tương lai hoàn thành tiếp diễn (will have been + V-ing)",
          B: "Tương lai đơn (will + V)",
          C: "Tương lai hoàn thành (will have + V3)",
          D: "Tương lai tiếp diễn (will be + V-ing)",
        },
        correct: "C",
        explanation:
          "'will have doubled' có dạng will have + V3 → Tương lai hoàn thành.",
        explanationVi:
          "Nhận diện bằng cấu trúc will have + V3. Thì này diễn tả hành động sẽ hoàn tất trước một mốc trong tương lai.",
      },
      {
        kind: "mcq",
        id: "tlht-l1-q11",
        sentence: "By the time you read this email, I will have left for the airport.",
        translation: "Khi bạn đọc email này thì tôi đã ra sân bay rồi.",
        grammarHint: "Chú ý: 'will have left' (will have + V3) → Tương lai hoàn thành",
        question: "Câu trên thuộc thì nào?",
        options: {
          A: "Tương lai đơn (will + V)",
          B: "Tương lai hoàn thành (will have + V3)",
          C: "Tương lai tiếp diễn (will be + V-ing)",
          D: "Hiện tại hoàn thành (have/has + V3)",
        },
        correct: "B",
        explanation:
          "'will have left' có dạng will have + V3 → Tương lai hoàn thành.",
        explanationVi:
          "Nhận diện bằng cấu trúc will have + V3. Thì này diễn tả hành động sẽ hoàn tất trước một mốc trong tương lai.",
      },
      {
        kind: "mcq",
        id: "tlht-l1-q12",
        sentence: "By 5 p.m., the delivery will have reached the warehouse.",
        translation: "Đến 5 giờ chiều, hàng sẽ về tới kho.",
        grammarHint: "Chú ý: 'will have reached' (will have + V3) → Tương lai hoàn thành",
        question: "Câu trên thuộc thì nào?",
        options: {
          A: "Tương lai tiếp diễn (will be + V-ing)",
          B: "Hiện tại hoàn thành (have/has + V3)",
          C: "Quá khứ hoàn thành (had + V3)",
          D: "Tương lai hoàn thành (will have + V3)",
        },
        correct: "D",
        explanation:
          "'will have reached' có dạng will have + V3 → Tương lai hoàn thành.",
        explanationVi:
          "Nhận diện bằng cấu trúc will have + V3. Thì này diễn tả hành động sẽ hoàn tất trước một mốc trong tương lai.",
      },
      {
        kind: "mcq",
        id: "tlht-l1-q13",
        sentence: "By the end of the week, all applications will have been processed.",
        translation: "Đến cuối tuần, mọi hồ sơ sẽ được xử lý xong.",
        grammarHint: "Chú ý: 'will have been processed' (will have been + V3) → Tương lai hoàn thành (bị động)",
        question: "Câu trên thuộc thì nào?",
        options: {
          A: "Hiện tại hoàn thành (have/has + V3)",
          B: "Quá khứ hoàn thành (had + V3)",
          C: "Tương lai hoàn thành (will have + V3)",
          D: "Tương lai hoàn thành tiếp diễn (will have been + V-ing)",
        },
        correct: "C",
        explanation:
          "'will have been processed' có dạng will have been + V3 → Tương lai hoàn thành (bị động).",
        explanationVi:
          "Nhận diện bằng cấu trúc will have been + V3. Bị động vì chủ ngữ nhận hành động. Thì này diễn tả hành động sẽ hoàn tất trước một mốc trong tương lai.",
      },
      {
        kind: "mcq",
        id: "tlht-l1-q14",
        sentence: "By next spring, the factory will have reduced its emissions by 30 percent.",
        translation: "Đến mùa xuân năm sau, nhà máy sẽ giảm 30% lượng khí thải.",
        grammarHint: "Chú ý: 'will have reduced' (will have + V3) → Tương lai hoàn thành",
        question: "Câu trên thuộc thì nào?",
        options: {
          A: "Tương lai hoàn thành (will have + V3)",
          B: "Quá khứ hoàn thành (had + V3)",
          C: "Tương lai hoàn thành tiếp diễn (will have been + V-ing)",
          D: "Tương lai đơn (will + V)",
        },
        correct: "A",
        explanation:
          "'will have reduced' có dạng will have + V3 → Tương lai hoàn thành.",
        explanationVi:
          "Nhận diện bằng cấu trúc will have + V3. Thì này diễn tả hành động sẽ hoàn tất trước một mốc trong tương lai.",
      },
      {
        kind: "mcq",
        id: "tlht-l1-q15",
        sentence: "The contractors will have finished the roof before the rainy season.",
        translation: "Nhà thầu sẽ làm xong mái trước mùa mưa.",
        grammarHint: "Chú ý: 'will have finished' (will have + V3) → Tương lai hoàn thành",
        question: "Câu trên thuộc thì nào?",
        options: {
          A: "Tương lai hoàn thành tiếp diễn (will have been + V-ing)",
          B: "Tương lai đơn (will + V)",
          C: "Tương lai tiếp diễn (will be + V-ing)",
          D: "Tương lai hoàn thành (will have + V3)",
        },
        correct: "D",
        explanation:
          "'will have finished' có dạng will have + V3 → Tương lai hoàn thành.",
        explanationVi:
          "Nhận diện bằng cấu trúc will have + V3. Thì này diễn tả hành động sẽ hoàn tất trước một mốc trong tương lai.",
      },
      {
        kind: "mcq",
        id: "tlht-l1-q16",
        sentence: "By the deadline, every department will have submitted its budget.",
        translation: "Đến hạn chót, mọi phòng ban sẽ nộp xong ngân sách.",
        grammarHint: "Chú ý: 'will have submitted' (will have + V3) → Tương lai hoàn thành",
        question: "Câu trên thuộc thì nào?",
        options: {
          A: "Tương lai đơn (will + V)",
          B: "Tương lai hoàn thành (will have + V3)",
          C: "Tương lai tiếp diễn (will be + V-ing)",
          D: "Hiện tại hoàn thành (have/has + V3)",
        },
        correct: "B",
        explanation:
          "'will have submitted' có dạng will have + V3 → Tương lai hoàn thành.",
        explanationVi:
          "Nhận diện bằng cấu trúc will have + V3. Thì này diễn tả hành động sẽ hoàn tất trước một mốc trong tương lai.",
      },
      {
        kind: "mcq",
        id: "tlht-l1-q17",
        sentence: "By the time the store opens, the staff will have restocked the shelves.",
        translation: "Lúc cửa hàng mở cửa, nhân viên sẽ xếp lại hàng lên kệ xong.",
        grammarHint: "Chú ý: 'will have restocked' (will have + V3) → Tương lai hoàn thành",
        question: "Câu trên thuộc thì nào?",
        options: {
          A: "Tương lai hoàn thành (will have + V3)",
          B: "Tương lai tiếp diễn (will be + V-ing)",
          C: "Hiện tại hoàn thành (have/has + V3)",
          D: "Quá khứ hoàn thành (had + V3)",
        },
        correct: "A",
        explanation:
          "'will have restocked' có dạng will have + V3 → Tương lai hoàn thành.",
        explanationVi:
          "Nhận diện bằng cấu trúc will have + V3. Thì này diễn tả hành động sẽ hoàn tất trước một mốc trong tương lai.",
      },
      {
        kind: "mcq",
        id: "tlht-l1-q18",
        sentence: "By 2027, the company will have expanded into ten countries.",
        translation: "Đến năm 2027, công ty sẽ mở rộng ra mười nước.",
        grammarHint: "Chú ý: 'will have expanded' (will have + V3) → Tương lai hoàn thành",
        question: "Câu trên thuộc thì nào?",
        options: {
          A: "Hiện tại hoàn thành (have/has + V3)",
          B: "Quá khứ hoàn thành (had + V3)",
          C: "Tương lai hoàn thành (will have + V3)",
          D: "Tương lai hoàn thành tiếp diễn (will have been + V-ing)",
        },
        correct: "C",
        explanation:
          "'will have expanded' có dạng will have + V3 → Tương lai hoàn thành.",
        explanationVi:
          "Nhận diện bằng cấu trúc will have + V3. Thì này diễn tả hành động sẽ hoàn tất trước một mốc trong tương lai.",
      },
      {
        kind: "mcq",
        id: "tlht-l1-q19",
        sentence: "By the next board meeting, the new policy will have been approved.",
        translation: "Đến cuộc họp hội đồng tới, chính sách mới sẽ được duyệt.",
        grammarHint: "Chú ý: 'will have been approved' (will have been + V3) → Tương lai hoàn thành (bị động)",
        question: "Câu trên thuộc thì nào?",
        options: {
          A: "Quá khứ hoàn thành (had + V3)",
          B: "Tương lai hoàn thành (will have + V3)",
          C: "Tương lai hoàn thành tiếp diễn (will have been + V-ing)",
          D: "Tương lai đơn (will + V)",
        },
        correct: "B",
        explanation:
          "'will have been approved' có dạng will have been + V3 → Tương lai hoàn thành (bị động).",
        explanationVi:
          "Nhận diện bằng cấu trúc will have been + V3. Bị động vì chủ ngữ nhận hành động. Thì này diễn tả hành động sẽ hoàn tất trước một mốc trong tương lai.",
      },
      {
        kind: "mcq",
        id: "tlht-l1-q20",
        sentence: "By the end of the training, participants will have learned the basics of the software.",
        translation: "Đến cuối khóa, học viên sẽ nắm được những điều cơ bản về phần mềm.",
        grammarHint: "Chú ý: 'will have learned' (will have + V3) → Tương lai hoàn thành",
        question: "Câu trên thuộc thì nào?",
        options: {
          A: "Tương lai hoàn thành tiếp diễn (will have been + V-ing)",
          B: "Tương lai đơn (will + V)",
          C: "Tương lai tiếp diễn (will be + V-ing)",
          D: "Tương lai hoàn thành (will have + V3)",
        },
        correct: "D",
        explanation:
          "'will have learned' có dạng will have + V3 → Tương lai hoàn thành.",
        explanationVi:
          "Nhận diện bằng cấu trúc will have + V3. Thì này diễn tả hành động sẽ hoàn tất trước một mốc trong tương lai.",
      },
    ],
  },
  // ── L2: Time Markers ──────────────────────────────────────────────────────────
  {
    level: 2,
    slug: "l2",
    name: "Dấu hiệu thời gian",
    nameEn: "Time Markers",
    description: "Bấm vào từ/cụm là dấu hiệu nhận biết thì trong câu.",
    instruction:
      "Bấm vào từ/cụm là dấu hiệu nhận biết thì Tương lai hoàn thành.",
    difficulty: "easy",
    passThreshold: 80,
    questions: [
      {
        kind: "highlight",
        id: "tlht-l2-q01",
        sentence: "By next Monday, we will have shipped all the orders.",
        translation: "Đến thứ Hai tuần sau, chúng tôi sẽ giao xong mọi đơn hàng.",
        instruction: "Bấm vào từ/cụm là dấu hiệu nhận biết thì Tương lai hoàn thành.",
        correctWords: ["By", "next", "Monday"],
        explanation:
          "'By' + mốc tương lai → Tương lai hoàn thành.",
      },
      {
        kind: "highlight",
        id: "tlht-l2-q02",
        sentence: "By then, the new manager will have settled in.",
        translation: "Đến lúc đó, quản lý mới sẽ quen việc.",
        instruction: "Bấm vào từ/cụm là dấu hiệu nhận biết thì Tương lai hoàn thành.",
        correctWords: ["By", "then"],
        explanation:
          "'By then' (đến lúc đó, ở tương lai) → Tương lai hoàn thành.",
      },
      {
        kind: "highlight",
        id: "tlht-l2-q03",
        sentence: "By the time you arrive, I will have finished the report.",
        translation: "Lúc bạn đến thì tôi sẽ làm xong báo cáo.",
        instruction: "Bấm vào từ/cụm là dấu hiệu nhận biết thì Tương lai hoàn thành.",
        correctWords: ["By", "the", "time"],
        explanation:
          "'By the time' + hiện tại đơn (you arrive) → mệnh đề chính dùng Tương lai hoàn thành.",
      },
      {
        kind: "highlight",
        id: "tlht-l2-q04",
        sentence: "By the end of 2026, our firm will have opened five stores.",
        translation: "Đến cuối năm 2026, công ty chúng tôi sẽ mở năm cửa hàng.",
        instruction: "Bấm vào từ/cụm là dấu hiệu nhận biết thì Tương lai hoàn thành.",
        correctWords: ["By", "the", "end", "of", "2026"],
        explanation:
          "'By the end of' + mốc tương lai → Tương lai hoàn thành.",
      },
      {
        kind: "highlight",
        id: "tlht-l2-q05",
        sentence: "Before next summer, the city will have repaired every road.",
        translation: "Trước mùa hè năm sau, thành phố sẽ sửa xong mọi con đường.",
        instruction: "Bấm vào từ/cụm là dấu hiệu nhận biết thì Tương lai hoàn thành.",
        correctWords: ["Before", "next", "summer"],
        explanation:
          "'Before' + mốc tương lai → hoàn tất trước mốc đó.",
      },
      {
        kind: "highlight",
        id: "tlht-l2-q06",
        sentence: "Within two years, the company will have paid off its debt.",
        translation: "Trong vòng hai năm, công ty sẽ trả hết nợ.",
        instruction: "Bấm vào từ/cụm là dấu hiệu nhận biết thì Tương lai hoàn thành.",
        correctWords: ["Within", "two", "years"],
        explanation:
          "'Within' + khoảng thời gian → xong trong khoảng đó (tương lai).",
      },
      {
        kind: "highlight",
        id: "tlht-l2-q07",
        sentence: "By tomorrow, the technicians will have fixed the problem.",
        translation: "Đến ngày mai, kỹ thuật viên sẽ sửa xong sự cố.",
        instruction: "Bấm vào từ/cụm là dấu hiệu nhận biết thì Tương lai hoàn thành.",
        correctWords: ["By", "tomorrow"],
        explanation:
          "'By tomorrow' → Tương lai hoàn thành.",
      },
      {
        kind: "highlight",
        id: "tlht-l2-q08",
        sentence: "By 2030, half of our energy will have come from solar power.",
        translation: "Đến năm 2030, một nửa năng lượng của chúng tôi sẽ đến từ điện mặt trời.",
        instruction: "Bấm vào từ/cụm là dấu hiệu nhận biết thì Tương lai hoàn thành.",
        correctWords: ["By", "2030"],
        explanation:
          "'By' + năm tương lai → Tương lai hoàn thành.",
      },
      {
        kind: "highlight",
        id: "tlht-l2-q09",
        sentence: "By the time the store opens, staff will have stocked every shelf.",
        translation: "Lúc cửa hàng mở cửa, nhân viên sẽ xếp đầy mọi kệ.",
        instruction: "Bấm vào từ/cụm là dấu hiệu nhận biết thì Tương lai hoàn thành.",
        correctWords: ["By", "the", "time"],
        explanation:
          "'By the time' + hiện tại đơn → Tương lai hoàn thành.",
      },
      {
        kind: "highlight",
        id: "tlht-l2-q10",
        sentence: "By next week, all employees will have completed their training.",
        translation: "Đến tuần sau, mọi nhân viên sẽ hoàn thành khóa đào tạo.",
        instruction: "Bấm vào từ/cụm là dấu hiệu nhận biết thì Tương lai hoàn thành.",
        correctWords: ["By", "next", "week"],
        explanation:
          "'By next week' → Tương lai hoàn thành.",
      },
      {
        kind: "highlight",
        id: "tlht-l2-q11",
        sentence: "By noon, the team will have contacted every client.",
        translation: "Đến trưa, nhóm sẽ liên hệ xong mọi khách hàng.",
        instruction: "Bấm vào từ/cụm là dấu hiệu nhận biết thì Tương lai hoàn thành.",
        correctWords: ["By", "noon"],
        explanation:
          "'By noon' → Tương lai hoàn thành.",
      },
      {
        kind: "highlight",
        id: "tlht-l2-q12",
        sentence: "By this time next year, I will have graduated.",
        translation: "Giờ này năm sau tôi sẽ tốt nghiệp rồi.",
        instruction: "Bấm vào từ/cụm là dấu hiệu nhận biết thì Tương lai hoàn thành.",
        correctWords: ["By", "this", "time", "next", "year"],
        explanation:
          "'By this time next year' → Tương lai hoàn thành.",
      },
      {
        kind: "highlight",
        id: "tlht-l2-q13",
        sentence: "Before the end of May, we will have launched the app.",
        translation: "Trước cuối tháng Năm, chúng tôi sẽ ra mắt ứng dụng.",
        instruction: "Bấm vào từ/cụm là dấu hiệu nhận biết thì Tương lai hoàn thành.",
        correctWords: ["Before", "the", "end", "of", "May"],
        explanation:
          "'Before the end of May' → hoàn tất trước mốc tương lai.",
      },
      {
        kind: "highlight",
        id: "tlht-l2-q14",
        sentence: "By the deadline, every team will have submitted its plan.",
        translation: "Đến hạn chót, mọi nhóm sẽ nộp xong kế hoạch.",
        instruction: "Bấm vào từ/cụm là dấu hiệu nhận biết thì Tương lai hoàn thành.",
        correctWords: ["By", "the", "deadline"],
        explanation:
          "'By the deadline' → Tương lai hoàn thành.",
      },
      {
        kind: "highlight",
        id: "tlht-l2-q15",
        sentence: "In three months' time, the bridge will have been reopened.",
        translation: "Ba tháng nữa, cây cầu sẽ được thông xe trở lại.",
        instruction: "Bấm vào từ/cụm là dấu hiệu nhận biết thì Tương lai hoàn thành.",
        correctWords: ["In", "three", "months'", "time"],
        explanation:
          "'In three months' time' = sau ba tháng nữa → đã xong vào lúc đó.",
      },
      {
        kind: "highlight",
        id: "tlht-l2-q16",
        sentence: "By 6 o'clock, the guests will have left.",
        translation: "Đến 6 giờ, khách sẽ về hết.",
        instruction: "Bấm vào từ/cụm là dấu hiệu nhận biết thì Tương lai hoàn thành.",
        correctWords: ["By", "6", "o'clock"],
        explanation:
          "'By' + giờ tương lai → Tương lai hoàn thành.",
      },
      {
        kind: "highlight",
        id: "tlht-l2-q17",
        sentence: "By the end of this quarter, sales will have risen sharply.",
        translation: "Đến cuối quý này, doanh số sẽ tăng mạnh.",
        instruction: "Bấm vào từ/cụm là dấu hiệu nhận biết thì Tương lai hoàn thành.",
        correctWords: ["By", "the", "end", "of", "this", "quarter"],
        explanation:
          "'By the end of this quarter' → Tương lai hoàn thành.",
      },
      {
        kind: "highlight",
        id: "tlht-l2-q18",
        sentence: "By Thursday, the printer will have been replaced.",
        translation: "Đến thứ Năm, máy in sẽ được thay.",
        instruction: "Bấm vào từ/cụm là dấu hiệu nhận biết thì Tương lai hoàn thành.",
        correctWords: ["By", "Thursday"],
        explanation:
          "'By Thursday' → Tương lai hoàn thành (bị động).",
      },
      {
        kind: "highlight",
        id: "tlht-l2-q19",
        sentence: "By the next meeting, I will have reviewed your proposal.",
        translation: "Đến buổi họp tới, tôi sẽ xem xong đề xuất của bạn.",
        instruction: "Bấm vào từ/cụm là dấu hiệu nhận biết thì Tương lai hoàn thành.",
        correctWords: ["By", "the", "next", "meeting"],
        explanation:
          "'By the next meeting' → Tương lai hoàn thành.",
      },
      {
        kind: "highlight",
        id: "tlht-l2-q20",
        sentence: "By midnight, the system will have backed up all files.",
        translation: "Đến nửa đêm, hệ thống sẽ sao lưu xong mọi file.",
        instruction: "Bấm vào từ/cụm là dấu hiệu nhận biết thì Tương lai hoàn thành.",
        correctWords: ["By", "midnight"],
        explanation:
          "'By midnight' → Tương lai hoàn thành.",
      },
    ],
  },
  // ── L3: Vietnamese → English ──────────────────────────────────────────────────
  {
    level: 3,
    slug: "l3",
    name: "Kết nối Việt–Anh",
    nameEn: "Vietnamese → English",
    description: "Câu tiếng Việt → chọn dạng động từ đúng bằng tiếng Anh.",
    instruction:
      "Đọc câu tiếng Việt, hiểu ý nghĩa thời gian, rồi chọn dạng động từ tiếng Anh phù hợp.",
    difficulty: "medium",
    passThreshold: 80,
    questions: [
      {
        kind: "mcq",
        id: "tlht-l3-q01",
        sentence: "By next Friday, the team _____ the project.",
        translation: "Đến thứ Sáu tuần sau, nhóm sẽ hoàn thành xong dự án.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "completed",
          B: "has completed",
          C: "is completing",
          D: "will have completed",
        },
        correct: "D",
        explanation:
          "'Đến thứ Sáu tuần sau … xong' → 'will have completed'.",
        explanationVi:
          "Loại: “completed” là Quá khứ đơn · “has completed” là Hiện tại hoàn thành · “is completing” là Hiện tại tiếp diễn.",
      },
      {
        kind: "mcq",
        id: "tlht-l3-q02",
        sentence: "By the time you get here, I _____ dinner.",
        translation: "Khi bạn tới đây thì tôi đã nấu xong bữa tối rồi.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "cooked",
          B: "have cooked",
          C: "will have cooked",
          D: "had cooked",
        },
        correct: "C",
        explanation:
          "'Khi bạn tới (tương lai) thì đã xong' → 'will have cooked'.",
        explanationVi:
          "Loại: “cooked” là Quá khứ đơn · “have cooked” là Hiện tại hoàn thành · “had cooked” là Quá khứ hoàn thành.",
      },
      {
        kind: "mcq",
        id: "tlht-l3-q03",
        sentence: "By 2028, the company _____ its headquarters to Singapore.",
        translation: "Đến năm 2028, công ty sẽ chuyển xong trụ sở sang Singapore.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "will have moved",
          B: "moved",
          C: "has moved",
          D: "had moved",
        },
        correct: "A",
        explanation:
          "Mốc tương lai 2028 + 'xong' → 'will have moved'.",
        explanationVi:
          "Loại: “moved” là Quá khứ đơn · “has moved” là Hiện tại hoàn thành · “had moved” là Quá khứ hoàn thành.",
      },
      {
        kind: "mcq",
        id: "tlht-l3-q04",
        sentence: "By the end of the month, we _____ 1,000 units.",
        translation: "Đến cuối tháng, chúng tôi sẽ bán được 1.000 sản phẩm.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "sold",
          B: "have sold",
          C: "had sold",
          D: "will have sold",
        },
        correct: "D",
        explanation:
          "'Đến cuối tháng' (tương lai) → 'will have sold'.",
        explanationVi:
          "Loại: “sold” là Quá khứ đơn · “have sold” là Hiện tại hoàn thành · “had sold” là Quá khứ hoàn thành.",
      },
      {
        kind: "mcq",
        id: "tlht-l3-q05",
        sentence: "By tomorrow, the documents _____.",
        translation: "Đến ngày mai, tài liệu sẽ được dịch xong.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "will have translated",
          B: "will have been translated",
          C: "have been translated",
          D: "were translated",
        },
        correct: "B",
        explanation:
          "'Được dịch xong' → bị động 'will have been translated'.",
        explanationVi:
          "Loại: “will have translated” là Tương lai hoàn thành · “have been translated” là Hiện tại hoàn thành bị động · “were translated” là Quá khứ đơn bị động.",
      },
      {
        kind: "mcq",
        id: "tlht-l3-q06",
        sentence: "Ms. Gray _____ by the time the meeting starts.",
        translation: "Cô Gray sẽ đi mất trước khi cuộc họp bắt đầu.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "will have left",
          B: "left",
          C: "has left",
          D: "had left",
        },
        correct: "A",
        explanation:
          "'By the time the meeting starts' (tương lai) → 'will have left'.",
        explanationVi:
          "Loại: “left” là Quá khứ đơn · “has left” là Hiện tại hoàn thành · “had left” là Quá khứ hoàn thành.",
      },
      {
        kind: "mcq",
        id: "tlht-l3-q07",
        sentence: "By next year, Mr. Hill _____ here for 20 years.",
        translation: "Đến năm sau, ông Hill sẽ làm việc ở đây được 20 năm.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "worked",
          B: "has worked",
          C: "will have worked",
          D: "had worked",
        },
        correct: "C",
        explanation:
          "Tính đến mốc tương lai + 'for 20 years' → 'will have worked'.",
        explanationVi:
          "Loại: “worked” là Quá khứ đơn · “has worked” là Hiện tại hoàn thành · “had worked” là Quá khứ hoàn thành.",
      },
      {
        kind: "mcq",
        id: "tlht-l3-q08",
        sentence: "By the time the store opens, the staff _____ the shelves.",
        translation: "Lúc cửa hàng mở cửa, nhân viên sẽ xếp xong hàng lên kệ.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "stocked",
          B: "will have stocked",
          C: "have stocked",
          D: "had stocked",
        },
        correct: "B",
        explanation:
          "'By the time' + tương lai → 'will have stocked'.",
        explanationVi:
          "Loại: “stocked” là Quá khứ đơn · “have stocked” là Hiện tại hoàn thành · “had stocked” là Quá khứ hoàn thành.",
      },
      {
        kind: "mcq",
        id: "tlht-l3-q09",
        sentence: "By noon, the plane _____ in Tokyo.",
        translation: "Đến trưa, máy bay sẽ hạ cánh ở Tokyo rồi.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "landed",
          B: "has landed",
          C: "had landed",
          D: "will have landed",
        },
        correct: "D",
        explanation:
          "'Đến trưa … rồi' → 'will have landed'.",
        explanationVi:
          "Loại: “landed” là Quá khứ đơn · “has landed” là Hiện tại hoàn thành · “had landed” là Quá khứ hoàn thành.",
      },
      {
        kind: "mcq",
        id: "tlht-l3-q10",
        sentence: "By the end of the course, students _____ 500 new words.",
        translation: "Đến cuối khóa, học viên sẽ học được 500 từ mới.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "learned",
          B: "have learned",
          C: "will have learned",
          D: "had learned",
        },
        correct: "C",
        explanation:
          "'Đến cuối khóa' → 'will have learned'.",
        explanationVi:
          "Loại: “learned” là Quá khứ đơn · “have learned” là Hiện tại hoàn thành · “had learned” là Quá khứ hoàn thành.",
      },
      {
        kind: "mcq",
        id: "tlht-l3-q11",
        sentence: "By next week, the new software _____ on all computers.",
        translation: "Đến tuần sau, phần mềm mới sẽ được cài trên tất cả máy tính.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "will have been installed",
          B: "will have installed",
          C: "has been installed",
          D: "was installed",
        },
        correct: "A",
        explanation:
          "'Được cài' + mốc tương lai → 'will have been installed'.",
        explanationVi:
          "Loại: “will have installed” là Tương lai hoàn thành · “has been installed” là Hiện tại hoàn thành bị động · “was installed” là Quá khứ đơn bị động.",
      },
      {
        kind: "mcq",
        id: "tlht-l3-q12",
        sentence: "By the deadline, every team _____ its report.",
        translation: "Đến hạn chót, mọi nhóm sẽ nộp xong báo cáo.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "submitted",
          B: "has submitted",
          C: "had submitted",
          D: "will have submitted",
        },
        correct: "D",
        explanation:
          "'By the deadline' → 'will have submitted'.",
        explanationVi:
          "Loại: “submitted” là Quá khứ đơn · “has submitted” là Hiện tại hoàn thành · “had submitted” là Quá khứ hoàn thành.",
      },
      {
        kind: "mcq",
        id: "tlht-l3-q13",
        sentence: "By the time we arrive, the movie _____.",
        translation: "Lúc chúng ta đến thì phim sẽ bắt đầu rồi.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "started",
          B: "will have started",
          C: "has started",
          D: "had started",
        },
        correct: "B",
        explanation:
          "'By the time we arrive' → 'will have started'.",
        explanationVi:
          "Loại: “started” là Quá khứ đơn · “has started” là Hiện tại hoàn thành · “had started” là Quá khứ hoàn thành.",
      },
      {
        kind: "mcq",
        id: "tlht-l3-q14",
        sentence: "By 2030, the government _____ 200 new schools.",
        translation: "Đến năm 2030, chính phủ sẽ xây được 200 trường mới.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "will have built",
          B: "built",
          C: "has built",
          D: "had built",
        },
        correct: "A",
        explanation:
          "'By 2030' → 'will have built'.",
        explanationVi:
          "Loại: “built” là Quá khứ đơn · “has built” là Hiện tại hoàn thành · “had built” là Quá khứ hoàn thành.",
      },
      {
        kind: "mcq",
        id: "tlht-l3-q15",
        sentence: "By the end of today, I _____ all the invoices.",
        translation: "Đến cuối hôm nay, tôi sẽ kiểm tra xong toàn bộ hóa đơn.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "checked",
          B: "have checked",
          C: "will have checked",
          D: "had checked",
        },
        correct: "C",
        explanation:
          "'Đến cuối hôm nay … xong' → 'will have checked'.",
        explanationVi:
          "Loại: “checked” là Quá khứ đơn · “have checked” là Hiện tại hoàn thành · “had checked” là Quá khứ hoàn thành.",
      },
      {
        kind: "mcq",
        id: "tlht-l3-q16",
        sentence: "By Monday, the repairs _____.",
        translation: "Đến thứ Hai, việc sửa chữa sẽ được hoàn tất.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "will have completed",
          B: "will have been completed",
          C: "have been completed",
          D: "were completed",
        },
        correct: "B",
        explanation:
          "'Được hoàn tất' → bị động 'will have been completed'.",
        explanationVi:
          "Loại: “will have completed” là Tương lai hoàn thành · “have been completed” là Hiện tại hoàn thành bị động · “were completed” là Quá khứ đơn bị động.",
      },
      {
        kind: "mcq",
        id: "tlht-l3-q17",
        sentence: "By the time you read this, I _____ my job.",
        translation: "Khi bạn đọc thư này thì tôi đã nghỉ việc rồi.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "quit",
          B: "have quit",
          C: "had quit",
          D: "will have quit",
        },
        correct: "D",
        explanation:
          "'By the time you read this' → 'will have quit'.",
        explanationVi:
          "Loại: “quit” là hiện tại đơn / quá khứ đơn · “have quit” là Hiện tại hoàn thành · “had quit” là Quá khứ hoàn thành.",
      },
      {
        kind: "mcq",
        id: "tlht-l3-q18",
        sentence: "By the end of the year, the bank _____ 300 new customers.",
        translation: "Đến cuối năm, ngân hàng sẽ có thêm 300 khách hàng mới.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "gained",
          B: "has gained",
          C: "will have gained",
          D: "had gained",
        },
        correct: "C",
        explanation:
          "'Đến cuối năm' → 'will have gained'.",
        explanationVi:
          "Loại: “gained” là Quá khứ đơn · “has gained” là Hiện tại hoàn thành · “had gained” là Quá khứ hoàn thành.",
      },
      {
        kind: "mcq",
        id: "tlht-l3-q19",
        sentence: "By 9 a.m., the cleaning crew _____ the lobby.",
        translation: "Đến 9 giờ sáng, đội vệ sinh sẽ lau xong sảnh.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "will have cleaned",
          B: "cleaned",
          C: "has cleaned",
          D: "had cleaned",
        },
        correct: "A",
        explanation:
          "'By 9 a.m.' → 'will have cleaned'.",
        explanationVi:
          "Loại: “cleaned” là Quá khứ đơn · “has cleaned” là Hiện tại hoàn thành · “had cleaned” là Quá khứ hoàn thành.",
      },
      {
        kind: "mcq",
        id: "tlht-l3-q20",
        sentence: "In two weeks, the contract _____.",
        translation: "Hai tuần nữa, hợp đồng sẽ hết hạn.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "expired",
          B: "has expired",
          C: "had expired",
          D: "will have expired",
        },
        correct: "D",
        explanation:
          "'In two weeks' (tương lai) + đã hết hạn vào lúc đó → 'will have expired'.",
        explanationVi:
          "Loại: “expired” là Quá khứ đơn · “has expired” là Hiện tại hoàn thành · “had expired” là Quá khứ hoàn thành.",
      },
    ],
  },
  // ── L4: Verb Form ─────────────────────────────────────────────────────────────
  {
    level: 4,
    slug: "l4",
    name: "Chia động từ",
    nameEn: "Verb Form",
    description: "Chọn dạng động từ đúng để hoàn thành câu (active + passive).",
    instruction:
      "Chọn dạng động từ đúng điền vào chỗ trống. Chú ý cả dạng chủ động và bị động.",
    difficulty: "medium",
    passThreshold: 80,
    questions: [
      {
        kind: "mcq",
        id: "tlht-l4-q01",
        sentence: "By next month, the city council _____ the new budget.",
        translation: "Đến tháng sau, hội đồng thành phố sẽ duyệt xong ngân sách mới.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "will have been approved",
          B: "has been approved",
          C: "will have approved",
          D: "approves",
        },
        correct: "C",
        explanation:
          "Hội đồng tự duyệt → chủ động 'will have approved'.",
        explanationVi:
          "Loại: “will have been approved” là Tương lai hoàn thành bị động · “has been approved” là Hiện tại hoàn thành bị động · “approves” là Hiện tại đơn.",
      },
      {
        kind: "mcq",
        id: "tlht-l4-q02",
        sentence: "By next month, the new budget _____ by the city council.",
        translation: "Đến tháng sau, ngân sách mới sẽ được hội đồng thành phố duyệt.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "will have been approved",
          B: "will have approved",
          C: "has approved",
          D: "approves",
        },
        correct: "A",
        explanation:
          "'By the city council' → bị động 'will have been approved'.",
        explanationVi:
          "Loại: “will have approved” là Tương lai hoàn thành · “has approved” là Hiện tại hoàn thành · “approves” là Hiện tại đơn.",
      },
      {
        kind: "mcq",
        id: "tlht-l4-q03",
        sentence: "By Friday, our team _____ all the customer orders.",
        translation: "Đến thứ Sáu, nhóm chúng tôi sẽ xử lý xong mọi đơn hàng.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "will have been processed",
          B: "is processed",
          C: "processes",
          D: "will have processed",
        },
        correct: "D",
        explanation:
          "Nhóm tự xử lý → chủ động 'will have processed'.",
        explanationVi:
          "Loại: “will have been processed” là Tương lai hoàn thành bị động · “is processed” là Hiện tại đơn bị động · “processes” là Hiện tại đơn.",
      },
      {
        kind: "mcq",
        id: "tlht-l4-q04",
        sentence: "By Friday, all the customer orders _____.",
        translation: "Đến thứ Sáu, mọi đơn hàng sẽ được xử lý xong.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "will have processed",
          B: "will have been processed",
          C: "processes",
          D: "has processed",
        },
        correct: "B",
        explanation:
          "Đơn hàng 'được xử lý' → bị động 'will have been processed'.",
        explanationVi:
          "Loại: “will have processed” là Tương lai hoàn thành · “processes” là Hiện tại đơn · “has processed” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "tlht-l4-q05",
        sentence: "By the end of the year, the engineers _____ the new model.",
        translation: "Đến cuối năm, các kỹ sư sẽ thử nghiệm xong mẫu mới.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "will have tested",
          B: "will have been tested",
          C: "are tested",
          D: "tests",
        },
        correct: "A",
        explanation:
          "Kỹ sư tự thử → chủ động 'will have tested'.",
        explanationVi:
          "Loại: “will have been tested” là Tương lai hoàn thành bị động · “are tested” là Hiện tại đơn bị động · “tests” là Hiện tại đơn.",
      },
      {
        kind: "mcq",
        id: "tlht-l4-q06",
        sentence: "By the end of the year, the new model _____ thoroughly.",
        translation: "Đến cuối năm, mẫu mới sẽ được thử nghiệm kỹ lưỡng.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "will have tested",
          B: "tests",
          C: "will have been tested",
          D: "is testing",
        },
        correct: "C",
        explanation:
          "Mẫu mới 'được thử' → bị động 'will have been tested'.",
        explanationVi:
          "Loại: “will have tested” là Tương lai hoàn thành · “tests” là Hiện tại đơn · “is testing” là Hiện tại tiếp diễn.",
      },
      {
        kind: "mcq",
        id: "tlht-l4-q07",
        sentence: "By the time the guests arrive, the tables _____.",
        translation: "Lúc khách đến, bàn sẽ được bày xong.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "will have set",
          B: "will have been set",
          C: "have set",
          D: "set",
        },
        correct: "B",
        explanation:
          "Bàn 'được bày' → bị động 'will have been set'.",
        explanationVi:
          "Loại: “will have set” là Tương lai hoàn thành · “have set” là Hiện tại hoàn thành · “set” là hiện tại đơn / quá khứ đơn.",
      },
      {
        kind: "mcq",
        id: "tlht-l4-q08",
        sentence: "By the time the guests arrive, the waiters _____ the tables.",
        translation: "Lúc khách đến, người phục vụ sẽ bày xong bàn.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "will have been set",
          B: "has been set",
          C: "sets",
          D: "will have set",
        },
        correct: "D",
        explanation:
          "Người phục vụ tự bày → chủ động 'will have set'.",
        explanationVi:
          "Loại: “will have been set” là Tương lai hoàn thành bị động · “has been set” là Hiện tại hoàn thành bị động · “sets” là Hiện tại đơn.",
      },
      {
        kind: "mcq",
        id: "tlht-l4-q09",
        sentence: "By 2030, the old stadium _____.",
        translation: "Đến năm 2030, sân vận động cũ sẽ bị phá dỡ.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "will have demolished",
          B: "has demolished",
          C: "will have been demolished",
          D: "demolishes",
        },
        correct: "C",
        explanation:
          "Sân vận động 'bị phá dỡ' → bị động 'will have been demolished'.",
        explanationVi:
          "Loại: “will have demolished” là Tương lai hoàn thành · “has demolished” là Hiện tại hoàn thành · “demolishes” là Hiện tại đơn.",
      },
      {
        kind: "mcq",
        id: "tlht-l4-q10",
        sentence: "By 2030, the city _____ the old stadium.",
        translation: "Đến năm 2030, thành phố sẽ phá dỡ sân vận động cũ.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "will have demolished",
          B: "will have been demolished",
          C: "has been demolished",
          D: "demolishes",
        },
        correct: "A",
        explanation:
          "Thành phố tự phá dỡ → chủ động 'will have demolished'.",
        explanationVi:
          "Loại: “will have been demolished” là Tương lai hoàn thành bị động · “has been demolished” là Hiện tại hoàn thành bị động · “demolishes” là Hiện tại đơn.",
      },
      {
        kind: "mcq",
        id: "tlht-l4-q11",
        sentence: "By next week, the applicants _____ of the decision.",
        translation: "Đến tuần sau, ứng viên sẽ được báo quyết định.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "will have informed",
          B: "have informed",
          C: "inform",
          D: "will have been informed",
        },
        correct: "D",
        explanation:
          "Ứng viên 'được thông báo' → bị động 'will have been informed'.",
        explanationVi:
          "Loại: “will have informed” là Tương lai hoàn thành · “have informed” là Hiện tại hoàn thành · “inform” là Hiện tại đơn.",
      },
      {
        kind: "mcq",
        id: "tlht-l4-q12",
        sentence: "By next week, HR _____ all applicants of the decision.",
        translation: "Đến tuần sau, phòng nhân sự sẽ báo quyết định cho mọi ứng viên.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "will have been informed",
          B: "will have informed",
          C: "have been informed",
          D: "informs",
        },
        correct: "B",
        explanation:
          "Phòng nhân sự tự thông báo → chủ động 'will have informed'.",
        explanationVi:
          "Loại: “will have been informed” là Tương lai hoàn thành bị động · “have been informed” là Hiện tại hoàn thành bị động · “informs” là Hiện tại đơn.",
      },
      {
        kind: "mcq",
        id: "tlht-l4-q13",
        sentence: "By the end of the trial period, the software _____ by 500 users.",
        translation: "Đến hết thời gian dùng thử, phần mềm sẽ được 500 người dùng.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "will have been used",
          B: "will have used",
          C: "has used",
          D: "uses",
        },
        correct: "A",
        explanation:
          "'By 500 users' → bị động 'will have been used'.",
        explanationVi:
          "Loại: “will have used” là Tương lai hoàn thành · “has used” là Hiện tại hoàn thành · “uses” là Hiện tại đơn.",
      },
      {
        kind: "mcq",
        id: "tlht-l4-q14",
        sentence: "By the end of the trial period, 500 users _____ the software.",
        translation: "Đến hết thời gian dùng thử, 500 người sẽ dùng phần mềm.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "will have been used",
          B: "has been used",
          C: "will have used",
          D: "uses",
        },
        correct: "C",
        explanation:
          "Người dùng tự dùng → chủ động 'will have used'.",
        explanationVi:
          "Loại: “will have been used” là Tương lai hoàn thành bị động · “has been used” là Hiện tại hoàn thành bị động · “uses” là Hiện tại đơn.",
      },
      {
        kind: "mcq",
        id: "tlht-l4-q15",
        sentence: "By the time the auditors arrive, all receipts _____.",
        translation: "Lúc kiểm toán đến, mọi hóa đơn sẽ được thu đủ.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "will have collected",
          B: "will have been collected",
          C: "have collected",
          D: "collect",
        },
        correct: "B",
        explanation:
          "Hóa đơn 'được thu' → bị động 'will have been collected'.",
        explanationVi:
          "Loại: “will have collected” là Tương lai hoàn thành · “have collected” là Hiện tại hoàn thành · “collect” là Hiện tại đơn.",
      },
      {
        kind: "mcq",
        id: "tlht-l4-q16",
        sentence: "By the time the auditors arrive, the accountant _____ all the receipts.",
        translation: "Lúc kiểm toán đến, kế toán sẽ thu đủ mọi hóa đơn.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "will have been collected",
          B: "have been collected",
          C: "collect",
          D: "will have collected",
        },
        correct: "D",
        explanation:
          "Kế toán tự thu → chủ động 'will have collected'.",
        explanationVi:
          "Loại: “will have been collected” là Tương lai hoàn thành bị động · “have been collected” là Hiện tại hoàn thành bị động · “collect” là Hiện tại đơn.",
      },
      {
        kind: "mcq",
        id: "tlht-l4-q17",
        sentence: "By noon tomorrow, the shipment _____ at the port.",
        translation: "Đến trưa mai, lô hàng sẽ được dỡ xong ở cảng.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "will have unloaded",
          B: "has unloaded",
          C: "will have been unloaded",
          D: "unloads",
        },
        correct: "C",
        explanation:
          "Lô hàng 'được dỡ' → bị động 'will have been unloaded'.",
        explanationVi:
          "Loại: “will have unloaded” là Tương lai hoàn thành · “has unloaded” là Hiện tại hoàn thành · “unloads” là Hiện tại đơn.",
      },
      {
        kind: "mcq",
        id: "tlht-l4-q18",
        sentence: "By the launch date, the marketing team _____ thousands of samples.",
        translation: "Đến ngày ra mắt, đội marketing sẽ phát hàng nghìn mẫu thử.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "will have distributed",
          B: "will have been distributed",
          C: "has been distributed",
          D: "distribute",
        },
        correct: "A",
        explanation:
          "Đội marketing tự phát → chủ động 'will have distributed'.",
        explanationVi:
          "Loại: “will have been distributed” là Tương lai hoàn thành bị động · “has been distributed” là Hiện tại hoàn thành bị động · “distribute” là Hiện tại đơn.",
      },
      {
        kind: "mcq",
        id: "tlht-l4-q19",
        sentence: "By then, the contract _____ by both parties.",
        translation: "Đến lúc đó, hợp đồng sẽ được hai bên ký.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "will have signed",
          B: "has signed",
          C: "signs",
          D: "will have been signed",
        },
        correct: "D",
        explanation:
          "'By both parties' → bị động 'will have been signed'.",
        explanationVi:
          "Loại: “will have signed” là Tương lai hoàn thành · “has signed” là Hiện tại hoàn thành · “signs” là Hiện tại đơn.",
      },
      {
        kind: "mcq",
        id: "tlht-l4-q20",
        sentence: "By then, both parties _____ the contract.",
        translation: "Đến lúc đó, hai bên sẽ ký xong hợp đồng.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "will have been signed",
          B: "will have signed",
          C: "has been signed",
          D: "signs",
        },
        correct: "B",
        explanation:
          "Hai bên tự ký → chủ động 'will have signed'.",
        explanationVi:
          "Loại: “will have been signed” là Tương lai hoàn thành bị động · “has been signed” là Hiện tại hoàn thành bị động · “signs” là Hiện tại đơn.",
      },
    ],
  },
  // ── L5: Tense Discrimination ──────────────────────────────────────────────────
  {
    level: 5,
    slug: "l5",
    name: "Phân biệt 2 thì",
    nameEn: "Tense Discrimination",
    description: "Phân biệt Tương lai hoàn thành với Tương lai đơn.",
    instruction:
      "Câu dưới đây dùng Tương lai hoàn thành hoặc Tương lai đơn. Đọc kỹ dấu hiệu và ngữ cảnh để chọn.",
    difficulty: "hard",
    passThreshold: 80,
    questions: [
      {
        kind: "mcq",
        id: "tlht-l5-q01",
        sentence: "By the time you arrive, we _____ the meeting.",
        translation: "Lúc bạn đến thì chúng tôi đã bắt đầu họp rồi.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "will have started",
          B: "will start",
          C: "started",
          D: "have started",
        },
        correct: "A",
        explanation:
          "'By the time' + tương lai → xong trước mốc: Tương lai hoàn thành.",
        explanationVi:
          "Loại: “will start” là Tương lai đơn · “started” là Quá khứ đơn · “have started” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "tlht-l5-q02",
        sentence: "I think it _____ tomorrow, so bring an umbrella.",
        translation: "Tôi nghĩ mai trời sẽ mưa, nhớ mang ô.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "will have rained",
          B: "rained",
          C: "has rained",
          D: "will rain",
        },
        correct: "D",
        explanation:
          "Dự đoán đơn thuần ('I think') → Tương lai đơn.",
        explanationVi:
          "Loại: “will have rained” là Tương lai hoàn thành · “rained” là Quá khứ đơn · “has rained” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "tlht-l5-q03",
        sentence: "Don't worry — I _____ you with your bags.",
        translation: "Đừng lo, tôi sẽ giúp bạn mang hành lý.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "will have helped",
          B: "will help",
          C: "helped",
          D: "have helped",
        },
        correct: "B",
        explanation:
          "Lời đề nghị/quyết định tức thì → Tương lai đơn.",
        explanationVi:
          "Loại: “will have helped” là Tương lai hoàn thành · “helped” là Quá khứ đơn · “have helped” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "tlht-l5-q04",
        sentence: "By the end of next year, the company _____ ten new stores.",
        translation: "Đến cuối năm sau, công ty sẽ mở xong mười cửa hàng.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "will have opened",
          B: "will open",
          C: "opened",
          D: "has opened",
        },
        correct: "A",
        explanation:
          "'By the end of next year' → Tương lai hoàn thành.",
        explanationVi:
          "Loại: “will open” là Tương lai đơn · “opened” là Quá khứ đơn · “has opened” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "tlht-l5-q05",
        sentence: "The new manager _____ next Monday.",
        translation: "Quản lý mới sẽ bắt đầu làm vào thứ Hai tới.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "will have started",
          B: "started",
          C: "will start",
          D: "has started",
        },
        correct: "C",
        explanation:
          "Sự việc xảy ra tại một mốc tương lai, không có 'by' → Tương lai đơn.",
        explanationVi:
          "Loại: “will have started” là Tương lai hoàn thành · “started” là Quá khứ đơn · “has started” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "tlht-l5-q06",
        sentence: "By 2035, electric cars _____ most gasoline cars on the road.",
        translation: "Đến năm 2035, xe điện sẽ thay thế phần lớn xe xăng.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "will replace",
          B: "will have replaced",
          C: "replaced",
          D: "have replaced",
        },
        correct: "B",
        explanation:
          "'By 2035' → Tương lai hoàn thành.",
        explanationVi:
          "Loại: “will replace” là Tương lai đơn · “replaced” là Quá khứ đơn · “have replaced” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "tlht-l5-q07",
        sentence: "The CEO _____ the winners at tonight's ceremony.",
        translation: "Giám đốc sẽ công bố người thắng tại buổi lễ tối nay.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "will have announced",
          B: "announced",
          C: "has announced",
          D: "will announce",
        },
        correct: "D",
        explanation:
          "Sự việc tại một mốc tương lai ('at tonight's ceremony') → Tương lai đơn.",
        explanationVi:
          "Loại: “will have announced” là Tương lai hoàn thành · “announced” là Quá khứ đơn · “has announced” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "tlht-l5-q08",
        sentence: "By the time the report is published, the market _____ significantly.",
        translation: "Khi báo cáo được công bố thì thị trường sẽ đã thay đổi đáng kể.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "will change",
          B: "changed",
          C: "will have changed",
          D: "has changed",
        },
        correct: "C",
        explanation:
          "'By the time' + tương lai → Tương lai hoàn thành.",
        explanationVi:
          "Loại: “will change” là Tương lai đơn · “changed” là Quá khứ đơn · “has changed” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "tlht-l5-q09",
        sentence: "We _____ the results to you as soon as they are available.",
        translation: "Chúng tôi sẽ gửi kết quả ngay khi có.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "will send",
          B: "will have sent",
          C: "sent",
          D: "have sent",
        },
        correct: "A",
        explanation:
          "Gửi NGAY KHI có kết quả, không phải xong trước mốc → Tương lai đơn.",
        explanationVi:
          "Loại: “will have sent” là Tương lai hoàn thành · “sent” là Quá khứ đơn · “have sent” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "tlht-l5-q10",
        sentence: "By next Friday, Ms. Lee _____ all the interviews.",
        translation: "Đến thứ Sáu tuần sau, cô Lee sẽ phỏng vấn xong mọi ứng viên.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "will conduct",
          B: "conducted",
          C: "has conducted",
          D: "will have conducted",
        },
        correct: "D",
        explanation:
          "'By next Friday' → Tương lai hoàn thành.",
        explanationVi:
          "Loại: “will conduct” là Tương lai đơn · “conducted” là Quá khứ đơn · “has conducted” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "tlht-l5-q11",
        sentence: "Ms. Lee _____ the final interview next Friday at 10 a.m.",
        translation: "Cô Lee sẽ thực hiện buổi phỏng vấn cuối vào 10 giờ sáng thứ Sáu tới.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "will have conducted",
          B: "will conduct",
          C: "conducted",
          D: "has conducted",
        },
        correct: "B",
        explanation:
          "Sự việc tại một giờ cụ thể trong tương lai → Tương lai đơn.",
        explanationVi:
          "Loại: “will have conducted” là Tương lai hoàn thành · “conducted” là Quá khứ đơn · “has conducted” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "tlht-l5-q12",
        sentence: "In two years' time, Mr. Bose _____ with the firm for three decades.",
        translation: "Hai năm nữa, ông Bose sẽ gắn bó với công ty tròn ba mươi năm.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "will have been",
          B: "will be",
          C: "was",
          D: "has been",
        },
        correct: "A",
        explanation:
          "Mốc tương lai + 'for three decades' (tính đến lúc đó) → Tương lai hoàn thành.",
        explanationVi:
          "Loại: “will be” là Tương lai đơn · “was” là Quá khứ đơn · “has been” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "tlht-l5-q13",
        sentence: "If the price is right, we _____ the contract.",
        translation: "Nếu giá hợp lý, chúng tôi sẽ ký hợp đồng.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "will have signed",
          B: "signed",
          C: "will sign",
          D: "have signed",
        },
        correct: "C",
        explanation:
          "Câu điều kiện loại 1 → Tương lai đơn.",
        explanationVi:
          "Loại: “will have signed” là Tương lai hoàn thành · “signed” là Quá khứ đơn · “have signed” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "tlht-l5-q14",
        sentence: "By the end of this week, the volunteers _____ over 2,000 meals.",
        translation: "Đến cuối tuần này, tình nguyện viên sẽ phục vụ được hơn 2.000 suất ăn.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "will serve",
          B: "will have served",
          C: "served",
          D: "have served",
        },
        correct: "B",
        explanation:
          "'By the end of this week' → Tương lai hoàn thành.",
        explanationVi:
          "Loại: “will serve” là Tương lai đơn · “served” là Quá khứ đơn · “have served” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "tlht-l5-q15",
        sentence: "Our shop _____ a sale next weekend.",
        translation: "Cửa hàng chúng tôi sẽ tổ chức giảm giá cuối tuần sau.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "will have held",
          B: "held",
          C: "has held",
          D: "will hold",
        },
        correct: "D",
        explanation:
          "Sự việc diễn ra vào một mốc tương lai → Tương lai đơn.",
        explanationVi:
          "Loại: “will have held” là Tương lai hoàn thành · “held” là Quá khứ đơn · “has held” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "tlht-l5-q16",
        sentence: "By the time the director returns, the team _____ the problem.",
        translation: "Lúc giám đốc quay lại thì nhóm sẽ giải quyết xong vấn đề.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "will solve",
          B: "solved",
          C: "will have solved",
          D: "has solved",
        },
        correct: "C",
        explanation:
          "'By the time' + tương lai → Tương lai hoàn thành.",
        explanationVi:
          "Loại: “will solve” là Tương lai đơn · “solved” là Quá khứ đơn · “has solved” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "tlht-l5-q17",
        sentence: "I promise I _____ you a copy of the report.",
        translation: "Tôi hứa sẽ gửi bạn một bản báo cáo.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "will send",
          B: "will have sent",
          C: "sent",
          D: "have sent",
        },
        correct: "A",
        explanation:
          "Lời hứa → Tương lai đơn.",
        explanationVi:
          "Loại: “will have sent” là Tương lai hoàn thành · “sent” là Quá khứ đơn · “have sent” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "tlht-l5-q18",
        sentence: "By 2040, the world's population _____ significantly.",
        translation: "Đến năm 2040, dân số thế giới sẽ tăng đáng kể.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "will grow",
          B: "grew",
          C: "has grown",
          D: "will have grown",
        },
        correct: "D",
        explanation:
          "'By 2040' → Tương lai hoàn thành.",
        explanationVi:
          "Loại: “will grow” là Tương lai đơn · “grew” là Quá khứ đơn · “has grown” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "tlht-l5-q19",
        sentence: "The train _____ in ten minutes, so we should hurry.",
        translation: "Mười phút nữa tàu chạy, chúng ta nên nhanh lên.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "will have left",
          B: "will leave",
          C: "left",
          D: "has left",
        },
        correct: "B",
        explanation:
          "Tàu chạy vào lúc đó ('so we should hurry') → Tương lai đơn.",
        explanationVi:
          "Loại: “will have left” là Tương lai hoàn thành · “left” là Quá khứ đơn · “has left” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "tlht-l5-q20",
        sentence: "By the time you finish college, you _____ thousands of pages.",
        translation: "Đến lúc học xong đại học, bạn sẽ đọc hàng nghìn trang sách.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "will have read",
          B: "will read",
          C: "read",
          D: "have read",
        },
        correct: "A",
        explanation:
          "'By the time' + tương lai → Tương lai hoàn thành.",
        explanationVi:
          "Loại: “will read” là Tương lai đơn · “read” là hiện tại đơn / quá khứ đơn · “have read” là Hiện tại hoàn thành.",
      },
    ],
  },
  // ── L6: Exam Style ────────────────────────────────────────────────────────────
  {
    level: 6,
    slug: "l6",
    name: "TOEIC Part 5",
    nameEn: "Exam Style",
    description: "Câu hoàn chỉnh đúng định dạng Part 5 — không có gợi ý tiếng Việt.",
    instruction:
      "Làm bài như trong phòng thi TOEIC thật. Không có bản dịch. Chọn đáp án đúng nhất.",
    difficulty: "hard",
    passThreshold: 80,
    questions: [
      {
        kind: "mcq",
        id: "tlht-l6-q01",
        sentence: "By the end of next quarter, the company _____ its new accounting system in all branches.",
        question: "Chọn đáp án đúng:",
        options: {
          A: "implemented",
          B: "has implemented",
          C: "implementing",
          D: "will have implemented",
        },
        correct: "D",
        explanation:
          "'By the end of next quarter' → Tương lai hoàn thành.",
        explanationVi:
          "Loại: “implemented” là Quá khứ đơn · “has implemented” là Hiện tại hoàn thành · “implementing” là V-ing đứng một mình, không làm động từ chính được.",
      },
      {
        kind: "mcq",
        id: "tlht-l6-q02",
        sentence: "The renovations _____ by the time the hotel reopens in May.",
        question: "Chọn đáp án đúng:",
        options: {
          A: "will have completed",
          B: "will have been completed",
          C: "have completed",
          D: "completing",
        },
        correct: "B",
        explanation:
          "'By the time' + công trình 'được hoàn tất' → 'will have been completed'.",
        explanationVi:
          "Loại: “will have completed” là Tương lai hoàn thành · “have completed” là Hiện tại hoàn thành · “completing” là V-ing đứng một mình, không làm động từ chính được.",
      },
      {
        kind: "mcq",
        id: "tlht-l6-q03",
        sentence: "Ms. Fischer _____ the sales department for ten years by next March.",
        question: "Chọn đáp án đúng:",
        options: {
          A: "will have led",
          B: "leads",
          C: "has led",
          D: "had led",
        },
        correct: "A",
        explanation:
          "'For ten years by next March' → Tương lai hoàn thành.",
        explanationVi:
          "Loại: “leads” là Hiện tại đơn · “has led” là Hiện tại hoàn thành · “had led” là Quá khứ hoàn thành.",
      },
      {
        kind: "mcq",
        id: "tlht-l6-q04",
        sentence: "The quarterly report _____ to all shareholders next week.",
        question: "Chọn đáp án đúng:",
        options: {
          A: "will have sent",
          B: "sent",
          C: "will be sent",
          D: "has been sending",
        },
        correct: "C",
        explanation:
          "'Next week' + báo cáo 'được gửi' → Tương lai đơn bị động.",
        explanationVi:
          "Loại: “will have sent” là Tương lai hoàn thành · “sent” là Quá khứ đơn · “has been sending” là Hiện tại hoàn thành tiếp diễn.",
      },
      {
        kind: "mcq",
        id: "tlht-l6-q05",
        sentence: "By the time the merger is finalized, both companies _____ several hundred employees.",
        question: "Chọn đáp án đúng:",
        options: {
          A: "hired",
          B: "will have hired",
          C: "have been hired",
          D: "had hired",
        },
        correct: "B",
        explanation:
          "'By the time' + tương lai → Tương lai hoàn thành.",
        explanationVi:
          "Loại: “hired” là Quá khứ đơn · “have been hired” là Hiện tại hoàn thành bị động · “had hired” là Quá khứ hoàn thành.",
      },
      {
        kind: "mcq",
        id: "tlht-l6-q06",
        sentence: "All new staff _____ the safety training before they begin work on the factory floor.",
        question: "Chọn đáp án đúng:",
        options: {
          A: "completed",
          B: "had completed",
          C: "completing",
          D: "will have completed",
        },
        correct: "D",
        explanation:
          "Xong trước khi bắt đầu làm (tương lai) → Tương lai hoàn thành.",
        explanationVi:
          "Loại: “completed” là Quá khứ đơn · “had completed” là Quá khứ hoàn thành · “completing” là V-ing đứng một mình, không làm động từ chính được.",
      },
      {
        kind: "mcq",
        id: "tlht-l6-q07",
        sentence: "Construction of the new terminal _____ in 2019.",
        question: "Chọn đáp án đúng:",
        options: {
          A: "will have begun",
          B: "begins",
          C: "began",
          D: "has begun",
        },
        correct: "C",
        explanation:
          "Mốc quá khứ 2019 → Quá khứ đơn.",
        explanationVi:
          "Loại: “will have begun” là Tương lai hoàn thành · “begins” là Hiện tại đơn · “has begun” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "tlht-l6-q08",
        sentence: "By 2028, the airline _____ its entire fleet with fuel-efficient aircraft.",
        question: "Chọn đáp án đúng:",
        options: {
          A: "will have replaced",
          B: "replaced",
          C: "has replaced",
          D: "had replaced",
        },
        correct: "A",
        explanation:
          "'By 2028' → Tương lai hoàn thành.",
        explanationVi:
          "Loại: “replaced” là Quá khứ đơn · “has replaced” là Hiện tại hoàn thành · “had replaced” là Quá khứ hoàn thành.",
      },
      {
        kind: "mcq",
        id: "tlht-l6-q09",
        sentence: "Within six months, the new branch _____ enough revenue to cover its costs.",
        question: "Chọn đáp án đúng:",
        options: {
          A: "generated",
          B: "had generated",
          C: "generating",
          D: "will have generated",
        },
        correct: "D",
        explanation:
          "'Within six months' (tương lai) → Tương lai hoàn thành.",
        explanationVi:
          "Loại: “generated” là Quá khứ đơn · “had generated” là Quá khứ hoàn thành · “generating” là V-ing đứng một mình, không làm động từ chính được.",
      },
      {
        kind: "mcq",
        id: "tlht-l6-q10",
        sentence: "Mr. Tan _____ the proposal as soon as he returns from his trip.",
        question: "Chọn đáp án đúng:",
        options: {
          A: "will have reviewed",
          B: "will review",
          C: "reviewed",
          D: "has reviewed",
        },
        correct: "B",
        explanation:
          "Xem ngay khi về, không phải xong trước mốc → Tương lai đơn.",
        explanationVi:
          "Loại: “will have reviewed” là Tương lai hoàn thành · “reviewed” là Quá khứ đơn · “has reviewed” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "tlht-l6-q11",
        sentence: "By the time you receive this letter, our office _____ to its new location.",
        question: "Chọn đáp án đúng:",
        options: {
          A: "will have moved",
          B: "moved",
          C: "has moved",
          D: "had moved",
        },
        correct: "A",
        explanation:
          "'By the time' + tương lai → Tương lai hoàn thành.",
        explanationVi:
          "Loại: “moved” là Quá khứ đơn · “has moved” là Hiện tại hoàn thành · “had moved” là Quá khứ hoàn thành.",
      },
      {
        kind: "mcq",
        id: "tlht-l6-q12",
        sentence: "By next week's final interview, the board members _____ the candidates' files.",
        question: "Chọn đáp án đúng:",
        options: {
          A: "have been read",
          B: "had read",
          C: "will have read",
          D: "reading",
        },
        correct: "C",
        explanation:
          "'By next week's final interview' → Tương lai hoàn thành.",
        explanationVi:
          "Loại: “have been read” là Hiện tại hoàn thành bị động · “had read” là Quá khứ hoàn thành · “reading” là V-ing đứng một mình, không làm động từ chính được.",
      },
      {
        kind: "mcq",
        id: "tlht-l6-q13",
        sentence: "Online sales _____ significantly since the website was redesigned.",
        question: "Chọn đáp án đúng:",
        options: {
          A: "will have increased",
          B: "have increased",
          C: "increase",
          D: "had increased",
        },
        correct: "B",
        explanation:
          "'Since' + kéo dài đến hiện tại → Hiện tại hoàn thành.",
        explanationVi:
          "Loại: “will have increased” là Tương lai hoàn thành · “increase” là Hiện tại đơn · “had increased” là Quá khứ hoàn thành.",
      },
      {
        kind: "mcq",
        id: "tlht-l6-q14",
        sentence: "By the end of the conference, participants _____ more than 30 presentations.",
        question: "Chọn đáp án đúng:",
        options: {
          A: "attended",
          B: "have attended",
          C: "had attended",
          D: "will have attended",
        },
        correct: "D",
        explanation:
          "'By the end of the conference' → Tương lai hoàn thành.",
        explanationVi:
          "Loại: “attended” là Quá khứ đơn · “have attended” là Hiện tại hoàn thành · “had attended” là Quá khứ hoàn thành.",
      },
      {
        kind: "mcq",
        id: "tlht-l6-q15",
        sentence: "The warranty on this printer _____ by the time it needs major repairs.",
        question: "Chọn đáp án đúng:",
        options: {
          A: "expired",
          B: "has expired",
          C: "will have expired",
          D: "had expired",
        },
        correct: "C",
        explanation:
          "'By the time' + tương lai → Tương lai hoàn thành.",
        explanationVi:
          "Loại: “expired” là Quá khứ đơn · “has expired” là Hiện tại hoàn thành · “had expired” là Quá khứ hoàn thành.",
      },
      {
        kind: "mcq",
        id: "tlht-l6-q16",
        sentence: "The new policy _____ next month, according to the HR director.",
        question: "Chọn đáp án đúng:",
        options: {
          A: "will take effect",
          B: "will have taken effect",
          C: "took effect",
          D: "has taken effect",
        },
        correct: "A",
        explanation:
          "Hiệu lực vào một mốc tương lai, không có 'by' → Tương lai đơn.",
        explanationVi:
          "Loại: “will have taken effect” là Tương lai hoàn thành · “took effect” là Quá khứ đơn · “has taken effect” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "tlht-l6-q17",
        sentence: "By this time next year, the research team _____ the results of the study.",
        question: "Chọn đáp án đúng:",
        options: {
          A: "published",
          B: "has published",
          C: "publishing",
          D: "will have published",
        },
        correct: "D",
        explanation:
          "'By this time next year' → Tương lai hoàn thành.",
        explanationVi:
          "Loại: “published” là Quá khứ đơn · “has published” là Hiện tại hoàn thành · “publishing” là V-ing đứng một mình, không làm động từ chính được.",
      },
      {
        kind: "mcq",
        id: "tlht-l6-q18",
        sentence: "Please note that the office _____ on Monday for the national holiday.",
        question: "Chọn đáp án đúng:",
        options: {
          A: "will have closed",
          B: "will be closed",
          C: "closed",
          D: "has been closing",
        },
        correct: "B",
        explanation:
          "Lịch đóng cửa vào thứ Hai tới → Tương lai đơn bị động.",
        explanationVi:
          "Loại: “will have closed” là Tương lai hoàn thành · “closed” là Quá khứ đơn · “has been closing” là Hiện tại hoàn thành tiếp diễn.",
      },
      {
        kind: "mcq",
        id: "tlht-l6-q19",
        sentence: "By the time the CEO arrives, the staff _____ the conference room.",
        question: "Chọn đáp án đúng:",
        options: {
          A: "will have prepared",
          B: "prepared",
          C: "has prepared",
          D: "had prepared",
        },
        correct: "A",
        explanation:
          "'By the time' + tương lai → Tương lai hoàn thành.",
        explanationVi:
          "Loại: “prepared” là Quá khứ đơn · “has prepared” là Hiện tại hoàn thành · “had prepared” là Quá khứ hoàn thành.",
      },
      {
        kind: "mcq",
        id: "tlht-l6-q20",
        sentence: "By December, the factory _____ over one million units this year.",
        question: "Chọn đáp án đúng:",
        options: {
          A: "produced",
          B: "has produced",
          C: "will have produced",
          D: "had produced",
        },
        correct: "C",
        explanation:
          "'By December' (tương lai) → Tương lai hoàn thành.",
        explanationVi:
          "Loại: “produced” là Quá khứ đơn · “has produced” là Hiện tại hoàn thành · “had produced” là Quá khứ hoàn thành.",
      },
    ],
  },
];
