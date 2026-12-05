import type { Part5Level } from "@/lib/subskills/reading/types";

export const quaKhuTiepDienLevels: Part5Level[] = [
  // ── L1: Tense Recognition ─────────────────────────────────────────────────────
  {
    level: 1,
    slug: "l1",
    name: "Nhận diện thì",
    nameEn: "Tense Recognition",
    description: "Đọc câu và xác định đây là thì gì?",
    instruction:
      "Đọc từng câu và chọn tên thì đúng. Chú ý dạng was/were + V-ing và mốc thời gian quá khứ.",
    difficulty: "easy",
    passThreshold: 80,
    questions: [
      {
        kind: "mcq",
        id: "qktd-l1-q01",
        sentence: "At ten o'clock last night, the engineers were still testing the new server.",
        translation: "Lúc mười giờ tối qua, các kỹ sư vẫn đang chạy thử máy chủ mới.",
        grammarHint: "Chú ý: 'were testing' (was/were + V-ing) → Quá khứ tiếp diễn",
        question: "Câu trên thuộc thì nào?",
        options: {
          A: "Quá khứ tiếp diễn (was/were + V-ing)",
          B: "Quá khứ đơn (V-ed / V2)",
          C: "Hiện tại tiếp diễn (am/is/are + V-ing)",
          D: "Quá khứ hoàn thành (had + V3)",
        },
        correct: "A",
        explanation:
          "'were testing' có dạng was/were + V-ing → Quá khứ tiếp diễn.",
        explanationVi:
          "Nhận diện bằng cấu trúc was/were + V-ing. Thì này diễn tả hành động đang diễn ra tại một thời điểm trong quá khứ.",
      },
      {
        kind: "mcq",
        id: "qktd-l1-q02",
        sentence: "The receptionist was answering phone calls all morning yesterday.",
        translation: "Lễ tân đã liên tục trả lời điện thoại suốt sáng hôm qua.",
        grammarHint: "Chú ý: 'was answering' (was/were + V-ing) → Quá khứ tiếp diễn",
        question: "Câu trên thuộc thì nào?",
        options: {
          A: "Hiện tại tiếp diễn (am/is/are + V-ing)",
          B: "Quá khứ hoàn thành (had + V3)",
          C: "Quá khứ tiếp diễn (was/were + V-ing)",
          D: "Hiện tại hoàn thành (have/has + V3)",
        },
        correct: "C",
        explanation:
          "'was answering' có dạng was/were + V-ing → Quá khứ tiếp diễn.",
        explanationVi:
          "Nhận diện bằng cấu trúc was/were + V-ing. Thì này diễn tả hành động đang diễn ra tại một thời điểm trong quá khứ.",
      },
      {
        kind: "mcq",
        id: "qktd-l1-q03",
        sentence: "This time last year, our company was expanding into the Asian market.",
        translation: "Giờ này năm ngoái, công ty chúng tôi đang mở rộng sang thị trường châu Á.",
        grammarHint: "Chú ý: 'was expanding' (was/were + V-ing) → Quá khứ tiếp diễn",
        question: "Câu trên thuộc thì nào?",
        options: {
          A: "Quá khứ hoàn thành (had + V3)",
          B: "Quá khứ tiếp diễn (was/were + V-ing)",
          C: "Hiện tại hoàn thành (have/has + V3)",
          D: "Tương lai tiếp diễn (will be + V-ing)",
        },
        correct: "B",
        explanation:
          "'was expanding' có dạng was/were + V-ing → Quá khứ tiếp diễn.",
        explanationVi:
          "Nhận diện bằng cấu trúc was/were + V-ing. Thì này diễn tả hành động đang diễn ra tại một thời điểm trong quá khứ.",
      },
      {
        kind: "mcq",
        id: "qktd-l1-q04",
        sentence: "The CEO was giving a speech at the conference at 3 p.m. on Monday.",
        translation: "Lúc 3 giờ chiều thứ Hai, giám đốc điều hành đang phát biểu tại hội nghị.",
        grammarHint: "Chú ý: 'was giving' (was/were + V-ing) → Quá khứ tiếp diễn",
        question: "Câu trên thuộc thì nào?",
        options: {
          A: "Hiện tại hoàn thành (have/has + V3)",
          B: "Tương lai tiếp diễn (will be + V-ing)",
          C: "Quá khứ hoàn thành tiếp diễn (had been + V-ing)",
          D: "Quá khứ tiếp diễn (was/were + V-ing)",
        },
        correct: "D",
        explanation:
          "'was giving' có dạng was/were + V-ing → Quá khứ tiếp diễn.",
        explanationVi:
          "Nhận diện bằng cấu trúc was/were + V-ing. Thì này diễn tả hành động đang diễn ra tại một thời điểm trong quá khứ.",
      },
      {
        kind: "mcq",
        id: "qktd-l1-q05",
        sentence: "Several customers were waiting in line at the service desk at noon.",
        translation: "Lúc trưa, nhiều khách hàng đang xếp hàng ở quầy dịch vụ.",
        grammarHint: "Chú ý: 'were waiting' (was/were + V-ing) → Quá khứ tiếp diễn",
        question: "Câu trên thuộc thì nào?",
        options: {
          A: "Tương lai tiếp diễn (will be + V-ing)",
          B: "Quá khứ hoàn thành tiếp diễn (had been + V-ing)",
          C: "Quá khứ tiếp diễn (was/were + V-ing)",
          D: "Quá khứ đơn (V-ed / V2)",
        },
        correct: "C",
        explanation:
          "'were waiting' có dạng was/were + V-ing → Quá khứ tiếp diễn.",
        explanationVi:
          "Nhận diện bằng cấu trúc was/were + V-ing. Thì này diễn tả hành động đang diễn ra tại một thời điểm trong quá khứ.",
      },
      {
        kind: "mcq",
        id: "qktd-l1-q06",
        sentence: "The delivery truck was being loaded at six o'clock this morning.",
        translation: "Lúc sáu giờ sáng nay, xe tải giao hàng đang được chất hàng.",
        grammarHint: "Chú ý: 'was being loaded' (was/were being + V3) → Quá khứ tiếp diễn (bị động)",
        question: "Câu trên thuộc thì nào?",
        options: {
          A: "Quá khứ tiếp diễn (was/were + V-ing)",
          B: "Quá khứ hoàn thành tiếp diễn (had been + V-ing)",
          C: "Quá khứ đơn (V-ed / V2)",
          D: "Hiện tại tiếp diễn (am/is/are + V-ing)",
        },
        correct: "A",
        explanation:
          "'was being loaded' có dạng was/were being + V3 → Quá khứ tiếp diễn (bị động).",
        explanationVi:
          "Nhận diện bằng cấu trúc was/were being + V3. Bị động vì chủ ngữ nhận hành động. Thì này diễn tả hành động đang diễn ra tại một thời điểm trong quá khứ.",
      },
      {
        kind: "mcq",
        id: "qktd-l1-q07",
        sentence: "The interns were sorting the files in the archive room all afternoon.",
        translation: "Các thực tập sinh đang phân loại hồ sơ trong phòng lưu trữ suốt buổi chiều.",
        grammarHint: "Chú ý: 'were sorting' (was/were + V-ing) → Quá khứ tiếp diễn",
        question: "Câu trên thuộc thì nào?",
        options: {
          A: "Quá khứ đơn (V-ed / V2)",
          B: "Hiện tại tiếp diễn (am/is/are + V-ing)",
          C: "Quá khứ hoàn thành (had + V3)",
          D: "Quá khứ tiếp diễn (was/were + V-ing)",
        },
        correct: "D",
        explanation:
          "'were sorting' có dạng was/were + V-ing → Quá khứ tiếp diễn.",
        explanationVi:
          "Nhận diện bằng cấu trúc was/were + V-ing. Thì này diễn tả hành động đang diễn ra tại một thời điểm trong quá khứ.",
      },
      {
        kind: "mcq",
        id: "qktd-l1-q08",
        sentence: "At that moment, the manager was reviewing the quarterly figures.",
        translation: "Vào lúc đó, quản lý đang xem xét số liệu quý.",
        grammarHint: "Chú ý: 'was reviewing' (was/were + V-ing) → Quá khứ tiếp diễn",
        question: "Câu trên thuộc thì nào?",
        options: {
          A: "Hiện tại tiếp diễn (am/is/are + V-ing)",
          B: "Quá khứ tiếp diễn (was/were + V-ing)",
          C: "Quá khứ hoàn thành (had + V3)",
          D: "Hiện tại hoàn thành (have/has + V3)",
        },
        correct: "B",
        explanation:
          "'was reviewing' có dạng was/were + V-ing → Quá khứ tiếp diễn.",
        explanationVi:
          "Nhận diện bằng cấu trúc was/were + V-ing. Thì này diễn tả hành động đang diễn ra tại một thời điểm trong quá khứ.",
      },
      {
        kind: "mcq",
        id: "qktd-l1-q09",
        sentence: "The workers were repairing the elevator throughout the weekend.",
        translation: "Công nhân đang sửa thang máy suốt cuối tuần.",
        grammarHint: "Chú ý: 'were repairing' (was/were + V-ing) → Quá khứ tiếp diễn",
        question: "Câu trên thuộc thì nào?",
        options: {
          A: "Quá khứ tiếp diễn (was/were + V-ing)",
          B: "Quá khứ hoàn thành (had + V3)",
          C: "Hiện tại hoàn thành (have/has + V3)",
          D: "Tương lai tiếp diễn (will be + V-ing)",
        },
        correct: "A",
        explanation:
          "'were repairing' có dạng was/were + V-ing → Quá khứ tiếp diễn.",
        explanationVi:
          "Nhận diện bằng cấu trúc was/were + V-ing. Thì này diễn tả hành động đang diễn ra tại một thời điểm trong quá khứ.",
      },
      {
        kind: "mcq",
        id: "qktd-l1-q10",
        sentence: "Last night at nine, the IT team was installing the security update.",
        translation: "Chín giờ tối qua, nhóm IT đang cài bản cập nhật bảo mật.",
        grammarHint: "Chú ý: 'was installing' (was/were + V-ing) → Quá khứ tiếp diễn",
        question: "Câu trên thuộc thì nào?",
        options: {
          A: "Hiện tại hoàn thành (have/has + V3)",
          B: "Tương lai tiếp diễn (will be + V-ing)",
          C: "Quá khứ tiếp diễn (was/were + V-ing)",
          D: "Quá khứ hoàn thành tiếp diễn (had been + V-ing)",
        },
        correct: "C",
        explanation:
          "'was installing' có dạng was/were + V-ing → Quá khứ tiếp diễn.",
        explanationVi:
          "Nhận diện bằng cấu trúc was/were + V-ing. Thì này diễn tả hành động đang diễn ra tại một thời điểm trong quá khứ.",
      },
      {
        kind: "mcq",
        id: "qktd-l1-q11",
        sentence: "The office was being renovated during the summer of 2023.",
        translation: "Văn phòng đang được cải tạo trong mùa hè năm 2023.",
        grammarHint: "Chú ý: 'was being renovated' (was/were being + V3) → Quá khứ tiếp diễn (bị động)",
        question: "Câu trên thuộc thì nào?",
        options: {
          A: "Tương lai tiếp diễn (will be + V-ing)",
          B: "Quá khứ tiếp diễn (was/were + V-ing)",
          C: "Quá khứ hoàn thành tiếp diễn (had been + V-ing)",
          D: "Quá khứ đơn (V-ed / V2)",
        },
        correct: "B",
        explanation:
          "'was being renovated' có dạng was/were being + V3 → Quá khứ tiếp diễn (bị động).",
        explanationVi:
          "Nhận diện bằng cấu trúc was/were being + V3. Bị động vì chủ ngữ nhận hành động. Thì này diễn tả hành động đang diễn ra tại một thời điểm trong quá khứ.",
      },
      {
        kind: "mcq",
        id: "qktd-l1-q12",
        sentence: "Ms. Tanaka was working from home all last week.",
        translation: "Cô Tanaka làm việc tại nhà suốt tuần trước.",
        grammarHint: "Chú ý: 'was working' (was/were + V-ing) → Quá khứ tiếp diễn",
        question: "Câu trên thuộc thì nào?",
        options: {
          A: "Quá khứ hoàn thành tiếp diễn (had been + V-ing)",
          B: "Quá khứ đơn (V-ed / V2)",
          C: "Hiện tại tiếp diễn (am/is/are + V-ing)",
          D: "Quá khứ tiếp diễn (was/were + V-ing)",
        },
        correct: "D",
        explanation:
          "'was working' có dạng was/were + V-ing → Quá khứ tiếp diễn.",
        explanationVi:
          "Nhận diện bằng cấu trúc was/were + V-ing. Thì này diễn tả hành động đang diễn ra tại một thời điểm trong quá khứ.",
      },
      {
        kind: "mcq",
        id: "qktd-l1-q13",
        sentence: "The sales representatives were visiting clients in Osaka at that time.",
        translation: "Vào thời điểm đó, các nhân viên kinh doanh đang đi gặp khách hàng ở Osaka.",
        grammarHint: "Chú ý: 'were visiting' (was/were + V-ing) → Quá khứ tiếp diễn",
        question: "Câu trên thuộc thì nào?",
        options: {
          A: "Quá khứ đơn (V-ed / V2)",
          B: "Hiện tại tiếp diễn (am/is/are + V-ing)",
          C: "Quá khứ tiếp diễn (was/were + V-ing)",
          D: "Quá khứ hoàn thành (had + V3)",
        },
        correct: "C",
        explanation:
          "'were visiting' có dạng was/were + V-ing → Quá khứ tiếp diễn.",
        explanationVi:
          "Nhận diện bằng cấu trúc was/were + V-ing. Thì này diễn tả hành động đang diễn ra tại một thời điểm trong quá khứ.",
      },
      {
        kind: "mcq",
        id: "qktd-l1-q14",
        sentence: "Between two and four yesterday afternoon, the board was discussing the merger.",
        translation: "Từ hai đến bốn giờ chiều qua, hội đồng đang thảo luận về vụ sáp nhập.",
        grammarHint: "Chú ý: 'was discussing' (was/were + V-ing) → Quá khứ tiếp diễn",
        question: "Câu trên thuộc thì nào?",
        options: {
          A: "Quá khứ tiếp diễn (was/were + V-ing)",
          B: "Hiện tại tiếp diễn (am/is/are + V-ing)",
          C: "Quá khứ hoàn thành (had + V3)",
          D: "Hiện tại hoàn thành (have/has + V3)",
        },
        correct: "A",
        explanation:
          "'was discussing' có dạng was/were + V-ing → Quá khứ tiếp diễn.",
        explanationVi:
          "Nhận diện bằng cấu trúc was/were + V-ing. Thì này diễn tả hành động đang diễn ra tại một thời điểm trong quá khứ.",
      },
      {
        kind: "mcq",
        id: "qktd-l1-q15",
        sentence: "The new machines were running at full capacity last Friday afternoon.",
        translation: "Chiều thứ Sáu tuần trước, các máy mới đang chạy hết công suất.",
        grammarHint: "Chú ý: 'were running' (was/were + V-ing) → Quá khứ tiếp diễn",
        question: "Câu trên thuộc thì nào?",
        options: {
          A: "Quá khứ hoàn thành (had + V3)",
          B: "Hiện tại hoàn thành (have/has + V3)",
          C: "Tương lai tiếp diễn (will be + V-ing)",
          D: "Quá khứ tiếp diễn (was/were + V-ing)",
        },
        correct: "D",
        explanation:
          "'were running' có dạng was/were + V-ing → Quá khứ tiếp diễn.",
        explanationVi:
          "Nhận diện bằng cấu trúc was/were + V-ing. Thì này diễn tả hành động đang diễn ra tại một thời điểm trong quá khứ.",
      },
      {
        kind: "mcq",
        id: "qktd-l1-q16",
        sentence: "At this time yesterday, the accountant was checking the invoices.",
        translation: "Giờ này hôm qua, kế toán đang kiểm tra hóa đơn.",
        grammarHint: "Chú ý: 'was checking' (was/were + V-ing) → Quá khứ tiếp diễn",
        question: "Câu trên thuộc thì nào?",
        options: {
          A: "Hiện tại hoàn thành (have/has + V3)",
          B: "Quá khứ tiếp diễn (was/were + V-ing)",
          C: "Tương lai tiếp diễn (will be + V-ing)",
          D: "Quá khứ hoàn thành tiếp diễn (had been + V-ing)",
        },
        correct: "B",
        explanation:
          "'was checking' có dạng was/were + V-ing → Quá khứ tiếp diễn.",
        explanationVi:
          "Nhận diện bằng cấu trúc was/were + V-ing. Thì này diễn tả hành động đang diễn ra tại một thời điểm trong quá khứ.",
      },
      {
        kind: "mcq",
        id: "qktd-l1-q17",
        sentence: "The guests were arriving at the hotel throughout the evening.",
        translation: "Khách đang lần lượt đến khách sạn suốt buổi tối.",
        grammarHint: "Chú ý: 'were arriving' (was/were + V-ing) → Quá khứ tiếp diễn",
        question: "Câu trên thuộc thì nào?",
        options: {
          A: "Quá khứ tiếp diễn (was/were + V-ing)",
          B: "Tương lai tiếp diễn (will be + V-ing)",
          C: "Quá khứ hoàn thành tiếp diễn (had been + V-ing)",
          D: "Quá khứ đơn (V-ed / V2)",
        },
        correct: "A",
        explanation:
          "'were arriving' có dạng was/were + V-ing → Quá khứ tiếp diễn.",
        explanationVi:
          "Nhận diện bằng cấu trúc was/were + V-ing. Thì này diễn tả hành động đang diễn ra tại một thời điểm trong quá khứ.",
      },
      {
        kind: "mcq",
        id: "qktd-l1-q18",
        sentence: "The company was hiring seasonal staff all through December.",
        translation: "Công ty đang tuyển nhân viên thời vụ suốt tháng Mười Hai.",
        grammarHint: "Chú ý: 'was hiring' (was/were + V-ing) → Quá khứ tiếp diễn",
        question: "Câu trên thuộc thì nào?",
        options: {
          A: "Quá khứ hoàn thành tiếp diễn (had been + V-ing)",
          B: "Quá khứ đơn (V-ed / V2)",
          C: "Quá khứ tiếp diễn (was/were + V-ing)",
          D: "Hiện tại tiếp diễn (am/is/are + V-ing)",
        },
        correct: "C",
        explanation:
          "'was hiring' có dạng was/were + V-ing → Quá khứ tiếp diễn.",
        explanationVi:
          "Nhận diện bằng cấu trúc was/were + V-ing. Thì này diễn tả hành động đang diễn ra tại một thời điểm trong quá khứ.",
      },
      {
        kind: "mcq",
        id: "qktd-l1-q19",
        sentence: "Our team was working on the proposal at midnight last night.",
        translation: "Lúc nửa đêm qua, nhóm chúng tôi đang làm bản đề xuất.",
        grammarHint: "Chú ý: 'was working' (was/were + V-ing) → Quá khứ tiếp diễn",
        question: "Câu trên thuộc thì nào?",
        options: {
          A: "Quá khứ đơn (V-ed / V2)",
          B: "Quá khứ tiếp diễn (was/were + V-ing)",
          C: "Hiện tại tiếp diễn (am/is/are + V-ing)",
          D: "Quá khứ hoàn thành (had + V3)",
        },
        correct: "B",
        explanation:
          "'was working' có dạng was/were + V-ing → Quá khứ tiếp diễn.",
        explanationVi:
          "Nhận diện bằng cấu trúc was/were + V-ing. Thì này diễn tả hành động đang diễn ra tại một thời điểm trong quá khứ.",
      },
      {
        kind: "mcq",
        id: "qktd-l1-q20",
        sentence: "The conference room was being cleaned at eight o'clock this morning.",
        translation: "Lúc tám giờ sáng nay, phòng họp đang được dọn dẹp.",
        grammarHint: "Chú ý: 'was being cleaned' (was/were being + V3) → Quá khứ tiếp diễn (bị động)",
        question: "Câu trên thuộc thì nào?",
        options: {
          A: "Hiện tại tiếp diễn (am/is/are + V-ing)",
          B: "Quá khứ hoàn thành (had + V3)",
          C: "Hiện tại hoàn thành (have/has + V3)",
          D: "Quá khứ tiếp diễn (was/were + V-ing)",
        },
        correct: "D",
        explanation:
          "'was being cleaned' có dạng was/were being + V3 → Quá khứ tiếp diễn (bị động).",
        explanationVi:
          "Nhận diện bằng cấu trúc was/were being + V3. Bị động vì chủ ngữ nhận hành động. Thì này diễn tả hành động đang diễn ra tại một thời điểm trong quá khứ.",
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
      "Bấm vào từ/cụm là dấu hiệu nhận biết thì Quá khứ tiếp diễn.",
    difficulty: "easy",
    passThreshold: 80,
    questions: [
      {
        kind: "highlight",
        id: "qktd-l2-q01",
        sentence: "While the manager was presenting the results, the lights went out.",
        translation: "Trong lúc quản lý đang trình bày kết quả thì mất điện.",
        instruction: "Bấm vào từ/cụm là dấu hiệu nhận biết thì Quá khứ tiếp diễn.",
        correctWords: ["While"],
        explanation:
          "'While' (trong khi) đi với hành động đang kéo dài → Quá khứ tiếp diễn 'was presenting'.",
      },
      {
        kind: "highlight",
        id: "qktd-l2-q02",
        sentence: "The staff were having lunch when the fire alarm went off.",
        translation: "Nhân viên đang ăn trưa thì chuông báo cháy reo.",
        instruction: "Bấm vào từ/cụm là dấu hiệu nhận biết thì Quá khứ tiếp diễn.",
        correctWords: ["when"],
        explanation:
          "'when' nối hành động ngắn xen vào (went off) với hành động đang diễn ra (were having).",
      },
      {
        kind: "highlight",
        id: "qktd-l2-q03",
        sentence: "At that moment, the director was signing the contract.",
        translation: "Đúng lúc đó, giám đốc đang ký hợp đồng.",
        instruction: "Bấm vào từ/cụm là dấu hiệu nhận biết thì Quá khứ tiếp diễn.",
        correctWords: ["At", "that", "moment"],
        explanation:
          "'At that moment' = một thời điểm cụ thể trong quá khứ → hành động đang diễn ra.",
      },
      {
        kind: "highlight",
        id: "qktd-l2-q04",
        sentence: "This time last year, we were opening our second branch.",
        translation: "Giờ này năm ngoái, chúng tôi đang khai trương chi nhánh thứ hai.",
        instruction: "Bấm vào từ/cụm là dấu hiệu nhận biết thì Quá khứ tiếp diễn.",
        correctWords: ["This", "time", "last", "year"],
        explanation:
          "'This time last year' = đúng thời điểm này năm ngoái → Quá khứ tiếp diễn.",
      },
      {
        kind: "highlight",
        id: "qktd-l2-q05",
        sentence: "Our team was working on the report all day yesterday.",
        translation: "Nhóm chúng tôi làm báo cáo suốt cả ngày hôm qua.",
        instruction: "Bấm vào từ/cụm là dấu hiệu nhận biết thì Quá khứ tiếp diễn.",
        correctWords: ["all", "day", "yesterday"],
        explanation:
          "'All day yesterday' nhấn mạnh hành động kéo dài suốt một khoảng trong quá khứ.",
      },
      {
        kind: "highlight",
        id: "qktd-l2-q06",
        sentence: "At 9 o'clock last night, the engineers were fixing the network.",
        translation: "Lúc 9 giờ tối qua, các kỹ sư đang sửa mạng.",
        instruction: "Bấm vào từ/cụm là dấu hiệu nhận biết thì Quá khứ tiếp diễn.",
        correctWords: ["At", "9", "o'clock", "last", "night"],
        explanation:
          "Giờ cụ thể trong quá khứ ('At 9 o'clock last night') → hành động đang diễn ra lúc đó.",
      },
      {
        kind: "highlight",
        id: "qktd-l2-q07",
        sentence: "As the speaker was finishing her talk, several guests left the room.",
        translation: "Khi diễn giả đang kết thúc bài nói, vài vị khách rời phòng.",
        instruction: "Bấm vào từ/cụm là dấu hiệu nhận biết thì Quá khứ tiếp diễn.",
        correctWords: ["As"],
        explanation:
          "'As' (khi/trong lúc) đi với hành động đang diễn ra → 'was finishing'.",
      },
      {
        kind: "highlight",
        id: "qktd-l2-q08",
        sentence: "The interns were filing documents while the supervisor was attending a meeting.",
        translation: "Thực tập sinh đang xếp hồ sơ trong khi giám sát đang họp.",
        instruction: "Bấm vào từ/cụm là dấu hiệu nhận biết thì Quá khứ tiếp diễn.",
        correctWords: ["while"],
        explanation:
          "'while' nối hai hành động cùng đang diễn ra song song trong quá khứ.",
      },
      {
        kind: "highlight",
        id: "qktd-l2-q09",
        sentence: "At that time, the company was struggling with high costs.",
        translation: "Vào thời điểm đó, công ty đang chật vật vì chi phí cao.",
        instruction: "Bấm vào từ/cụm là dấu hiệu nhận biết thì Quá khứ tiếp diễn.",
        correctWords: ["At", "that", "time"],
        explanation:
          "'At that time' = vào thời điểm đó (quá khứ) → tình huống đang diễn ra.",
      },
      {
        kind: "highlight",
        id: "qktd-l2-q10",
        sentence: "The phone rang while I was writing the email to the client.",
        translation: "Điện thoại reo trong lúc tôi đang viết email cho khách.",
        instruction: "Bấm vào từ/cụm là dấu hiệu nhận biết thì Quá khứ tiếp diễn.",
        correctWords: ["while"],
        explanation:
          "'while' + hành động đang diễn ra 'was writing'; 'rang' là hành động ngắn xen vào.",
      },
      {
        kind: "highlight",
        id: "qktd-l2-q11",
        sentence: "When the inspector arrived, the workers were cleaning the equipment.",
        translation: "Khi thanh tra đến, công nhân đang lau dọn thiết bị.",
        instruction: "Bấm vào từ/cụm là dấu hiệu nhận biết thì Quá khứ tiếp diễn.",
        correctWords: ["When"],
        explanation:
          "'When' + hành động ngắn (arrived) → mệnh đề còn lại là hành động đang diễn ra.",
      },
      {
        kind: "highlight",
        id: "qktd-l2-q12",
        sentence: "The printer was making a strange noise all morning.",
        translation: "Máy in kêu lạ suốt cả buổi sáng.",
        instruction: "Bấm vào từ/cụm là dấu hiệu nhận biết thì Quá khứ tiếp diễn.",
        correctWords: ["all", "morning"],
        explanation:
          "'All morning' nhấn mạnh hành động kéo dài liên tục.",
      },
      {
        kind: "highlight",
        id: "qktd-l2-q13",
        sentence: "At noon yesterday, the delegates were touring the factory.",
        translation: "Trưa hôm qua, đoàn đại biểu đang tham quan nhà máy.",
        instruction: "Bấm vào từ/cụm là dấu hiệu nhận biết thì Quá khứ tiếp diễn.",
        correctWords: ["At", "noon", "yesterday"],
        explanation:
          "Thời điểm cụ thể trong quá khứ ('At noon yesterday') → đang diễn ra.",
      },
      {
        kind: "highlight",
        id: "qktd-l2-q14",
        sentence: "The sales team was celebrating when the CEO walked in.",
        translation: "Đội bán hàng đang ăn mừng thì giám đốc bước vào.",
        instruction: "Bấm vào từ/cụm là dấu hiệu nhận biết thì Quá khứ tiếp diễn.",
        correctWords: ["when"],
        explanation:
          "'when' + hành động ngắn (walked in) cắt ngang hành động đang diễn ra (was celebrating).",
      },
      {
        kind: "highlight",
        id: "qktd-l2-q15",
        sentence: "Throughout the afternoon, technicians were testing every alarm.",
        translation: "Suốt buổi chiều, kỹ thuật viên đang kiểm tra từng chuông báo.",
        instruction: "Bấm vào từ/cụm là dấu hiệu nhận biết thì Quá khứ tiếp diễn.",
        correctWords: ["Throughout", "the", "afternoon"],
        explanation:
          "'Throughout the afternoon' = suốt buổi chiều → hành động kéo dài.",
      },
      {
        kind: "highlight",
        id: "qktd-l2-q16",
        sentence: "At three o'clock on Friday, we were discussing the budget.",
        translation: "Lúc ba giờ chiều thứ Sáu, chúng tôi đang bàn về ngân sách.",
        instruction: "Bấm vào từ/cụm là dấu hiệu nhận biết thì Quá khứ tiếp diễn.",
        correctWords: ["At", "three", "o'clock", "on", "Friday"],
        explanation:
          "Mốc giờ cụ thể trong quá khứ → hành động đang diễn ra lúc đó.",
      },
      {
        kind: "highlight",
        id: "qktd-l2-q17",
        sentence: "While customers were waiting, staff handed out free coffee.",
        translation: "Trong lúc khách đang chờ, nhân viên phát cà phê miễn phí.",
        instruction: "Bấm vào từ/cụm là dấu hiệu nhận biết thì Quá khứ tiếp diễn.",
        correctWords: ["While"],
        explanation:
          "'While' + hành động đang kéo dài 'were waiting'.",
      },
      {
        kind: "highlight",
        id: "qktd-l2-q18",
        sentence: "The factory was producing 500 units an hour at that point.",
        translation: "Ở thời điểm đó, nhà máy đang sản xuất 500 sản phẩm mỗi giờ.",
        instruction: "Bấm vào từ/cụm là dấu hiệu nhận biết thì Quá khứ tiếp diễn.",
        correctWords: ["at", "that", "point"],
        explanation:
          "'At that point' = vào thời điểm đó → tình huống đang diễn ra trong quá khứ.",
      },
      {
        kind: "highlight",
        id: "qktd-l2-q19",
        sentence: "Just as the meeting was starting, the power failed.",
        translation: "Ngay khi cuộc họp đang bắt đầu thì mất điện.",
        instruction: "Bấm vào từ/cụm là dấu hiệu nhận biết thì Quá khứ tiếp diễn.",
        correctWords: ["Just", "as"],
        explanation:
          "'Just as' (ngay lúc) + hành động đang diễn ra 'was starting'.",
      },
      {
        kind: "highlight",
        id: "qktd-l2-q20",
        sentence: "This time yesterday, the auditors were reviewing our accounts.",
        translation: "Giờ này hôm qua, kiểm toán viên đang rà soát sổ sách của chúng tôi.",
        instruction: "Bấm vào từ/cụm là dấu hiệu nhận biết thì Quá khứ tiếp diễn.",
        correctWords: ["This", "time", "yesterday"],
        explanation:
          "'This time yesterday' = giờ này hôm qua → Quá khứ tiếp diễn.",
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
        id: "qktd-l3-q01",
        sentence: "At 8 a.m. yesterday, the manager _____ a call with the Tokyo office.",
        translation: "Lúc 8 giờ sáng hôm qua, quản lý đang có cuộc gọi với văn phòng Tokyo.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "had",
          B: "is having",
          C: "has had",
          D: "was having",
        },
        correct: "D",
        explanation:
          "'Đang' + giờ cụ thể hôm qua → Quá khứ tiếp diễn 'was having'.",
        explanationVi:
          "Loại: “had” là động từ have (có), sai nghĩa · “is having” là Hiện tại tiếp diễn · “has had” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "qktd-l3-q02",
        sentence: "The technicians _____ the system when the power went out.",
        translation: "Các kỹ thuật viên đang nâng cấp hệ thống thì mất điện.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "upgraded",
          B: "are upgrading",
          C: "were upgrading",
          D: "had upgraded",
        },
        correct: "C",
        explanation:
          "'Đang … thì' = hành động đang diễn ra bị cắt ngang → 'were upgrading'.",
        explanationVi:
          "Loại: “upgraded” là Quá khứ đơn · “are upgrading” là Hiện tại tiếp diễn · “had upgraded” là Quá khứ hoàn thành.",
      },
      {
        kind: "mcq",
        id: "qktd-l3-q03",
        sentence: "While Mr. Lee _____ abroad, his assistant handled all his emails.",
        translation: "Trong lúc ông Lee đang công tác nước ngoài, trợ lý xử lý toàn bộ email.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "was traveling",
          B: "travels",
          C: "has traveled",
          D: "will travel",
        },
        correct: "A",
        explanation:
          "'Trong lúc đang' + 'While' → Quá khứ tiếp diễn 'was traveling'.",
        explanationVi:
          "Loại: “travels” là Hiện tại đơn · “has traveled” là Hiện tại hoàn thành · “will travel” là Tương lai đơn.",
      },
      {
        kind: "mcq",
        id: "qktd-l3-q04",
        sentence: "This time last month, we _____ for the trade fair.",
        translation: "Giờ này tháng trước, chúng tôi đang chuẩn bị cho hội chợ.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "prepare",
          B: "are preparing",
          C: "will prepare",
          D: "were preparing",
        },
        correct: "D",
        explanation:
          "'Giờ này tháng trước' → Quá khứ tiếp diễn 'were preparing'.",
        explanationVi:
          "Loại: “prepare” là Hiện tại đơn · “are preparing” là Hiện tại tiếp diễn · “will prepare” là Tương lai đơn.",
      },
      {
        kind: "mcq",
        id: "qktd-l3-q05",
        sentence: "The guests _____ dinner when the speeches began.",
        translation: "Khách mời đang dùng bữa tối thì các bài phát biểu bắt đầu.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "ate",
          B: "were eating",
          C: "are eating",
          D: "have eaten",
        },
        correct: "B",
        explanation:
          "'Đang … thì' → hành động dài 'were eating' bị hành động ngắn 'began' xen vào.",
        explanationVi:
          "Loại: “ate” là Quá khứ đơn · “are eating” là Hiện tại tiếp diễn · “have eaten” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "qktd-l3-q06",
        sentence: "Ms. Diaz _____ the presentation slides all evening yesterday.",
        translation: "Suốt tối hôm qua, cô Diaz đang chỉnh sửa slide thuyết trình.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "was editing",
          B: "edits",
          C: "is editing",
          D: "will be editing",
        },
        correct: "A",
        explanation:
          "'Suốt tối hôm qua' + 'đang' → Quá khứ tiếp diễn 'was editing'.",
        explanationVi:
          "Loại: “edits” là Hiện tại đơn · “is editing” là Hiện tại tiếp diễn · “will be editing” là Tương lai tiếp diễn.",
      },
      {
        kind: "mcq",
        id: "qktd-l3-q07",
        sentence: "The roads _____ when the delivery van left the warehouse.",
        translation: "Đường đang được sửa thì xe giao hàng rời kho.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "were repairing",
          B: "are being repaired",
          C: "were being repaired",
          D: "repaired",
        },
        correct: "C",
        explanation:
          "'Đang được sửa' = bị động Quá khứ tiếp diễn: were being + V3.",
        explanationVi:
          "Loại: “were repairing” là Quá khứ tiếp diễn · “are being repaired” là Hiện tại tiếp diễn bị động · “repaired” là Quá khứ đơn.",
      },
      {
        kind: "mcq",
        id: "qktd-l3-q08",
        sentence: "At that time, the company _____ only two products.",
        translation: "Vào thời điểm đó, công ty chỉ đang sản xuất hai sản phẩm.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "manufactures",
          B: "was manufacturing",
          C: "has manufactured",
          D: "will manufacture",
        },
        correct: "B",
        explanation:
          "'Vào thời điểm đó' (quá khứ) + 'đang' → 'was manufacturing'.",
        explanationVi:
          "Loại: “manufactures” là Hiện tại đơn · “has manufactured” là Hiện tại hoàn thành · “will manufacture” là Tương lai đơn.",
      },
      {
        kind: "mcq",
        id: "qktd-l3-q09",
        sentence: "I _____ the report when you called me yesterday.",
        translation: "Tôi đang viết báo cáo thì hôm qua bạn gọi.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "write",
          B: "am writing",
          C: "have written",
          D: "was writing",
        },
        correct: "D",
        explanation:
          "'Đang … thì bạn gọi' → 'was writing'.",
        explanationVi:
          "Loại: “write” là Hiện tại đơn · “am writing” là Hiện tại tiếp diễn · “have written” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "qktd-l3-q10",
        sentence: "The new interns _____ by Ms. Park when I arrived.",
        translation: "Các thực tập sinh mới đang được cô Park hướng dẫn khi tôi đến.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "were training",
          B: "are trained",
          C: "were being trained",
          D: "have trained",
        },
        correct: "C",
        explanation:
          "'Đang được hướng dẫn' + 'by Ms. Park' → bị động: were being trained.",
        explanationVi:
          "Loại: “were training” là Quá khứ tiếp diễn · “are trained” là Hiện tại đơn bị động · “have trained” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "qktd-l3-q11",
        sentence: "While the team _____ the budget, the CFO joined the meeting.",
        translation: "Trong khi nhóm đang rà soát ngân sách thì giám đốc tài chính vào họp.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "was reviewing",
          B: "reviews",
          C: "has reviewed",
          D: "will review",
        },
        correct: "A",
        explanation:
          "'While' + 'đang' → 'was reviewing'.",
        explanationVi:
          "Loại: “reviews” là Hiện tại đơn · “has reviewed” là Hiện tại hoàn thành · “will review” là Tương lai đơn.",
      },
      {
        kind: "mcq",
        id: "qktd-l3-q12",
        sentence: "The printer _____ properly, so we sent the files to a copy shop.",
        translation: "Máy in đang không hoạt động bình thường nên chúng tôi gửi file ra tiệm photo.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "doesn't work",
          B: "hasn't worked",
          C: "won't work",
          D: "wasn't working",
        },
        correct: "D",
        explanation:
          "Tình trạng đang diễn ra trong quá khứ ('so we sent') → 'wasn't working'.",
        explanationVi:
          "Loại: “doesn't work” là Hiện tại đơn · “hasn't worked” là Hiện tại hoàn thành · “won't work” là Hiện tại đơn.",
      },
      {
        kind: "mcq",
        id: "qktd-l3-q13",
        sentence: "At midnight, the servers _____ the backup.",
        translation: "Lúc nửa đêm (hôm qua), máy chủ vẫn đang chạy sao lưu.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "still run",
          B: "were still running",
          C: "are still running",
          D: "will still run",
        },
        correct: "B",
        explanation:
          "Mốc giờ trong quá khứ + 'vẫn đang' → 'were still running'.",
        explanationVi:
          "Loại: “still run” là Hiện tại đơn · “are still running” là Hiện tại tiếp diễn · “will still run” là Tương lai đơn.",
      },
      {
        kind: "mcq",
        id: "qktd-l3-q14",
        sentence: "When the client arrived, the receptionist _____ on the phone.",
        translation: "Khi khách đến, lễ tân đang nói chuyện điện thoại.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "was talking",
          B: "talks",
          C: "has talked",
          D: "is talking",
        },
        correct: "A",
        explanation:
          "'When' + hành động ngắn 'arrived' → mệnh đề kia là 'was talking'.",
        explanationVi:
          "Loại: “talks” là Hiện tại đơn · “has talked” là Hiện tại hoàn thành · “is talking” là Hiện tại tiếp diễn.",
      },
      {
        kind: "mcq",
        id: "qktd-l3-q15",
        sentence: "The workers _____ overtime throughout the holiday season last year.",
        translation: "Công nhân đang làm thêm giờ suốt mùa lễ năm ngoái.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "work",
          B: "have worked",
          C: "were working",
          D: "are working",
        },
        correct: "C",
        explanation:
          "'Suốt mùa lễ năm ngoái' + 'đang' → 'were working'.",
        explanationVi:
          "Loại: “work” là Hiện tại đơn · “have worked” là Hiện tại hoàn thành · “are working” là Hiện tại tiếp diễn.",
      },
      {
        kind: "mcq",
        id: "qktd-l3-q16",
        sentence: "We _____ about you just as you walked in!",
        translation: "Chúng tôi vừa đang nói về bạn thì bạn bước vào!",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "talk",
          B: "were talking",
          C: "have talked",
          D: "will talk",
        },
        correct: "B",
        explanation:
          "'Just as you walked in' cắt ngang hành động đang diễn ra → 'were talking'.",
        explanationVi:
          "Loại: “talk” là Hiện tại đơn · “have talked” là Hiện tại hoàn thành · “will talk” là Tương lai đơn.",
      },
      {
        kind: "mcq",
        id: "qktd-l3-q17",
        sentence: "The share price _____ steadily all through yesterday morning.",
        translation: "Giá cổ phiếu đang tăng đều suốt sáng hôm qua.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "rises",
          B: "has risen",
          C: "will rise",
          D: "was rising",
        },
        correct: "D",
        explanation:
          "'Suốt sáng hôm qua' → quá khứ, đang diễn ra → 'was rising'.",
        explanationVi:
          "Loại: “rises” là Hiện tại đơn · “has risen” là Hiện tại hoàn thành · “will rise” là Tương lai đơn.",
      },
      {
        kind: "mcq",
        id: "qktd-l3-q18",
        sentence: "The auditors _____ our records at this time yesterday.",
        translation: "Giờ này hôm qua, kiểm toán viên đang kiểm tra hồ sơ của chúng tôi.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "check",
          B: "are checking",
          C: "were checking",
          D: "have checked",
        },
        correct: "C",
        explanation:
          "'At this time yesterday' → 'were checking'.",
        explanationVi:
          "Loại: “check” là Hiện tại đơn · “are checking” là Hiện tại tiếp diễn · “have checked” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "qktd-l3-q19",
        sentence: "As the plane _____, the passengers fastened their seat belts.",
        translation: "Khi máy bay đang hạ cánh, hành khách thắt dây an toàn.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "was landing",
          B: "lands",
          C: "has landed",
          D: "will land",
        },
        correct: "A",
        explanation:
          "'As' + 'đang' → 'was landing'.",
        explanationVi:
          "Loại: “lands” là Hiện tại đơn · “has landed” là Hiện tại hoàn thành · “will land” là Tương lai đơn.",
      },
      {
        kind: "mcq",
        id: "qktd-l3-q20",
        sentence: "The meeting room _____ when we arrived, so we waited outside.",
        translation: "Phòng họp đang được dọn khi chúng tôi đến nên chúng tôi chờ bên ngoài.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "was cleaning",
          B: "is cleaned",
          C: "has cleaned",
          D: "was being cleaned",
        },
        correct: "D",
        explanation:
          "Phòng 'đang được dọn' → bị động: was being cleaned.",
        explanationVi:
          "Loại: “was cleaning” là Quá khứ tiếp diễn · “is cleaned” là Hiện tại đơn bị động · “has cleaned” là Hiện tại hoàn thành.",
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
        id: "qktd-l4-q01",
        sentence: "The engineers _____ the bridge when the storm hit.",
        translation: "Các kỹ sư đang sửa cây cầu thì bão ập đến.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "were being repaired",
          B: "are repairing",
          C: "were repairing",
          D: "repair",
        },
        correct: "C",
        explanation:
          "Chủ ngữ 'the engineers' tự sửa → chủ động 'were repairing'.",
        explanationVi:
          "Loại: “were being repaired” là Quá khứ tiếp diễn bị động · “are repairing” là Hiện tại tiếp diễn · “repair” là Hiện tại đơn.",
      },
      {
        kind: "mcq",
        id: "qktd-l4-q02",
        sentence: "The bridge _____ when the storm hit.",
        translation: "Cây cầu đang được sửa thì bão ập đến.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "was being repaired",
          B: "was repairing",
          C: "is being repaired",
          D: "repairs",
        },
        correct: "A",
        explanation:
          "Cây cầu 'được sửa' → bị động Quá khứ tiếp diễn 'was being repaired'.",
        explanationVi:
          "Loại: “was repairing” là Quá khứ tiếp diễn · “is being repaired” là Hiện tại tiếp diễn bị động · “repairs” là Hiện tại đơn.",
      },
      {
        kind: "mcq",
        id: "qktd-l4-q03",
        sentence: "The staff _____ the new software when the system crashed.",
        translation: "Nhân viên đang chạy thử phần mềm mới thì hệ thống sập.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "were being tested",
          B: "are tested",
          C: "test",
          D: "were testing",
        },
        correct: "D",
        explanation:
          "'The staff' tự chạy thử → chủ động 'were testing'.",
        explanationVi:
          "Loại: “were being tested” là Quá khứ tiếp diễn bị động · “are tested” là Hiện tại đơn bị động · “test” là Hiện tại đơn.",
      },
      {
        kind: "mcq",
        id: "qktd-l4-q04",
        sentence: "The new software _____ by the staff when the system crashed.",
        translation: "Phần mềm mới đang được nhân viên chạy thử thì hệ thống sập.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "was testing",
          B: "was being tested",
          C: "is tested",
          D: "has tested",
        },
        correct: "B",
        explanation:
          "'By the staff' → phần mềm được thử → 'was being tested'.",
        explanationVi:
          "Loại: “was testing” là Quá khứ tiếp diễn · “is tested” là Hiện tại đơn bị động · “has tested” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "qktd-l4-q05",
        sentence: "Mr. Okafor _____ a client at the time of the fire drill.",
        translation: "Ông Okafor đang gặp khách hàng vào lúc diễn tập phòng cháy.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "was meeting",
          B: "was being met",
          C: "is meeting",
          D: "meets",
        },
        correct: "A",
        explanation:
          "Ông Okafor tự gặp khách, đang diễn ra lúc diễn tập → 'was meeting'.",
        explanationVi:
          "Loại: “was being met” là Quá khứ tiếp diễn bị động · “is meeting” là Hiện tại tiếp diễn · “meets” là Hiện tại đơn.",
      },
      {
        kind: "mcq",
        id: "qktd-l4-q06",
        sentence: "The documents _____ into Spanish when the client changed the deadline.",
        translation: "Tài liệu đang được dịch sang tiếng Tây Ban Nha thì khách đổi hạn chót.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "were translating",
          B: "are translated",
          C: "were being translated",
          D: "translate",
        },
        correct: "C",
        explanation:
          "Tài liệu 'được dịch' → bị động 'were being translated'.",
        explanationVi:
          "Loại: “were translating” là Quá khứ tiếp diễn · “are translated” là Hiện tại đơn bị động · “translate” là Hiện tại đơn.",
      },
      {
        kind: "mcq",
        id: "qktd-l4-q07",
        sentence: "Several reporters _____ outside the building when the CEO appeared.",
        translation: "Nhiều phóng viên đang chờ bên ngoài tòa nhà thì giám đốc xuất hiện.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "was waiting",
          B: "were waiting",
          C: "are waiting",
          D: "wait",
        },
        correct: "B",
        explanation:
          "Chủ ngữ số nhiều 'several reporters' → 'were waiting' (không dùng was).",
        explanationVi:
          "Loại: “was waiting” là Quá khứ tiếp diễn · “are waiting” là Hiện tại tiếp diễn · “wait” là Hiện tại đơn.",
      },
      {
        kind: "mcq",
        id: "qktd-l4-q08",
        sentence: "The conference hall _____ for the awards ceremony all afternoon.",
        translation: "Hội trường đang được trang trí cho lễ trao giải suốt buổi chiều.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "was decorating",
          B: "is decorated",
          C: "decorates",
          D: "was being decorated",
        },
        correct: "D",
        explanation:
          "Hội trường 'được trang trí' → 'was being decorated'.",
        explanationVi:
          "Loại: “was decorating” là Quá khứ tiếp diễn · “is decorated” là Hiện tại đơn bị động · “decorates” là Hiện tại đơn.",
      },
      {
        kind: "mcq",
        id: "qktd-l4-q09",
        sentence: "The volunteers _____ the hall for the ceremony all afternoon.",
        translation: "Tình nguyện viên đang trang trí hội trường cho buổi lễ suốt buổi chiều.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "were being decorated",
          B: "decorates",
          C: "were decorating",
          D: "are decorated",
        },
        correct: "C",
        explanation:
          "Tình nguyện viên tự trang trí → chủ động 'were decorating'.",
        explanationVi:
          "Loại: “were being decorated” là Quá khứ tiếp diễn bị động · “decorates” là Hiện tại đơn · “are decorated” là Hiện tại đơn bị động.",
      },
      {
        kind: "mcq",
        id: "qktd-l4-q10",
        sentence: "While the products _____, a quality inspector noticed a defect.",
        translation: "Trong lúc sản phẩm đang được đóng gói, một nhân viên kiểm định phát hiện lỗi.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "were being packaged",
          B: "were packaging",
          C: "are packaged",
          D: "packaged",
        },
        correct: "A",
        explanation:
          "Sản phẩm 'được đóng gói' → 'were being packaged'.",
        explanationVi:
          "Loại: “were packaging” là Quá khứ tiếp diễn · “are packaged” là Hiện tại đơn bị động · “packaged” là Quá khứ đơn.",
      },
      {
        kind: "mcq",
        id: "qktd-l4-q11",
        sentence: "While the workers _____ the products, a quality inspector noticed a defect.",
        translation: "Trong lúc công nhân đang đóng gói sản phẩm, một nhân viên kiểm định phát hiện lỗi.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "were being packaged",
          B: "are packaged",
          C: "packages",
          D: "were packaging",
        },
        correct: "D",
        explanation:
          "Công nhân tự đóng gói → chủ động 'were packaging'.",
        explanationVi:
          "Loại: “were being packaged” là Quá khứ tiếp diễn bị động · “are packaged” là Hiện tại đơn bị động · “packages” là Hiện tại đơn.",
      },
      {
        kind: "mcq",
        id: "qktd-l4-q12",
        sentence: "The main road _____ last week, so traffic was diverted.",
        translation: "Tuần trước con đường chính đang được trải lại mặt nên xe phải đi đường vòng.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "was resurfacing",
          B: "was being resurfaced",
          C: "is resurfaced",
          D: "resurfaces",
        },
        correct: "B",
        explanation:
          "Con đường 'được trải lại mặt' → 'was being resurfaced'.",
        explanationVi:
          "Loại: “was resurfacing” là Quá khứ tiếp diễn · “is resurfaced” là Hiện tại đơn bị động · “resurfaces” là Hiện tại đơn.",
      },
      {
        kind: "mcq",
        id: "qktd-l4-q13",
        sentence: "At 10 a.m., the candidates _____ by the hiring panel.",
        translation: "Lúc 10 giờ sáng, các ứng viên đang được hội đồng tuyển dụng phỏng vấn.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "were being interviewed",
          B: "were interviewing",
          C: "are interviewed",
          D: "interview",
        },
        correct: "A",
        explanation:
          "'By the hiring panel' → ứng viên được phỏng vấn → 'were being interviewed'.",
        explanationVi:
          "Loại: “were interviewing” là Quá khứ tiếp diễn · “are interviewed” là Hiện tại đơn bị động · “interview” là Hiện tại đơn.",
      },
      {
        kind: "mcq",
        id: "qktd-l4-q14",
        sentence: "At 10 a.m., the hiring panel _____ the final candidates.",
        translation: "Lúc 10 giờ sáng, hội đồng tuyển dụng đang phỏng vấn các ứng viên cuối cùng.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "was being interviewed",
          B: "is interviewed",
          C: "was interviewing",
          D: "interviews",
        },
        correct: "C",
        explanation:
          "Hội đồng tự phỏng vấn → chủ động 'was interviewing'.",
        explanationVi:
          "Loại: “was being interviewed” là Quá khứ tiếp diễn bị động · “is interviewed” là Hiện tại đơn bị động · “interviews” là Hiện tại đơn.",
      },
      {
        kind: "mcq",
        id: "qktd-l4-q15",
        sentence: "Our website _____ when the sale started, so many customers could not log in.",
        translation: "Website đang được cập nhật khi đợt giảm giá bắt đầu nên nhiều khách không đăng nhập được.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "was updating",
          B: "was being updated",
          C: "is updated",
          D: "updates",
        },
        correct: "B",
        explanation:
          "Website 'được cập nhật' → 'was being updated'.",
        explanationVi:
          "Loại: “was updating” là Quá khứ tiếp diễn · “is updated” là Hiện tại đơn bị động · “updates” là Hiện tại đơn.",
      },
      {
        kind: "mcq",
        id: "qktd-l4-q16",
        sentence: "The IT team _____ the website when the sale started.",
        translation: "Nhóm IT đang cập nhật website khi đợt giảm giá bắt đầu.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "was being updated",
          B: "is updated",
          C: "updates",
          D: "was updating",
        },
        correct: "D",
        explanation:
          "Nhóm IT tự cập nhật → chủ động 'was updating'.",
        explanationVi:
          "Loại: “was being updated” là Quá khứ tiếp diễn bị động · “is updated” là Hiện tại đơn bị động · “updates” là Hiện tại đơn.",
      },
      {
        kind: "mcq",
        id: "qktd-l4-q17",
        sentence: "The patients _____ by the nurses when the doctor came in.",
        translation: "Bệnh nhân đang được y tá khám thì bác sĩ bước vào.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "were examining",
          B: "are examined",
          C: "were being examined",
          D: "examine",
        },
        correct: "C",
        explanation:
          "'By the nurses' → bệnh nhân được khám → 'were being examined'.",
        explanationVi:
          "Loại: “were examining” là Quá khứ tiếp diễn · “are examined” là Hiện tại đơn bị động · “examine” là Hiện tại đơn.",
      },
      {
        kind: "mcq",
        id: "qktd-l4-q18",
        sentence: "She _____ her notes on the train when she realized she had left her laptop at home.",
        translation: "Cô ấy đang xem lại ghi chú trên tàu thì nhận ra đã để quên laptop ở nhà.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "was reviewing",
          B: "was being reviewed",
          C: "is reviewing",
          D: "reviews",
        },
        correct: "A",
        explanation:
          "Cô ấy tự xem lại ghi chú → chủ động 'was reviewing'.",
        explanationVi:
          "Loại: “was being reviewed” là Quá khứ tiếp diễn bị động · “is reviewing” là Hiện tại tiếp diễn · “reviews” là Hiện tại đơn.",
      },
      {
        kind: "mcq",
        id: "qktd-l4-q19",
        sentence: "The orders _____ when the warehouse manager canceled the shipment.",
        translation: "Đơn hàng đang được xử lý thì quản lý kho hủy lô hàng.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "were processing",
          B: "are processed",
          C: "process",
          D: "were being processed",
        },
        correct: "D",
        explanation:
          "Đơn hàng 'được xử lý' → 'were being processed'.",
        explanationVi:
          "Loại: “were processing” là Quá khứ tiếp diễn · “are processed” là Hiện tại đơn bị động · “process” là Hiện tại đơn.",
      },
      {
        kind: "mcq",
        id: "qktd-l4-q20",
        sentence: "The warehouse staff _____ the orders when the manager canceled the shipment.",
        translation: "Nhân viên kho đang xử lý đơn hàng thì quản lý hủy lô hàng.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "were being processed",
          B: "were processing",
          C: "are processed",
          D: "processes",
        },
        correct: "B",
        explanation:
          "Nhân viên kho tự xử lý → chủ động 'were processing'.",
        explanationVi:
          "Loại: “were being processed” là Quá khứ tiếp diễn bị động · “are processed” là Hiện tại đơn bị động · “processes” là Hiện tại đơn.",
      },
    ],
  },
  // ── L5: Tense Discrimination ──────────────────────────────────────────────────
  {
    level: 5,
    slug: "l5",
    name: "Phân biệt 2 thì",
    nameEn: "Tense Discrimination",
    description: "Phân biệt Quá khứ tiếp diễn với Quá khứ đơn.",
    instruction:
      "Câu dưới đây dùng Quá khứ tiếp diễn hoặc Quá khứ đơn. Đọc kỹ dấu hiệu và ngữ cảnh để chọn.",
    difficulty: "hard",
    passThreshold: 80,
    questions: [
      {
        kind: "mcq",
        id: "qktd-l5-q01",
        sentence: "We _____ the budget when the manager suddenly walked in and interrupted us.",
        translation: "Chúng tôi đang bàn ngân sách thì quản lý bất ngờ bước vào và cắt ngang.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "were discussing",
          B: "discussed",
          C: "discuss",
          D: "have discussed",
        },
        correct: "A",
        explanation:
          "'Interrupted us' cho thấy việc bàn đang dở dang → Quá khứ tiếp diễn.",
        explanationVi:
          "Loại: “discussed” là Quá khứ đơn · “discuss” là Hiện tại đơn · “have discussed” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "qktd-l5-q02",
        sentence: "When the manager walked in, the team immediately _____ the meeting.",
        translation: "Khi quản lý bước vào, nhóm lập tức bắt đầu cuộc họp.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "was starting",
          B: "starts",
          C: "has started",
          D: "started",
        },
        correct: "D",
        explanation:
          "'Immediately' = nối tiếp ngay sau → chuỗi hành động hoàn tất → Quá khứ đơn.",
        explanationVi:
          "Loại: “was starting” là Quá khứ tiếp diễn · “starts” là Hiện tại đơn · “has started” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "qktd-l5-q03",
        sentence: "The company _____ its first store in 1998.",
        translation: "Công ty mở cửa hàng đầu tiên năm 1998.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "was opening",
          B: "opened",
          C: "opens",
          D: "has opened",
        },
        correct: "B",
        explanation:
          "Sự kiện hoàn tất tại mốc 1998 → Quá khứ đơn.",
        explanationVi:
          "Loại: “was opening” là Quá khứ tiếp diễn · “opens” là Hiện tại đơn · “has opened” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "qktd-l5-q04",
        sentence: "At 7 p.m. yesterday, Ms. Lopez _____ on the quarterly report.",
        translation: "Lúc 7 giờ tối qua, cô Lopez vẫn đang làm báo cáo quý.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "was still working",
          B: "still worked",
          C: "still works",
          D: "has still worked",
        },
        correct: "A",
        explanation:
          "Giờ cụ thể + 'still' → đang diễn ra tại thời điểm đó → Quá khứ tiếp diễn.",
        explanationVi:
          "Loại: “still worked” là Quá khứ đơn · “still works” là Hiện tại đơn · “has still worked” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "qktd-l5-q05",
        sentence: "Mr. Chen _____ the contract, scanned it, and emailed it to the client.",
        translation: "Ông Chen ký hợp đồng, quét rồi gửi email cho khách.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "was signing",
          B: "signs",
          C: "signed",
          D: "has signed",
        },
        correct: "C",
        explanation:
          "Chuỗi hành động nối tiếp, mỗi việc đã xong → Quá khứ đơn.",
        explanationVi:
          "Loại: “was signing” là Quá khứ tiếp diễn · “signs” là Hiện tại đơn · “has signed” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "qktd-l5-q06",
        sentence: "While the technicians _____ the network, all online orders were put on hold.",
        translation: "Trong lúc kỹ thuật viên đang nâng cấp mạng, mọi đơn online bị tạm dừng.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "upgrade",
          B: "were upgrading",
          C: "have upgraded",
          D: "will upgrade",
        },
        correct: "B",
        explanation:
          "'While' + hành động kéo dài → Quá khứ tiếp diễn.",
        explanationVi:
          "Loại: “upgrade” là Hiện tại đơn · “have upgraded” là Hiện tại hoàn thành · “will upgrade” là Tương lai đơn.",
      },
      {
        kind: "mcq",
        id: "qktd-l5-q07",
        sentence: "The CEO _____ the award and thanked the staff.",
        translation: "Giám đốc nhận giải và cảm ơn nhân viên.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "was accepting",
          B: "accepts",
          C: "has accepted",
          D: "accepted",
        },
        correct: "D",
        explanation:
          "Hai hành động nối tiếp đã xong → Quá khứ đơn.",
        explanationVi:
          "Loại: “was accepting” là Quá khứ tiếp diễn · “accepts” là Hiện tại đơn · “has accepted” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "qktd-l5-q08",
        sentence: "Sales _____ by 15 percent last quarter.",
        translation: "Doanh số tăng 15% trong quý trước.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "were rising",
          B: "rise",
          C: "rose",
          D: "have risen",
        },
        correct: "C",
        explanation:
          "Kết quả trọn vẹn của 'last quarter' → Quá khứ đơn.",
        explanationVi:
          "Loại: “were rising” là Quá khứ tiếp diễn · “rise” là Hiện tại đơn · “have risen” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "qktd-l5-q09",
        sentence: "The guests _____ the factory at noon, so lunch was served late.",
        translation: "Lúc trưa khách vẫn đang tham quan nhà máy nên bữa trưa phục vụ muộn.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "were still touring",
          B: "still toured",
          C: "are still touring",
          D: "have still toured",
        },
        correct: "A",
        explanation:
          "Đang dở việc tham quan vào lúc trưa → Quá khứ tiếp diễn.",
        explanationVi:
          "Loại: “still toured” là Quá khứ đơn · “are still touring” là Hiện tại tiếp diễn · “have still toured” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "qktd-l5-q10",
        sentence: "Last year, the firm _____ three smaller competitors.",
        translation: "Năm ngoái công ty mua lại ba đối thủ nhỏ hơn.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "was acquiring",
          B: "acquires",
          C: "has acquired",
          D: "acquired",
        },
        correct: "D",
        explanation:
          "'Last year' + hành động đã xong → Quá khứ đơn.",
        explanationVi:
          "Loại: “was acquiring” là Quá khứ tiếp diễn · “acquires” là Hiện tại đơn · “has acquired” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "qktd-l5-q11",
        sentence: "At this time last week, I _____ to Singapore.",
        translation: "Giờ này tuần trước tôi đang bay sang Singapore.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "flew",
          B: "was flying",
          C: "fly",
          D: "have flown",
        },
        correct: "B",
        explanation:
          "'At this time last week' → đang diễn ra → Quá khứ tiếp diễn.",
        explanationVi:
          "Loại: “flew” là Quá khứ đơn · “fly” là Hiện tại đơn · “have flown” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "qktd-l5-q12",
        sentence: "Ms. Kim _____ her laptop on the train yesterday.",
        translation: "Hôm qua cô Kim để quên laptop trên tàu.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "left",
          B: "was leaving",
          C: "leaves",
          D: "has left",
        },
        correct: "A",
        explanation:
          "Hành động ngắn, xong tại 'yesterday' → Quá khứ đơn.",
        explanationVi:
          "Loại: “was leaving” là Quá khứ tiếp diễn · “leaves” là Hiện tại đơn · “has left” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "qktd-l5-q13",
        sentence: "The lights suddenly went out while the presenter _____.",
        translation: "Đèn đột ngột tắt trong lúc diễn giả đang nói.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "spoke",
          B: "speaks",
          C: "was speaking",
          D: "has spoken",
        },
        correct: "C",
        explanation:
          "'While' + hành động đang diễn ra → Quá khứ tiếp diễn.",
        explanationVi:
          "Loại: “spoke” là Quá khứ đơn · “speaks” là Hiện tại đơn · “has spoken” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "qktd-l5-q14",
        sentence: "The lights suddenly _____ out while the presenter was speaking.",
        translation: "Đèn đột ngột tắt trong lúc diễn giả đang nói.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "were going",
          B: "went",
          C: "go",
          D: "have gone",
        },
        correct: "B",
        explanation:
          "'Suddenly' = hành động ngắn xen vào → Quá khứ đơn.",
        explanationVi:
          "Loại: “were going” là Quá khứ tiếp diễn · “go” là Hiện tại đơn · “have gone” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "qktd-l5-q15",
        sentence: "The workers _____ the floor when someone slipped on it.",
        translation: "Công nhân đang lau sàn thì có người trượt ngã.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "mopped",
          B: "mop",
          C: "have mopped",
          D: "were mopping",
        },
        correct: "D",
        explanation:
          "Sàn còn ướt vì đang lau dở → Quá khứ tiếp diễn.",
        explanationVi:
          "Loại: “mopped” là Quá khứ đơn · “mop” là Hiện tại đơn · “have mopped” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "qktd-l5-q16",
        sentence: "The delivery _____ two hours late, so we missed the deadline.",
        translation: "Hàng đến trễ hai tiếng nên chúng tôi lỡ hạn.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "was arriving",
          B: "arrives",
          C: "arrived",
          D: "has arrived",
        },
        correct: "C",
        explanation:
          "Sự việc trọn vẹn trong quá khứ → Quá khứ đơn.",
        explanationVi:
          "Loại: “was arriving” là Quá khứ tiếp diễn · “arrives” là Hiện tại đơn · “has arrived” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "qktd-l5-q17",
        sentence: "The assistant _____ the files when her computer suddenly froze.",
        translation: "Trợ lý đang lưu file thì máy tính bị đơ.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "was saving",
          B: "saved",
          C: "saves",
          D: "has saved",
        },
        correct: "A",
        explanation:
          "Hành động đang làm dở bị 'froze' cắt ngang → Quá khứ tiếp diễn.",
        explanationVi:
          "Loại: “saved” là Quá khứ đơn · “saves” là Hiện tại đơn · “has saved” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "qktd-l5-q18",
        sentence: "I _____ my former colleague at the airport by chance last Monday.",
        translation: "Thứ Hai tuần trước tôi tình cờ gặp đồng nghiệp cũ ở sân bay.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "was meeting",
          B: "meet",
          C: "have met",
          D: "met",
        },
        correct: "D",
        explanation:
          "'By chance' + mốc quá khứ → hành động ngắn đã xong → Quá khứ đơn.",
        explanationVi:
          "Loại: “was meeting” là Quá khứ tiếp diễn · “meet” là Hiện tại đơn · “have met” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "qktd-l5-q19",
        sentence: "The team _____ dinner at a restaurant when the CEO called with the good news.",
        translation: "Nhóm đang ăn tối ở nhà hàng thì giám đốc gọi báo tin vui.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "had",
          B: "was having",
          C: "has",
          D: "has had",
        },
        correct: "B",
        explanation:
          "Hành động dài bị cuộc gọi cắt ngang → Quá khứ tiếp diễn.",
        explanationVi:
          "Loại: “had” là động từ have (có), sai nghĩa · “has” là Hiện tại đơn · “has had” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "qktd-l5-q20",
        sentence: "The engineers _____ the problem in just two hours.",
        translation: "Các kỹ sư giải quyết vấn đề chỉ trong hai giờ.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "solved",
          B: "were solving",
          C: "solve",
          D: "have solved",
        },
        correct: "A",
        explanation:
          "'In just two hours' = kết quả hoàn tất → Quá khứ đơn.",
        explanationVi:
          "Loại: “were solving” là Quá khứ tiếp diễn · “solve” là Hiện tại đơn · “have solved” là Hiện tại hoàn thành.",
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
        id: "qktd-l6-q01",
        sentence: "The marketing director _____ a presentation to investors when the fire alarm sounded.",
        question: "Chọn đáp án đúng:",
        options: {
          A: "gives",
          B: "has given",
          C: "will give",
          D: "was giving",
        },
        correct: "D",
        explanation:
          "Hành động đang diễn ra bị 'sounded' cắt ngang → Quá khứ tiếp diễn.",
        explanationVi:
          "Loại: “gives” là Hiện tại đơn · “has given” là Hiện tại hoàn thành · “will give” là Tương lai đơn.",
      },
      {
        kind: "mcq",
        id: "qktd-l6-q02",
        sentence: "While the renovations _____, employees worked from a temporary office downtown.",
        question: "Chọn đáp án đúng:",
        options: {
          A: "were completing",
          B: "were being completed",
          C: "completed",
          D: "complete",
        },
        correct: "B",
        explanation:
          "'While' + công trình 'được hoàn thiện' → bị động Quá khứ tiếp diễn.",
        explanationVi:
          "Loại: “were completing” là Quá khứ tiếp diễn · “completed” là Quá khứ đơn · “complete” là Hiện tại đơn.",
      },
      {
        kind: "mcq",
        id: "qktd-l6-q03",
        sentence: "Ms. Rossi _____ for the Lisbon office when she received the job offer.",
        question: "Chọn đáp án đúng:",
        options: {
          A: "was working",
          B: "works",
          C: "has worked",
          D: "will work",
        },
        correct: "A",
        explanation:
          "Đang làm ở Lisbon thì nhận lời mời → Quá khứ tiếp diễn.",
        explanationVi:
          "Loại: “works” là Hiện tại đơn · “has worked” là Hiện tại hoàn thành · “will work” là Tương lai đơn.",
      },
      {
        kind: "mcq",
        id: "qktd-l6-q04",
        sentence: "At the time of the inspection, the factory _____ at only half capacity.",
        question: "Chọn đáp án đúng:",
        options: {
          A: "operates",
          B: "has operated",
          C: "was operating",
          D: "will operate",
        },
        correct: "C",
        explanation:
          "'At the time of the inspection' = thời điểm trong quá khứ → đang diễn ra.",
        explanationVi:
          "Loại: “operates” là Hiện tại đơn · “has operated” là Hiện tại hoàn thành · “will operate” là Tương lai đơn.",
      },
      {
        kind: "mcq",
        id: "qktd-l6-q05",
        sentence: "The board _____ the new budget at its meeting last Thursday.",
        question: "Chọn đáp án đúng:",
        options: {
          A: "was approving",
          B: "approved",
          C: "approves",
          D: "has approved",
        },
        correct: "B",
        explanation:
          "'Last Thursday' + quyết định đã xong → Quá khứ đơn.",
        explanationVi:
          "Loại: “was approving” là Quá khứ tiếp diễn · “approves” là Hiện tại đơn · “has approved” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "qktd-l6-q06",
        sentence: "Mr. Haddad _____ the data when he noticed an error in the spreadsheet.",
        question: "Chọn đáp án đúng:",
        options: {
          A: "analyzes",
          B: "has analyzed",
          C: "will analyze",
          D: "was analyzing",
        },
        correct: "D",
        explanation:
          "Đang phân tích thì phát hiện lỗi → Quá khứ tiếp diễn.",
        explanationVi:
          "Loại: “analyzes” là Hiện tại đơn · “has analyzed” là Hiện tại hoàn thành · “will analyze” là Tương lai đơn.",
      },
      {
        kind: "mcq",
        id: "qktd-l6-q07",
        sentence: "The shipment _____ at the port when the customs strike began.",
        question: "Chọn đáp án đúng:",
        options: {
          A: "was unloading",
          B: "unloads",
          C: "was being unloaded",
          D: "has unloaded",
        },
        correct: "C",
        explanation:
          "Lô hàng 'được dỡ' → bị động 'was being unloaded'.",
        explanationVi:
          "Loại: “was unloading” là Quá khứ tiếp diễn · “unloads” là Hiện tại đơn · “has unloaded” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "qktd-l6-q08",
        sentence: "Customer complaints _____ steadily, so management hired more support staff.",
        question: "Chọn đáp án đúng:",
        options: {
          A: "were increasing",
          B: "increase",
          C: "are increasing",
          D: "will increase",
        },
        correct: "A",
        explanation:
          "'So management hired' (quá khứ) → xu hướng đang diễn ra lúc đó → Quá khứ tiếp diễn.",
        explanationVi:
          "Loại: “increase” là Hiện tại đơn · “are increasing” là Hiện tại tiếp diễn · “will increase” là Tương lai đơn.",
      },
      {
        kind: "mcq",
        id: "qktd-l6-q09",
        sentence: "Our team _____ the client's request at 11 p.m. last night.",
        question: "Chọn đáp án đúng:",
        options: {
          A: "discusses",
          B: "is discussing",
          C: "will discuss",
          D: "was discussing",
        },
        correct: "D",
        explanation:
          "Giờ cụ thể tối qua → Quá khứ tiếp diễn.",
        explanationVi:
          "Loại: “discusses” là Hiện tại đơn · “is discussing” là Hiện tại tiếp diễn · “will discuss” là Tương lai đơn.",
      },
      {
        kind: "mcq",
        id: "qktd-l6-q10",
        sentence: "Since the merger, the company _____ two new regional offices.",
        question: "Chọn đáp án đúng:",
        options: {
          A: "was opening",
          B: "has opened",
          C: "opens",
          D: "is opening",
        },
        correct: "B",
        explanation:
          "'Since the merger' → Hiện tại hoàn thành.",
        explanationVi:
          "Loại: “was opening” là Quá khứ tiếp diễn · “opens” là Hiện tại đơn · “is opening” là Hiện tại tiếp diễn.",
      },
      {
        kind: "mcq",
        id: "qktd-l6-q11",
        sentence: "The keynote speaker _____ the hall just as the lights went out.",
        question: "Chọn đáp án đúng:",
        options: {
          A: "was entering",
          B: "enters",
          C: "has entered",
          D: "will enter",
        },
        correct: "A",
        explanation:
          "'Just as the lights went out' cắt ngang → Quá khứ tiếp diễn.",
        explanationVi:
          "Loại: “enters” là Hiện tại đơn · “has entered” là Hiện tại hoàn thành · “will enter” là Tương lai đơn.",
      },
      {
        kind: "mcq",
        id: "qktd-l6-q12",
        sentence: "The accountants _____ the year-end figures all through last weekend.",
        question: "Chọn đáp án đúng:",
        options: {
          A: "review",
          B: "have been reviewed",
          C: "were reviewing",
          D: "will be reviewed",
        },
        correct: "C",
        explanation:
          "'All through last weekend' → hành động kéo dài trong quá khứ.",
        explanationVi:
          "Loại: “review” là Hiện tại đơn · “have been reviewed” là Hiện tại hoàn thành bị động · “will be reviewed” là Tương lai đơn bị động.",
      },
      {
        kind: "mcq",
        id: "qktd-l6-q13",
        sentence: "The new product line _____ to the public next spring.",
        question: "Chọn đáp án đúng:",
        options: {
          A: "was being introduced",
          B: "will be introduced",
          C: "introduced",
          D: "has introduced",
        },
        correct: "B",
        explanation:
          "'Next spring' → tương lai, dòng sản phẩm 'được giới thiệu' → bị động Tương lai đơn.",
        explanationVi:
          "Loại: “was being introduced” là Quá khứ tiếp diễn bị động · “introduced” là Quá khứ đơn · “has introduced” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "qktd-l6-q14",
        sentence: "While the IT team _____ the servers, the website was temporarily unavailable.",
        question: "Chọn đáp án đúng:",
        options: {
          A: "upgrades",
          B: "has upgraded",
          C: "will upgrade",
          D: "was upgrading",
        },
        correct: "D",
        explanation:
          "'While' + hành động kéo dài → Quá khứ tiếp diễn.",
        explanationVi:
          "Loại: “upgrades” là Hiện tại đơn · “has upgraded” là Hiện tại hoàn thành · “will upgrade” là Tương lai đơn.",
      },
      {
        kind: "mcq",
        id: "qktd-l6-q15",
        sentence: "The client _____ to reschedule because she was attending another meeting.",
        question: "Chọn đáp án đúng:",
        options: {
          A: "calling",
          B: "calls",
          C: "called",
          D: "has been called",
        },
        correct: "C",
        explanation:
          "Hành động đã xong ('called'); 'was attending' là bối cảnh → Quá khứ đơn.",
        explanationVi:
          "Loại: “calling” là V-ing đứng một mình, không làm động từ chính được · “calls” là Hiện tại đơn · “has been called” là Hiện tại hoàn thành bị động.",
      },
      {
        kind: "mcq",
        id: "qktd-l6-q16",
        sentence: "At 4 p.m. yesterday, the delegates _____ the new production facility.",
        question: "Chọn đáp án đúng:",
        options: {
          A: "were touring",
          B: "tour",
          C: "have toured",
          D: "will tour",
        },
        correct: "A",
        explanation:
          "Giờ cụ thể hôm qua → Quá khứ tiếp diễn.",
        explanationVi:
          "Loại: “tour” là Hiện tại đơn · “have toured” là Hiện tại hoàn thành · “will tour” là Tương lai đơn.",
      },
      {
        kind: "mcq",
        id: "qktd-l6-q17",
        sentence: "The documents _____ by the legal department when the deal fell through.",
        question: "Chọn đáp án đúng:",
        options: {
          A: "were reviewing",
          B: "are reviewed",
          C: "have reviewed",
          D: "were being reviewed",
        },
        correct: "D",
        explanation:
          "'By the legal department' → bị động 'were being reviewed'.",
        explanationVi:
          "Loại: “were reviewing” là Quá khứ tiếp diễn · “are reviewed” là Hiện tại đơn bị động · “have reviewed” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "qktd-l6-q18",
        sentence: "The company usually _____ its annual report in March.",
        question: "Chọn đáp án đúng:",
        options: {
          A: "was publishing",
          B: "publishes",
          C: "has published",
          D: "publishing",
        },
        correct: "B",
        explanation:
          "'Usually' = thói quen → Hiện tại đơn.",
        explanationVi:
          "Loại: “was publishing” là Quá khứ tiếp diễn · “has published” là Hiện tại hoàn thành · “publishing” là V-ing đứng một mình, không làm động từ chính được.",
      },
      {
        kind: "mcq",
        id: "qktd-l6-q19",
        sentence: "Mr. Abe _____ lunch with a client when the urgent email arrived.",
        question: "Chọn đáp án đúng:",
        options: {
          A: "was having",
          B: "has",
          C: "has had",
          D: "will have",
        },
        correct: "A",
        explanation:
          "Đang ăn trưa thì email đến → Quá khứ tiếp diễn.",
        explanationVi:
          "Loại: “has” là Hiện tại đơn · “has had” là Hiện tại hoàn thành · “will have” là Tương lai hoàn thành.",
      },
      {
        kind: "mcq",
        id: "qktd-l6-q20",
        sentence: "Sales representatives _____ the trade show booth throughout the three-day event last month.",
        question: "Chọn đáp án đúng:",
        options: {
          A: "staff",
          B: "have staffed",
          C: "were staffing",
          D: "will staff",
        },
        correct: "C",
        explanation:
          "'Throughout … last month' → hành động kéo dài trong quá khứ.",
        explanationVi:
          "Loại: “staff” là Hiện tại đơn · “have staffed” là Hiện tại hoàn thành · “will staff” là Tương lai đơn.",
      },
    ],
  },
];
