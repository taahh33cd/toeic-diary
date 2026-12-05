import type { Part5Level } from "@/lib/subskills/reading/types";

export const quaKhuHoanThanhLevels: Part5Level[] = [
  // ── L1: Tense Recognition ─────────────────────────────────────────────────────
  {
    level: 1,
    slug: "l1",
    name: "Nhận diện thì",
    nameEn: "Tense Recognition",
    description: "Đọc câu và xác định đây là thì gì?",
    instruction:
      "Đọc từng câu và chọn tên thì đúng. Chú ý dạng had + V3 và mốc 'trước một thời điểm quá khứ'.",
    difficulty: "easy",
    passThreshold: 80,
    questions: [
      {
        kind: "mcq",
        id: "qkht-l1-q01",
        sentence: "By 2019, the company had opened ten stores across the country.",
        translation: "Tính đến năm 2019, công ty đã mở mười cửa hàng trên cả nước.",
        grammarHint: "Chú ý: 'had opened' (had + V3) → Quá khứ hoàn thành",
        question: "Câu trên thuộc thì nào?",
        options: {
          A: "Quá khứ hoàn thành (had + V3)",
          B: "Quá khứ đơn (V-ed / V2)",
          C: "Hiện tại hoàn thành (have/has + V3)",
          D: "Quá khứ hoàn thành tiếp diễn (had been + V-ing)",
        },
        correct: "A",
        explanation:
          "'had opened' có dạng had + V3 → Quá khứ hoàn thành.",
        explanationVi:
          "Nhận diện bằng cấu trúc had + V3. Thì này diễn tả hành động xảy ra trước một mốc hoặc một hành động khác trong quá khứ.",
      },
      {
        kind: "mcq",
        id: "qkht-l1-q02",
        sentence: "By noon, the team had finished the inventory check.",
        translation: "Đến trưa, nhóm đã kiểm kho xong.",
        grammarHint: "Chú ý: 'had finished' (had + V3) → Quá khứ hoàn thành",
        question: "Câu trên thuộc thì nào?",
        options: {
          A: "Hiện tại hoàn thành (have/has + V3)",
          B: "Quá khứ hoàn thành tiếp diễn (had been + V-ing)",
          C: "Quá khứ hoàn thành (had + V3)",
          D: "Quá khứ tiếp diễn (was/were + V-ing)",
        },
        correct: "C",
        explanation:
          "'had finished' có dạng had + V3 → Quá khứ hoàn thành.",
        explanationVi:
          "Nhận diện bằng cấu trúc had + V3. Thì này diễn tả hành động xảy ra trước một mốc hoặc một hành động khác trong quá khứ.",
      },
      {
        kind: "mcq",
        id: "qkht-l1-q03",
        sentence: "Before last week's meeting, Ms. Ali had already reviewed the proposal.",
        translation: "Trước cuộc họp tuần trước, cô Ali đã xem xong bản đề xuất.",
        grammarHint: "Chú ý: 'had reviewed' (had + V3) → Quá khứ hoàn thành",
        question: "Câu trên thuộc thì nào?",
        options: {
          A: "Quá khứ hoàn thành tiếp diễn (had been + V-ing)",
          B: "Quá khứ hoàn thành (had + V3)",
          C: "Quá khứ tiếp diễn (was/were + V-ing)",
          D: "Tương lai hoàn thành (will have + V3)",
        },
        correct: "B",
        explanation:
          "'had reviewed' có dạng had + V3 → Quá khứ hoàn thành.",
        explanationVi:
          "Nhận diện bằng cấu trúc had + V3. Thì này diễn tả hành động xảy ra trước một mốc hoặc một hành động khác trong quá khứ.",
      },
      {
        kind: "mcq",
        id: "qkht-l1-q04",
        sentence: "The shipment had already left the warehouse by Monday morning.",
        translation: "Đến sáng thứ Hai, lô hàng đã rời kho.",
        grammarHint: "Chú ý: 'had left' (had + V3) → Quá khứ hoàn thành",
        question: "Câu trên thuộc thì nào?",
        options: {
          A: "Quá khứ tiếp diễn (was/were + V-ing)",
          B: "Tương lai hoàn thành (will have + V3)",
          C: "Quá khứ đơn (V-ed / V2)",
          D: "Quá khứ hoàn thành (had + V3)",
        },
        correct: "D",
        explanation:
          "'had left' có dạng had + V3 → Quá khứ hoàn thành.",
        explanationVi:
          "Nhận diện bằng cấu trúc had + V3. Thì này diễn tả hành động xảy ra trước một mốc hoặc một hành động khác trong quá khứ.",
      },
      {
        kind: "mcq",
        id: "qkht-l1-q05",
        sentence: "By the end of 2022, the firm had hired over 300 new employees.",
        translation: "Đến cuối năm 2022, công ty đã tuyển hơn 300 nhân viên mới.",
        grammarHint: "Chú ý: 'had hired' (had + V3) → Quá khứ hoàn thành",
        question: "Câu trên thuộc thì nào?",
        options: {
          A: "Tương lai hoàn thành (will have + V3)",
          B: "Quá khứ đơn (V-ed / V2)",
          C: "Quá khứ hoàn thành (had + V3)",
          D: "Hiện tại hoàn thành (have/has + V3)",
        },
        correct: "C",
        explanation:
          "'had hired' có dạng had + V3 → Quá khứ hoàn thành.",
        explanationVi:
          "Nhận diện bằng cấu trúc had + V3. Thì này diễn tả hành động xảy ra trước một mốc hoặc một hành động khác trong quá khứ.",
      },
      {
        kind: "mcq",
        id: "qkht-l1-q06",
        sentence: "The project had been completed two weeks before the deadline.",
        translation: "Dự án đã được hoàn thành trước hạn hai tuần.",
        grammarHint: "Chú ý: 'had been completed' (had been + V3) → Quá khứ hoàn thành (bị động)",
        question: "Câu trên thuộc thì nào?",
        options: {
          A: "Quá khứ hoàn thành (had + V3)",
          B: "Quá khứ đơn (V-ed / V2)",
          C: "Hiện tại hoàn thành (have/has + V3)",
          D: "Quá khứ hoàn thành tiếp diễn (had been + V-ing)",
        },
        correct: "A",
        explanation:
          "'had been completed' có dạng had been + V3 → Quá khứ hoàn thành (bị động).",
        explanationVi:
          "Nhận diện bằng cấu trúc had been + V3. Bị động vì chủ ngữ nhận hành động. Thì này diễn tả hành động xảy ra trước một mốc hoặc một hành động khác trong quá khứ.",
      },
      {
        kind: "mcq",
        id: "qkht-l1-q07",
        sentence: "By then, most of the guests had gone home.",
        translation: "Đến lúc đó, phần lớn khách đã về.",
        grammarHint: "Chú ý: 'had gone' (had + V3) → Quá khứ hoàn thành",
        question: "Câu trên thuộc thì nào?",
        options: {
          A: "Hiện tại hoàn thành (have/has + V3)",
          B: "Quá khứ hoàn thành tiếp diễn (had been + V-ing)",
          C: "Quá khứ tiếp diễn (was/were + V-ing)",
          D: "Quá khứ hoàn thành (had + V3)",
        },
        correct: "D",
        explanation:
          "'had gone' có dạng had + V3 → Quá khứ hoàn thành.",
        explanationVi:
          "Nhận diện bằng cấu trúc had + V3. Thì này diễn tả hành động xảy ra trước một mốc hoặc một hành động khác trong quá khứ.",
      },
      {
        kind: "mcq",
        id: "qkht-l1-q08",
        sentence: "Mr. Ito had never visited the Seoul office before last month's trip.",
        translation: "Trước chuyến đi tháng trước, ông Ito chưa từng đến văn phòng Seoul.",
        grammarHint: "Chú ý: 'had visited' (had + V3) → Quá khứ hoàn thành",
        question: "Câu trên thuộc thì nào?",
        options: {
          A: "Quá khứ hoàn thành tiếp diễn (had been + V-ing)",
          B: "Quá khứ hoàn thành (had + V3)",
          C: "Quá khứ tiếp diễn (was/were + V-ing)",
          D: "Tương lai hoàn thành (will have + V3)",
        },
        correct: "B",
        explanation:
          "'had visited' có dạng had + V3 → Quá khứ hoàn thành.",
        explanationVi:
          "Nhận diện bằng cấu trúc had + V3. Thì này diễn tả hành động xảy ra trước một mốc hoặc một hành động khác trong quá khứ.",
      },
      {
        kind: "mcq",
        id: "qkht-l1-q09",
        sentence: "By the time of the audit, all the records had been updated.",
        translation: "Đến lúc kiểm toán, toàn bộ hồ sơ đã được cập nhật.",
        grammarHint: "Chú ý: 'had been updated' (had been + V3) → Quá khứ hoàn thành (bị động)",
        question: "Câu trên thuộc thì nào?",
        options: {
          A: "Quá khứ hoàn thành (had + V3)",
          B: "Quá khứ tiếp diễn (was/were + V-ing)",
          C: "Tương lai hoàn thành (will have + V3)",
          D: "Quá khứ đơn (V-ed / V2)",
        },
        correct: "A",
        explanation:
          "'had been updated' có dạng had been + V3 → Quá khứ hoàn thành (bị động).",
        explanationVi:
          "Nhận diện bằng cấu trúc had been + V3. Bị động vì chủ ngữ nhận hành động. Thì này diễn tả hành động xảy ra trước một mốc hoặc một hành động khác trong quá khứ.",
      },
      {
        kind: "mcq",
        id: "qkht-l1-q10",
        sentence: "The investors had already signed the agreement before the press conference.",
        translation: "Các nhà đầu tư đã ký thỏa thuận trước buổi họp báo.",
        grammarHint: "Chú ý: 'had signed' (had + V3) → Quá khứ hoàn thành",
        question: "Câu trên thuộc thì nào?",
        options: {
          A: "Tương lai hoàn thành (will have + V3)",
          B: "Quá khứ đơn (V-ed / V2)",
          C: "Quá khứ hoàn thành (had + V3)",
          D: "Hiện tại hoàn thành (have/has + V3)",
        },
        correct: "C",
        explanation:
          "'had signed' có dạng had + V3 → Quá khứ hoàn thành.",
        explanationVi:
          "Nhận diện bằng cấu trúc had + V3. Thì này diễn tả hành động xảy ra trước một mốc hoặc một hành động khác trong quá khứ.",
      },
      {
        kind: "mcq",
        id: "qkht-l1-q11",
        sentence: "By last Friday, the new system had been installed in every branch.",
        translation: "Đến thứ Sáu tuần trước, hệ thống mới đã được lắp ở mọi chi nhánh.",
        grammarHint: "Chú ý: 'had been installed' (had been + V3) → Quá khứ hoàn thành (bị động)",
        question: "Câu trên thuộc thì nào?",
        options: {
          A: "Quá khứ đơn (V-ed / V2)",
          B: "Quá khứ hoàn thành (had + V3)",
          C: "Hiện tại hoàn thành (have/has + V3)",
          D: "Quá khứ hoàn thành tiếp diễn (had been + V-ing)",
        },
        correct: "B",
        explanation:
          "'had been installed' có dạng had been + V3 → Quá khứ hoàn thành (bị động).",
        explanationVi:
          "Nhận diện bằng cấu trúc had been + V3. Bị động vì chủ ngữ nhận hành động. Thì này diễn tả hành động xảy ra trước một mốc hoặc một hành động khác trong quá khứ.",
      },
      {
        kind: "mcq",
        id: "qkht-l1-q12",
        sentence: "Prior to the merger, the two companies had worked together on several projects.",
        translation: "Trước khi sáp nhập, hai công ty đã cùng làm nhiều dự án.",
        grammarHint: "Chú ý: 'had worked' (had + V3) → Quá khứ hoàn thành",
        question: "Câu trên thuộc thì nào?",
        options: {
          A: "Hiện tại hoàn thành (have/has + V3)",
          B: "Quá khứ hoàn thành tiếp diễn (had been + V-ing)",
          C: "Quá khứ tiếp diễn (was/were + V-ing)",
          D: "Quá khứ hoàn thành (had + V3)",
        },
        correct: "D",
        explanation:
          "'had worked' có dạng had + V3 → Quá khứ hoàn thành.",
        explanationVi:
          "Nhận diện bằng cấu trúc had + V3. Thì này diễn tả hành động xảy ra trước một mốc hoặc một hành động khác trong quá khứ.",
      },
      {
        kind: "mcq",
        id: "qkht-l1-q13",
        sentence: "By 8 a.m., the cleaning crew had prepared the conference room.",
        translation: "Đến 8 giờ sáng, đội vệ sinh đã chuẩn bị xong phòng họp.",
        grammarHint: "Chú ý: 'had prepared' (had + V3) → Quá khứ hoàn thành",
        question: "Câu trên thuộc thì nào?",
        options: {
          A: "Quá khứ hoàn thành tiếp diễn (had been + V-ing)",
          B: "Quá khứ tiếp diễn (was/were + V-ing)",
          C: "Quá khứ hoàn thành (had + V3)",
          D: "Tương lai hoàn thành (will have + V3)",
        },
        correct: "C",
        explanation:
          "'had prepared' có dạng had + V3 → Quá khứ hoàn thành.",
        explanationVi:
          "Nhận diện bằng cấu trúc had + V3. Thì này diễn tả hành động xảy ra trước một mốc hoặc một hành động khác trong quá khứ.",
      },
      {
        kind: "mcq",
        id: "qkht-l1-q14",
        sentence: "The manager had just left the office before your call.",
        translation: "Quản lý vừa rời văn phòng ngay trước khi bạn gọi.",
        grammarHint: "Chú ý: 'had left' (had + V3) → Quá khứ hoàn thành",
        question: "Câu trên thuộc thì nào?",
        options: {
          A: "Quá khứ hoàn thành (had + V3)",
          B: "Quá khứ tiếp diễn (was/were + V-ing)",
          C: "Tương lai hoàn thành (will have + V3)",
          D: "Quá khứ đơn (V-ed / V2)",
        },
        correct: "A",
        explanation:
          "'had left' có dạng had + V3 → Quá khứ hoàn thành.",
        explanationVi:
          "Nhận diện bằng cấu trúc had + V3. Thì này diễn tả hành động xảy ra trước một mốc hoặc một hành động khác trong quá khứ.",
      },
      {
        kind: "mcq",
        id: "qkht-l1-q15",
        sentence: "By the end of the quarter, sales had exceeded our expectations.",
        translation: "Đến cuối quý, doanh số đã vượt kỳ vọng.",
        grammarHint: "Chú ý: 'had exceeded' (had + V3) → Quá khứ hoàn thành",
        question: "Câu trên thuộc thì nào?",
        options: {
          A: "Tương lai hoàn thành (will have + V3)",
          B: "Quá khứ đơn (V-ed / V2)",
          C: "Hiện tại hoàn thành (have/has + V3)",
          D: "Quá khứ hoàn thành (had + V3)",
        },
        correct: "D",
        explanation:
          "'had exceeded' có dạng had + V3 → Quá khứ hoàn thành.",
        explanationVi:
          "Nhận diện bằng cấu trúc had + V3. Thì này diễn tả hành động xảy ra trước một mốc hoặc một hành động khác trong quá khứ.",
      },
      {
        kind: "mcq",
        id: "qkht-l1-q16",
        sentence: "The flight had already departed before our arrival at the airport.",
        translation: "Chuyến bay đã cất cánh trước khi chúng tôi đến sân bay.",
        grammarHint: "Chú ý: 'had departed' (had + V3) → Quá khứ hoàn thành",
        question: "Câu trên thuộc thì nào?",
        options: {
          A: "Quá khứ đơn (V-ed / V2)",
          B: "Quá khứ hoàn thành (had + V3)",
          C: "Hiện tại hoàn thành (have/has + V3)",
          D: "Quá khứ hoàn thành tiếp diễn (had been + V-ing)",
        },
        correct: "B",
        explanation:
          "'had departed' có dạng had + V3 → Quá khứ hoàn thành.",
        explanationVi:
          "Nhận diện bằng cấu trúc had + V3. Thì này diễn tả hành động xảy ra trước một mốc hoặc một hành động khác trong quá khứ.",
      },
      {
        kind: "mcq",
        id: "qkht-l1-q17",
        sentence: "By last spring, the factory had cut its energy use by 20 percent.",
        translation: "Đến mùa xuân năm ngoái, nhà máy đã giảm 20% điện năng tiêu thụ.",
        grammarHint: "Chú ý: 'had cut' (had + V3) → Quá khứ hoàn thành",
        question: "Câu trên thuộc thì nào?",
        options: {
          A: "Quá khứ hoàn thành (had + V3)",
          B: "Hiện tại hoàn thành (have/has + V3)",
          C: "Quá khứ hoàn thành tiếp diễn (had been + V-ing)",
          D: "Quá khứ tiếp diễn (was/were + V-ing)",
        },
        correct: "A",
        explanation:
          "'had cut' có dạng had + V3 → Quá khứ hoàn thành.",
        explanationVi:
          "Nhận diện bằng cấu trúc had + V3. Thì này diễn tả hành động xảy ra trước một mốc hoặc một hành động khác trong quá khứ.",
      },
      {
        kind: "mcq",
        id: "qkht-l1-q18",
        sentence: "The candidates had been informed of the results before the weekend.",
        translation: "Các ứng viên đã được báo kết quả trước cuối tuần.",
        grammarHint: "Chú ý: 'had been informed' (had been + V3) → Quá khứ hoàn thành (bị động)",
        question: "Câu trên thuộc thì nào?",
        options: {
          A: "Quá khứ hoàn thành tiếp diễn (had been + V-ing)",
          B: "Quá khứ tiếp diễn (was/were + V-ing)",
          C: "Quá khứ hoàn thành (had + V3)",
          D: "Tương lai hoàn thành (will have + V3)",
        },
        correct: "C",
        explanation:
          "'had been informed' có dạng had been + V3 → Quá khứ hoàn thành (bị động).",
        explanationVi:
          "Nhận diện bằng cấu trúc had been + V3. Bị động vì chủ ngữ nhận hành động. Thì này diễn tả hành động xảy ra trước một mốc hoặc một hành động khác trong quá khứ.",
      },
      {
        kind: "mcq",
        id: "qkht-l1-q19",
        sentence: "By that point, the company had lost several major clients.",
        translation: "Đến thời điểm đó, công ty đã mất vài khách hàng lớn.",
        grammarHint: "Chú ý: 'had lost' (had + V3) → Quá khứ hoàn thành",
        question: "Câu trên thuộc thì nào?",
        options: {
          A: "Quá khứ tiếp diễn (was/were + V-ing)",
          B: "Quá khứ hoàn thành (had + V3)",
          C: "Tương lai hoàn thành (will have + V3)",
          D: "Quá khứ đơn (V-ed / V2)",
        },
        correct: "B",
        explanation:
          "'had lost' có dạng had + V3 → Quá khứ hoàn thành.",
        explanationVi:
          "Nhận diện bằng cấu trúc had + V3. Thì này diễn tả hành động xảy ra trước một mốc hoặc một hành động khác trong quá khứ.",
      },
      {
        kind: "mcq",
        id: "qkht-l1-q20",
        sentence: "Before the renovation, the lobby had looked quite old-fashioned.",
        translation: "Trước khi cải tạo, sảnh đã trông khá cũ kỹ.",
        grammarHint: "Chú ý: 'had looked' (had + V3) → Quá khứ hoàn thành",
        question: "Câu trên thuộc thì nào?",
        options: {
          A: "Tương lai hoàn thành (will have + V3)",
          B: "Quá khứ đơn (V-ed / V2)",
          C: "Hiện tại hoàn thành (have/has + V3)",
          D: "Quá khứ hoàn thành (had + V3)",
        },
        correct: "D",
        explanation:
          "'had looked' có dạng had + V3 → Quá khứ hoàn thành.",
        explanationVi:
          "Nhận diện bằng cấu trúc had + V3. Thì này diễn tả hành động xảy ra trước một mốc hoặc một hành động khác trong quá khứ.",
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
      "Bấm vào từ/cụm là dấu hiệu nhận biết thì Quá khứ hoàn thành.",
    difficulty: "easy",
    passThreshold: 80,
    questions: [
      {
        kind: "highlight",
        id: "qkht-l2-q01",
        sentence: "By the time Ms. Grant arrived, everyone had already left.",
        translation: "Lúc cô Grant đến thì mọi người đã về hết.",
        instruction: "Bấm vào từ/cụm là dấu hiệu nhận biết thì Quá khứ hoàn thành.",
        correctWords: ["By", "the", "time", "already"],
        explanation:
          "'By the time' + 'already' → hành động xong trước một mốc quá khứ.",
      },
      {
        kind: "highlight",
        id: "qkht-l2-q02",
        sentence: "The client had signed the contract before we called.",
        translation: "Khách đã ký hợp đồng trước khi chúng tôi gọi.",
        instruction: "Bấm vào từ/cụm là dấu hiệu nhận biết thì Quá khứ hoàn thành.",
        correctWords: ["before"],
        explanation:
          "'Before' + mốc quá khứ (we called) → việc xảy ra trước dùng had + V3.",
      },
      {
        kind: "highlight",
        id: "qkht-l2-q03",
        sentence: "After the auditors had checked every file, they released their report.",
        translation: "Sau khi kiểm toán viên kiểm tra xong mọi hồ sơ, họ công bố báo cáo.",
        instruction: "Bấm vào từ/cụm là dấu hiệu nhận biết thì Quá khứ hoàn thành.",
        correctWords: ["After"],
        explanation:
          "'After' + việc xảy ra trước → Quá khứ hoàn thành.",
      },
      {
        kind: "highlight",
        id: "qkht-l2-q04",
        sentence: "We had never worked with a foreign supplier before last year.",
        translation: "Trước năm ngoái, chúng tôi chưa từng làm việc với nhà cung cấp nước ngoài.",
        instruction: "Bấm vào từ/cụm là dấu hiệu nhận biết thì Quá khứ hoàn thành.",
        correctWords: ["never", "before"],
        explanation:
          "'Never … before' + mốc quá khứ → trải nghiệm tính đến lúc đó.",
      },
      {
        kind: "highlight",
        id: "qkht-l2-q05",
        sentence: "By 2015, our firm had opened offices in five countries.",
        translation: "Đến năm 2015, công ty chúng tôi đã mở văn phòng ở năm nước.",
        instruction: "Bấm vào từ/cụm là dấu hiệu nhận biết thì Quá khứ hoàn thành.",
        correctWords: ["By", "2015"],
        explanation:
          "'By' + năm trong quá khứ → đã xong trước mốc đó.",
      },
      {
        kind: "highlight",
        id: "qkht-l2-q06",
        sentence: "The train had just left when we reached the platform.",
        translation: "Tàu vừa rời đi khi chúng tôi tới sân ga.",
        instruction: "Bấm vào từ/cụm là dấu hiệu nhận biết thì Quá khứ hoàn thành.",
        correctWords: ["just"],
        explanation:
          "'Just' (vừa mới) + had + V3 → vừa xong trước một việc quá khứ.",
      },
      {
        kind: "highlight",
        id: "qkht-l2-q07",
        sentence: "Prior to the merger, both companies had reported strong profits.",
        translation: "Trước khi sáp nhập, cả hai công ty đều báo lãi cao.",
        instruction: "Bấm vào từ/cụm là dấu hiệu nhận biết thì Quá khứ hoàn thành.",
        correctWords: ["Prior", "to"],
        explanation:
          "'Prior to' = trước → việc xảy ra trước mốc quá khứ.",
      },
      {
        kind: "highlight",
        id: "qkht-l2-q08",
        sentence: "By then, the sale had ended.",
        translation: "Đến lúc đó, đợt giảm giá đã kết thúc.",
        instruction: "Bấm vào từ/cụm là dấu hiệu nhận biết thì Quá khứ hoàn thành.",
        correctWords: ["By", "then"],
        explanation:
          "'By then' = đến lúc đó (quá khứ) → Quá khứ hoàn thành.",
      },
      {
        kind: "highlight",
        id: "qkht-l2-q09",
        sentence: "Mr. Wu had already submitted his report when the deadline was extended.",
        translation: "Ông Wu đã nộp báo cáo khi hạn chót được gia hạn.",
        instruction: "Bấm vào từ/cụm là dấu hiệu nhận biết thì Quá khứ hoàn thành.",
        correctWords: ["already"],
        explanation:
          "'Already' + had + V3 → xong trước việc gia hạn.",
      },
      {
        kind: "highlight",
        id: "qkht-l2-q10",
        sentence: "Until last month, our team had used the old software.",
        translation: "Cho đến tháng trước, nhóm chúng tôi vẫn dùng phần mềm cũ.",
        instruction: "Bấm vào từ/cụm là dấu hiệu nhận biết thì Quá khứ hoàn thành.",
        correctWords: ["Until", "last", "month"],
        explanation:
          "'Until last month' → tình trạng kéo dài đến một mốc quá khứ.",
      },
      {
        kind: "highlight",
        id: "qkht-l2-q11",
        sentence: "By late June, contractors had finished the roof.",
        translation: "Đến cuối tháng Sáu, nhà thầu đã làm xong mái.",
        instruction: "Bấm vào từ/cụm là dấu hiệu nhận biết thì Quá khứ hoàn thành.",
        correctWords: ["By", "late", "June"],
        explanation:
          "'By' + mốc quá khứ → đã hoàn tất trước đó.",
      },
      {
        kind: "highlight",
        id: "qkht-l2-q12",
        sentence: "She had already booked a hotel before her flight was confirmed.",
        translation: "Cô đã đặt khách sạn trước khi chuyến bay được xác nhận.",
        instruction: "Bấm vào từ/cụm là dấu hiệu nhận biết thì Quá khứ hoàn thành.",
        correctWords: ["already", "before"],
        explanation:
          "'Already' và 'before' cùng báo việc xảy ra trước.",
      },
      {
        kind: "highlight",
        id: "qkht-l2-q13",
        sentence: "The package had been delivered by noon.",
        translation: "Kiện hàng đã được giao trước buổi trưa.",
        instruction: "Bấm vào từ/cụm là dấu hiệu nhận biết thì Quá khứ hoàn thành.",
        correctWords: ["by", "noon"],
        explanation:
          "'By noon' → hoàn tất trước mốc trưa.",
      },
      {
        kind: "highlight",
        id: "qkht-l2-q14",
        sentence: "Once the guests had taken their seats, the ceremony began.",
        translation: "Khi khách đã ngồi vào chỗ, buổi lễ bắt đầu.",
        instruction: "Bấm vào từ/cụm là dấu hiệu nhận biết thì Quá khứ hoàn thành.",
        correctWords: ["Once"],
        explanation:
          "'Once' (một khi đã) + had + V3 → xong rồi mới đến việc sau.",
      },
      {
        kind: "highlight",
        id: "qkht-l2-q15",
        sentence: "The client had just replied to my email.",
        translation: "Khách vừa trả lời email của tôi.",
        instruction: "Bấm vào từ/cụm là dấu hiệu nhận biết thì Quá khứ hoàn thành.",
        correctWords: ["just"],
        explanation:
          "'Just' + had + V3 → vừa mới xong (tính đến lúc đó).",
      },
      {
        kind: "highlight",
        id: "qkht-l2-q16",
        sentence: "Before joining our company, Mr. Diaz had worked in banking.",
        translation: "Trước khi vào công ty, ông Diaz đã làm ngành ngân hàng.",
        instruction: "Bấm vào từ/cụm là dấu hiệu nhận biết thì Quá khứ hoàn thành.",
        correctWords: ["Before"],
        explanation:
          "'Before joining' → việc làm ngân hàng xảy ra trước.",
      },
      {
        kind: "highlight",
        id: "qkht-l2-q17",
        sentence: "By last Friday, all employees had completed the safety training.",
        translation: "Đến thứ Sáu tuần trước, mọi nhân viên đã hoàn thành khóa an toàn.",
        instruction: "Bấm vào từ/cụm là dấu hiệu nhận biết thì Quá khứ hoàn thành.",
        correctWords: ["By", "last", "Friday"],
        explanation:
          "'By last Friday' → xong trước mốc quá khứ.",
      },
      {
        kind: "highlight",
        id: "qkht-l2-q18",
        sentence: "Our sales had already doubled by 2021.",
        translation: "Đến năm 2021, doanh số của chúng tôi đã tăng gấp đôi.",
        instruction: "Bấm vào từ/cụm là dấu hiệu nhận biết thì Quá khứ hoàn thành.",
        correctWords: ["already", "by", "2021"],
        explanation:
          "'Already' + 'by 2021' → hoàn tất trước mốc quá khứ.",
      },
      {
        kind: "highlight",
        id: "qkht-l2-q19",
        sentence: "As soon as the manager had approved the budget, we placed the order.",
        translation: "Ngay khi quản lý duyệt ngân sách xong, chúng tôi đặt hàng.",
        instruction: "Bấm vào từ/cụm là dấu hiệu nhận biết thì Quá khứ hoàn thành.",
        correctWords: ["As", "soon", "as"],
        explanation:
          "'As soon as' + had + V3 → xong việc trước rồi mới làm việc sau.",
      },
      {
        kind: "highlight",
        id: "qkht-l2-q20",
        sentence: "The documents had been signed long before the investigation started.",
        translation: "Tài liệu đã được ký từ lâu trước khi cuộc điều tra bắt đầu.",
        instruction: "Bấm vào từ/cụm là dấu hiệu nhận biết thì Quá khứ hoàn thành.",
        correctWords: ["long", "before"],
        explanation:
          "'Long before' = từ rất lâu trước → Quá khứ hoàn thành.",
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
        id: "qkht-l3-q01",
        sentence: "By the time we reached the venue, the speech _____.",
        translation: "Khi chúng tôi đến hội trường thì bài phát biểu đã kết thúc rồi.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "ends",
          B: "has ended",
          C: "was ending",
          D: "had ended",
        },
        correct: "D",
        explanation:
          "'Đã … rồi' trước khi chúng tôi đến (quá khứ) → 'had ended'.",
        explanationVi:
          "Loại: “ends” là Hiện tại đơn · “has ended” là Hiện tại hoàn thành · “was ending” là Quá khứ tiếp diễn.",
      },
      {
        kind: "mcq",
        id: "qkht-l3-q02",
        sentence: "Mr. Park _____ the report before the meeting started.",
        translation: "Ông Park đã gửi báo cáo trước khi cuộc họp bắt đầu.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "sends",
          B: "has sent",
          C: "had sent",
          D: "will send",
        },
        correct: "C",
        explanation:
          "Gửi trước một việc quá khứ → 'had sent'.",
        explanationVi:
          "Loại: “sends” là Hiện tại đơn · “has sent” là Hiện tại hoàn thành · “will send” là Tương lai đơn.",
      },
      {
        kind: "mcq",
        id: "qkht-l3-q03",
        sentence: "By 2020, the company _____ over a million units.",
        translation: "Tính đến năm 2020, công ty đã bán được hơn một triệu sản phẩm.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "had sold",
          B: "sells",
          C: "has sold",
          D: "will have sold",
        },
        correct: "A",
        explanation:
          "'Tính đến 2020' (mốc quá khứ) → 'had sold'.",
        explanationVi:
          "Loại: “sells” là Hiện tại đơn · “has sold” là Hiện tại hoàn thành · “will have sold” là Tương lai hoàn thành.",
      },
      {
        kind: "mcq",
        id: "qkht-l3-q04",
        sentence: "She told us that she _____ the client twice already.",
        translation: "Cô ấy nói với chúng tôi rằng cô đã gặp khách hàng hai lần rồi.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "meets",
          B: "has met",
          C: "will meet",
          D: "had met",
        },
        correct: "D",
        explanation:
          "Câu tường thuật ở quá khứ ('told') → lùi thì: 'had met'.",
        explanationVi:
          "Loại: “meets” là Hiện tại đơn · “has met” là Hiện tại hoàn thành · “will meet” là Tương lai đơn.",
      },
      {
        kind: "mcq",
        id: "qkht-l3-q05",
        sentence: "When I arrived at the office, someone _____ the windows.",
        translation: "Khi tôi đến văn phòng thì ai đó đã mở cửa sổ rồi.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "opens",
          B: "had opened",
          C: "has opened",
          D: "will open",
        },
        correct: "B",
        explanation:
          "Mở cửa sổ xảy ra trước khi tôi đến → 'had opened'.",
        explanationVi:
          "Loại: “opens” là Hiện tại đơn · “has opened” là Hiện tại hoàn thành · “will open” là Tương lai đơn.",
      },
      {
        kind: "mcq",
        id: "qkht-l3-q06",
        sentence: "The tickets _____ out before the concert was even announced.",
        translation: "Vé đã bán hết trước cả khi buổi hòa nhạc được công bố.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "had sold",
          B: "sell",
          C: "have sold",
          D: "will sell",
        },
        correct: "A",
        explanation:
          "Xảy ra trước 'was announced' → 'had sold'.",
        explanationVi:
          "Loại: “sell” là Hiện tại đơn · “have sold” là Hiện tại hoàn thành · “will sell” là Tương lai đơn.",
      },
      {
        kind: "mcq",
        id: "qkht-l3-q07",
        sentence: "After the inspector _____ the site, he wrote his report.",
        translation: "Sau khi thanh tra khảo sát xong công trường, ông viết báo cáo.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "visits",
          B: "has visited",
          C: "had visited",
          D: "will visit",
        },
        correct: "C",
        explanation:
          "Việc xảy ra trước 'wrote' → 'had visited'.",
        explanationVi:
          "Loại: “visits” là Hiện tại đơn · “has visited” là Hiện tại hoàn thành · “will visit” là Tương lai đơn.",
      },
      {
        kind: "mcq",
        id: "qkht-l3-q08",
        sentence: "Before last month, we _____ such a large order.",
        translation: "Trước tháng trước, chúng tôi chưa từng nhận đơn hàng lớn như vậy.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "never receive",
          B: "had never received",
          C: "have never received",
          D: "will never receive",
        },
        correct: "B",
        explanation:
          "'Chưa từng' tính đến mốc quá khứ → 'had never received'.",
        explanationVi:
          "Loại: “never receive” là Hiện tại đơn · “have never received” là Hiện tại hoàn thành · “will never receive” là Tương lai đơn.",
      },
      {
        kind: "mcq",
        id: "qkht-l3-q09",
        sentence: "The project _____ before the funding was cut.",
        translation: "Dự án đã được hoàn thành trước khi bị cắt vốn.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "had completed",
          B: "has been completed",
          C: "is completed",
          D: "had been completed",
        },
        correct: "D",
        explanation:
          "'Được hoàn thành' trước mốc quá khứ → bị động 'had been completed'.",
        explanationVi:
          "Loại: “had completed” là Quá khứ hoàn thành · “has been completed” là Hiện tại hoàn thành bị động · “is completed” là Hiện tại đơn bị động.",
      },
      {
        kind: "mcq",
        id: "qkht-l3-q10",
        sentence: "By the time the police arrived, the thieves _____.",
        translation: "Lúc cảnh sát đến thì bọn trộm đã trốn thoát.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "escape",
          B: "have escaped",
          C: "had escaped",
          D: "will escape",
        },
        correct: "C",
        explanation:
          "'By the time' + quá khứ → 'had escaped'.",
        explanationVi:
          "Loại: “escape” là Hiện tại đơn · “have escaped” là Hiện tại hoàn thành · “will escape” là Tương lai đơn.",
      },
      {
        kind: "mcq",
        id: "qkht-l3-q11",
        sentence: "Ms. Rivera realized she _____ her badge at home.",
        translation: "Cô Rivera nhận ra mình đã để quên thẻ ở nhà.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "had left",
          B: "leaves",
          C: "has left",
          D: "will leave",
        },
        correct: "A",
        explanation:
          "Để quên xảy ra trước lúc 'realized' → 'had left'.",
        explanationVi:
          "Loại: “leaves” là Hiện tại đơn · “has left” là Hiện tại hoàn thành · “will leave” là Tương lai đơn.",
      },
      {
        kind: "mcq",
        id: "qkht-l3-q12",
        sentence: "The old machine _____ twice before it was finally replaced.",
        translation: "Chiếc máy cũ đã hỏng hai lần trước khi cuối cùng được thay.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "breaks down",
          B: "has broken down",
          C: "will break down",
          D: "had broken down",
        },
        correct: "D",
        explanation:
          "Hỏng trước khi được thay (quá khứ) → 'had broken down'.",
        explanationVi:
          "Loại: “breaks down” là Hiện tại đơn · “has broken down” là Hiện tại hoàn thành · “will break down” là Tương lai đơn.",
      },
      {
        kind: "mcq",
        id: "qkht-l3-q13",
        sentence: "By last Monday, all the invitations _____.",
        translation: "Tính đến thứ Hai tuần trước, tất cả thư mời đã được gửi đi.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "had sent",
          B: "had been sent",
          C: "have been sent",
          D: "are sent",
        },
        correct: "B",
        explanation:
          "Thư mời 'được gửi' trước mốc quá khứ → 'had been sent'.",
        explanationVi:
          "Loại: “had sent” là Quá khứ hoàn thành · “have been sent” là Hiện tại hoàn thành bị động · “are sent” là Hiện tại đơn bị động.",
      },
      {
        kind: "mcq",
        id: "qkht-l3-q14",
        sentence: "When we called, the manager _____ home for the day.",
        translation: "Khi chúng tôi gọi thì quản lý đã về nhà rồi.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "had gone",
          B: "goes",
          C: "has gone",
          D: "will go",
        },
        correct: "A",
        explanation:
          "Về nhà xảy ra trước cuộc gọi → 'had gone'.",
        explanationVi:
          "Loại: “goes” là Hiện tại đơn · “has gone” là Hiện tại hoàn thành · “will go” là Tương lai đơn.",
      },
      {
        kind: "mcq",
        id: "qkht-l3-q15",
        sentence: "The company _____ a loss for three years before it was sold.",
        translation: "Công ty đã thua lỗ ba năm trước khi bị bán.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "reports",
          B: "has reported",
          C: "had reported",
          D: "will report",
        },
        correct: "C",
        explanation:
          "Ba năm thua lỗ trước khi bị bán → 'had reported'.",
        explanationVi:
          "Loại: “reports” là Hiện tại đơn · “has reported” là Hiện tại hoàn thành · “will report” là Tương lai đơn.",
      },
      {
        kind: "mcq",
        id: "qkht-l3-q16",
        sentence: "Until yesterday, I _____ about the new policy.",
        translation: "Cho đến hôm qua, tôi chưa hề nghe về chính sách mới.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "do not hear",
          B: "had not heard",
          C: "have not heard",
          D: "will not hear",
        },
        correct: "B",
        explanation:
          "'Cho đến hôm qua' (mốc quá khứ) + 'chưa' → 'had not heard'.",
        explanationVi:
          "Loại: “do not hear” là Hiện tại đơn · “have not heard” là Hiện tại hoàn thành · “will not hear” là Tương lai đơn.",
      },
      {
        kind: "mcq",
        id: "qkht-l3-q17",
        sentence: "The guests _____ dinner before the awards were presented.",
        translation: "Khách mời đã dùng xong bữa tối trước khi trao giải.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "finish",
          B: "have finished",
          C: "will finish",
          D: "had finished",
        },
        correct: "D",
        explanation:
          "Xong trước 'were presented' → 'had finished'.",
        explanationVi:
          "Loại: “finish” là Hiện tại đơn · “have finished” là Hiện tại hoàn thành · “will finish” là Tương lai đơn.",
      },
      {
        kind: "mcq",
        id: "qkht-l3-q18",
        sentence: "She was nervous because she _____ in public before.",
        translation: "Cô ấy lo lắng vì trước đó cô chưa từng nói trước đám đông.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "never speaks",
          B: "has never spoken",
          C: "had never spoken",
          D: "will never speak",
        },
        correct: "C",
        explanation:
          "Trải nghiệm tính đến lúc đó (quá khứ) → 'had never spoken'.",
        explanationVi:
          "Loại: “never speaks” là Hiện tại đơn · “has never spoken” là Hiện tại hoàn thành · “will never speak” là Tương lai đơn.",
      },
      {
        kind: "mcq",
        id: "qkht-l3-q19",
        sentence: "The flight _____ by the time we got to the gate.",
        translation: "Chuyến bay đã cất cánh lúc chúng tôi tới cổng.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "had taken off",
          B: "takes off",
          C: "has taken off",
          D: "will take off",
        },
        correct: "A",
        explanation:
          "'By the time' + quá khứ → 'had taken off'.",
        explanationVi:
          "Loại: “takes off” là Hiện tại đơn · “has taken off” là Hiện tại hoàn thành · “will take off” là Tương lai đơn.",
      },
      {
        kind: "mcq",
        id: "qkht-l3-q20",
        sentence: "After the contract _____, the work began immediately.",
        translation: "Sau khi hợp đồng được ký, công việc bắt đầu ngay.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "had signed",
          B: "has been signed",
          C: "is signed",
          D: "had been signed",
        },
        correct: "D",
        explanation:
          "Hợp đồng 'được ký' trước → bị động 'had been signed'.",
        explanationVi:
          "Loại: “had signed” là Quá khứ hoàn thành · “has been signed” là Hiện tại hoàn thành bị động · “is signed” là Hiện tại đơn bị động.",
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
        id: "qkht-l4-q01",
        sentence: "By the time the inspectors arrived, the workers _____ the damaged pipe.",
        translation: "Lúc thanh tra đến, công nhân đã thay xong đoạn ống hỏng.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "had been replaced",
          B: "have replaced",
          C: "had replaced",
          D: "replace",
        },
        correct: "C",
        explanation:
          "Công nhân tự thay → chủ động 'had replaced'.",
        explanationVi:
          "Loại: “had been replaced” là Quá khứ hoàn thành bị động · “have replaced” là Hiện tại hoàn thành · “replace” là Hiện tại đơn.",
      },
      {
        kind: "mcq",
        id: "qkht-l4-q02",
        sentence: "By the time the inspectors arrived, the damaged pipe _____.",
        translation: "Lúc thanh tra đến, đoạn ống hỏng đã được thay.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "had been replaced",
          B: "had replaced",
          C: "has replaced",
          D: "replaces",
        },
        correct: "A",
        explanation:
          "Ống nước 'được thay' → bị động 'had been replaced'.",
        explanationVi:
          "Loại: “had replaced” là Quá khứ hoàn thành · “has replaced” là Hiện tại hoàn thành · “replaces” là Hiện tại đơn.",
      },
      {
        kind: "mcq",
        id: "qkht-l4-q03",
        sentence: "The committee _____ the proposal before the CEO saw it.",
        translation: "Ủy ban đã duyệt đề xuất trước khi giám đốc xem.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "had been approved",
          B: "approves",
          C: "has been approved",
          D: "had approved",
        },
        correct: "D",
        explanation:
          "Ủy ban tự duyệt → chủ động 'had approved'.",
        explanationVi:
          "Loại: “had been approved” là Quá khứ hoàn thành bị động · “approves” là Hiện tại đơn · “has been approved” là Hiện tại hoàn thành bị động.",
      },
      {
        kind: "mcq",
        id: "qkht-l4-q04",
        sentence: "The proposal _____ by the committee before the CEO saw it.",
        translation: "Đề xuất đã được ủy ban duyệt trước khi giám đốc xem.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "had approved",
          B: "had been approved",
          C: "approves",
          D: "is approving",
        },
        correct: "B",
        explanation:
          "'By the committee' → bị động 'had been approved'.",
        explanationVi:
          "Loại: “had approved” là Quá khứ hoàn thành · “approves” là Hiện tại đơn · “is approving” là Hiện tại tiếp diễn.",
      },
      {
        kind: "mcq",
        id: "qkht-l4-q05",
        sentence: "All the seats _____ by the time we tried to book.",
        translation: "Lúc chúng tôi định đặt thì mọi ghế đã bị đặt hết.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "had been taken",
          B: "had taken",
          C: "have taken",
          D: "take",
        },
        correct: "A",
        explanation:
          "Ghế 'bị đặt hết' → bị động 'had been taken'.",
        explanationVi:
          "Loại: “had taken” là Quá khứ hoàn thành · “have taken” là Hiện tại hoàn thành · “take” là Hiện tại đơn.",
      },
      {
        kind: "mcq",
        id: "qkht-l4-q06",
        sentence: "Other customers _____ all the seats by the time we tried to book.",
        translation: "Lúc chúng tôi định đặt thì khách khác đã đặt hết ghế.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "had been taken",
          B: "has taken",
          C: "had taken",
          D: "takes",
        },
        correct: "C",
        explanation:
          "Khách khác tự đặt → chủ động 'had taken'.",
        explanationVi:
          "Loại: “had been taken” là Quá khứ hoàn thành bị động · “has taken” là Hiện tại hoàn thành · “takes” là Hiện tại đơn.",
      },
      {
        kind: "mcq",
        id: "qkht-l4-q07",
        sentence: "Before the launch, the marketing team _____ thousands of brochures.",
        translation: "Trước buổi ra mắt, đội marketing đã in hàng nghìn tờ rơi.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "had been printed",
          B: "had printed",
          C: "prints",
          D: "has been printed",
        },
        correct: "B",
        explanation:
          "Đội marketing tự in → chủ động 'had printed'.",
        explanationVi:
          "Loại: “had been printed” là Quá khứ hoàn thành bị động · “prints” là Hiện tại đơn · “has been printed” là Hiện tại hoàn thành bị động.",
      },
      {
        kind: "mcq",
        id: "qkht-l4-q08",
        sentence: "Thousands of brochures _____ before the launch.",
        translation: "Hàng nghìn tờ rơi đã được in trước buổi ra mắt.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "had printed",
          B: "prints",
          C: "are printing",
          D: "had been printed",
        },
        correct: "D",
        explanation:
          "Tờ rơi 'được in' → bị động 'had been printed'.",
        explanationVi:
          "Loại: “had printed” là Quá khứ hoàn thành · “prints” là Hiện tại đơn · “are printing” là Hiện tại tiếp diễn.",
      },
      {
        kind: "mcq",
        id: "qkht-l4-q09",
        sentence: "The suspect _____ before the guards noticed anything.",
        translation: "Nghi phạm đã trốn thoát trước khi bảo vệ nhận ra điều gì.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "had been escaped",
          B: "escapes",
          C: "had escaped",
          D: "has been escaped",
        },
        correct: "C",
        explanation:
          "'Escape' là nội động từ, không có bị động → 'had escaped'.",
        explanationVi:
          "Loại: “had been escaped” là Quá khứ hoàn thành bị động · “escapes” là Hiện tại đơn · “has been escaped” là Hiện tại hoàn thành bị động.",
      },
      {
        kind: "mcq",
        id: "qkht-l4-q10",
        sentence: "The files _____ accidentally before anyone made a backup.",
        translation: "File đã bị xóa nhầm trước khi có ai kịp sao lưu.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "had been deleted",
          B: "had deleted",
          C: "have deleted",
          D: "delete",
        },
        correct: "A",
        explanation:
          "File 'bị xóa' → bị động 'had been deleted'.",
        explanationVi:
          "Loại: “had deleted” là Quá khứ hoàn thành · “have deleted” là Hiện tại hoàn thành · “delete” là Hiện tại đơn.",
      },
      {
        kind: "mcq",
        id: "qkht-l4-q11",
        sentence: "Someone _____ the files accidentally before anyone made a backup.",
        translation: "Ai đó đã xóa nhầm file trước khi có ai kịp sao lưu.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "had been deleted",
          B: "have been deleted",
          C: "deletes",
          D: "had deleted",
        },
        correct: "D",
        explanation:
          "'Someone' tự xóa → chủ động 'had deleted'.",
        explanationVi:
          "Loại: “had been deleted” là Quá khứ hoàn thành bị động · “have been deleted” là Hiện tại hoàn thành bị động · “deletes” là Hiện tại đơn.",
      },
      {
        kind: "mcq",
        id: "qkht-l4-q12",
        sentence: "By last year, the old bridge _____ for safety reasons.",
        translation: "Đến năm ngoái, cây cầu cũ đã bị phá dỡ vì lý do an toàn.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "had demolished",
          B: "had been demolished",
          C: "has demolished",
          D: "demolishes",
        },
        correct: "B",
        explanation:
          "Cây cầu 'bị phá dỡ' → bị động 'had been demolished'.",
        explanationVi:
          "Loại: “had demolished” là Quá khứ hoàn thành · “has demolished” là Hiện tại hoàn thành · “demolishes” là Hiện tại đơn.",
      },
      {
        kind: "mcq",
        id: "qkht-l4-q13",
        sentence: "The city _____ the old bridge by last year.",
        translation: "Đến năm ngoái, thành phố đã phá dỡ cây cầu cũ.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "had demolished",
          B: "had been demolished",
          C: "has been demolished",
          D: "demolishes",
        },
        correct: "A",
        explanation:
          "Thành phố tự phá dỡ → chủ động 'had demolished'.",
        explanationVi:
          "Loại: “had been demolished” là Quá khứ hoàn thành bị động · “has been demolished” là Hiện tại hoàn thành bị động · “demolishes” là Hiện tại đơn.",
      },
      {
        kind: "mcq",
        id: "qkht-l4-q14",
        sentence: "The order _____ before the customer asked to change it.",
        translation: "Đơn hàng đã được đóng gói trước khi khách xin đổi.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "had already packed",
          B: "has already packed",
          C: "had already been packed",
          D: "already packs",
        },
        correct: "C",
        explanation:
          "Đơn hàng 'được đóng gói' → bị động 'had already been packed'.",
        explanationVi:
          "Loại: “had already packed” là Quá khứ hoàn thành · “has already packed” là Hiện tại hoàn thành · “already packs” là Hiện tại đơn.",
      },
      {
        kind: "mcq",
        id: "qkht-l4-q15",
        sentence: "Our staff _____ the order before the customer asked to change it.",
        translation: "Nhân viên đã đóng gói đơn hàng trước khi khách xin đổi.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "had already been packed",
          B: "had already packed",
          C: "has already been packed",
          D: "already packs",
        },
        correct: "B",
        explanation:
          "Nhân viên tự đóng gói → chủ động 'had already packed'.",
        explanationVi:
          "Loại: “had already been packed” là Quá khứ hoàn thành bị động · “has already been packed” là Hiện tại hoàn thành bị động · “already packs” là Hiện tại đơn.",
      },
      {
        kind: "mcq",
        id: "qkht-l4-q16",
        sentence: "When the manager checked, the report _____ yet.",
        translation: "Khi quản lý kiểm tra, báo cáo vẫn chưa được làm xong.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "had not finished",
          B: "has not finished",
          C: "does not finish",
          D: "had not been finished",
        },
        correct: "D",
        explanation:
          "Báo cáo 'chưa được làm xong' → bị động 'had not been finished'.",
        explanationVi:
          "Loại: “had not finished” là Quá khứ hoàn thành · “has not finished” là Hiện tại hoàn thành · “does not finish” là Hiện tại đơn.",
      },
      {
        kind: "mcq",
        id: "qkht-l4-q17",
        sentence: "When the manager checked, the analysts _____ the report yet.",
        translation: "Khi quản lý kiểm tra, các chuyên viên vẫn chưa làm xong báo cáo.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "had not been finished",
          B: "have not been finished",
          C: "had not finished",
          D: "do not finish",
        },
        correct: "C",
        explanation:
          "Chuyên viên tự làm → chủ động 'had not finished'.",
        explanationVi:
          "Loại: “had not been finished” là Quá khứ hoàn thành bị động · “have not been finished” là Hiện tại hoàn thành bị động · “do not finish” là Hiện tại đơn.",
      },
      {
        kind: "mcq",
        id: "qkht-l4-q18",
        sentence: "The guests _____ about the change of venue before they arrived.",
        translation: "Khách đã được báo đổi địa điểm trước khi họ đến.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "had been informed",
          B: "had informed",
          C: "have informed",
          D: "inform",
        },
        correct: "A",
        explanation:
          "Khách 'được thông báo' → bị động 'had been informed'.",
        explanationVi:
          "Loại: “had informed” là Quá khứ hoàn thành · “have informed” là Hiện tại hoàn thành · “inform” là Hiện tại đơn.",
      },
      {
        kind: "mcq",
        id: "qkht-l4-q19",
        sentence: "The organizers _____ the guests about the change of venue before they arrived.",
        translation: "Ban tổ chức đã báo khách đổi địa điểm trước khi họ đến.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "had been informed",
          B: "have been informed",
          C: "informs",
          D: "had informed",
        },
        correct: "D",
        explanation:
          "Ban tổ chức tự thông báo → chủ động 'had informed'.",
        explanationVi:
          "Loại: “had been informed” là Quá khứ hoàn thành bị động · “have been informed” là Hiện tại hoàn thành bị động · “informs” là Hiện tại đơn.",
      },
      {
        kind: "mcq",
        id: "qkht-l4-q20",
        sentence: "By the end of 2021, the software _____ in all our branches.",
        translation: "Đến cuối năm 2021, phần mềm đã được cài ở mọi chi nhánh.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "had installed",
          B: "had been installed",
          C: "has installed",
          D: "installs",
        },
        correct: "B",
        explanation:
          "Phần mềm 'được cài' → bị động 'had been installed'.",
        explanationVi:
          "Loại: “had installed” là Quá khứ hoàn thành · “has installed” là Hiện tại hoàn thành · “installs” là Hiện tại đơn.",
      },
    ],
  },
  // ── L5: Tense Discrimination ──────────────────────────────────────────────────
  {
    level: 5,
    slug: "l5",
    name: "Phân biệt 2 thì",
    nameEn: "Tense Discrimination",
    description: "Phân biệt Quá khứ hoàn thành với Quá khứ đơn.",
    instruction:
      "Câu dưới đây dùng Quá khứ hoàn thành hoặc Quá khứ đơn. Đọc kỹ dấu hiệu và ngữ cảnh để chọn.",
    difficulty: "hard",
    passThreshold: 80,
    questions: [
      {
        kind: "mcq",
        id: "qkht-l5-q01",
        sentence: "By the time we arrived at the station, the train _____.",
        translation: "Lúc chúng tôi đến ga thì tàu đã chạy.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "had left",
          B: "left",
          C: "leaves",
          D: "was leaving",
        },
        correct: "A",
        explanation:
          "'By the time' + quá khứ → việc xong trước: Quá khứ hoàn thành.",
        explanationVi:
          "Loại: “left” là Quá khứ đơn · “leaves” là Hiện tại đơn · “was leaving” là Quá khứ tiếp diễn.",
      },
      {
        kind: "mcq",
        id: "qkht-l5-q02",
        sentence: "The train _____ the station at exactly 9:15 this morning.",
        translation: "Tàu rời ga đúng 9 giờ 15 sáng nay.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "had left",
          B: "leaves",
          C: "has left",
          D: "left",
        },
        correct: "D",
        explanation:
          "Một mốc giờ cụ thể, không có việc nào khác để so trước/sau → Quá khứ đơn.",
        explanationVi:
          "Loại: “had left” là Quá khứ hoàn thành · “leaves” là Hiện tại đơn · “has left” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "qkht-l5-q03",
        sentence: "By the time she moved to London in 2018, Ms. Moore _____ in Paris for five years.",
        translation: "Đến lúc chuyển đến London năm 2018, cô Moore đã sống ở Paris năm năm.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "lived",
          B: "had lived",
          C: "lives",
          D: "has lived",
        },
        correct: "B",
        explanation:
          "'By the time' + 'for five years' tính đến mốc quá khứ → Quá khứ hoàn thành.",
        explanationVi:
          "Loại: “lived” là Quá khứ đơn · “lives” là Hiện tại đơn · “has lived” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "qkht-l5-q04",
        sentence: "Ms. Moore _____ to London in 2018.",
        translation: "Cô Moore chuyển đến London năm 2018.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "moved",
          B: "had moved",
          C: "moves",
          D: "has moved",
        },
        correct: "A",
        explanation:
          "Sự kiện tại mốc 2018 → Quá khứ đơn.",
        explanationVi:
          "Loại: “had moved” là Quá khứ hoàn thành · “moves” là Hiện tại đơn · “has moved” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "qkht-l5-q05",
        sentence: "The company _____ its sales target last quarter.",
        translation: "Công ty đạt chỉ tiêu doanh số quý trước.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "had met",
          B: "meets",
          C: "met",
          D: "has met",
        },
        correct: "C",
        explanation:
          "'Last quarter' → Quá khứ đơn.",
        explanationVi:
          "Loại: “had met” là Quá khứ hoàn thành · “meets” là Hiện tại đơn · “has met” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "qkht-l5-q06",
        sentence: "By the end of last quarter, the company _____ its annual sales target.",
        translation: "Đến cuối quý trước, công ty đã đạt chỉ tiêu doanh số cả năm.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "already met",
          B: "had already met",
          C: "has already met",
          D: "will already meet",
        },
        correct: "B",
        explanation:
          "'By the end of last quarter' → xong trước mốc quá khứ: Quá khứ hoàn thành.",
        explanationVi:
          "Loại: “already met” là Quá khứ đơn · “has already met” là Hiện tại hoàn thành · “will already meet” là Tương lai đơn.",
      },
      {
        kind: "mcq",
        id: "qkht-l5-q07",
        sentence: "I _____ the email as soon as I got your message.",
        translation: "Tôi gửi email ngay khi nhận được tin nhắn của bạn.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "had sent",
          B: "send",
          C: "have sent",
          D: "sent",
        },
        correct: "D",
        explanation:
          "Gửi SAU khi nhận tin → không thể dùng 'had sent' (xảy ra trước) → Quá khứ đơn.",
        explanationVi:
          "Loại: “had sent” là Quá khứ hoàn thành · “send” là Hiện tại đơn · “have sent” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "qkht-l5-q08",
        sentence: "I realized that I _____ the wrong file to the client.",
        translation: "Tôi nhận ra mình đã gửi nhầm file cho khách.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "sent",
          B: "send",
          C: "had sent",
          D: "have sent",
        },
        correct: "C",
        explanation:
          "Gửi nhầm xảy ra TRƯỚC lúc nhận ra → Quá khứ hoàn thành.",
        explanationVi:
          "Loại: “sent” là Quá khứ đơn · “send” là Hiện tại đơn · “have sent” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "qkht-l5-q09",
        sentence: "The manager _____ the proposal and then asked for changes.",
        translation: "Quản lý đọc đề xuất rồi yêu cầu sửa.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "read",
          B: "had read",
          C: "reads",
          D: "has read",
        },
        correct: "A",
        explanation:
          "Chuỗi việc kể theo thứ tự ('and then') → Quá khứ đơn.",
        explanationVi:
          "Loại: “had read” là Quá khứ hoàn thành · “reads” là Hiện tại đơn · “has read” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "qkht-l5-q10",
        sentence: "Before the meeting, the manager _____ the proposal, so she was ready with questions.",
        translation: "Trước buổi họp, quản lý đã đọc đề xuất nên chuẩn bị sẵn câu hỏi.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "reads",
          B: "has read",
          C: "will read",
          D: "had read",
        },
        correct: "D",
        explanation:
          "Việc đọc xong trước buổi họp (quá khứ) → Quá khứ hoàn thành.",
        explanationVi:
          "Loại: “reads” là Hiện tại đơn · “has read” là Hiện tại hoàn thành · “will read” là Tương lai đơn.",
      },
      {
        kind: "mcq",
        id: "qkht-l5-q11",
        sentence: "The factory _____ in 1975.",
        translation: "Nhà máy được xây năm 1975.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "had been built",
          B: "was built",
          C: "is built",
          D: "has been built",
        },
        correct: "B",
        explanation:
          "Mốc 1975, không so với việc nào khác → Quá khứ đơn bị động.",
        explanationVi:
          "Loại: “had been built” là Quá khứ hoàn thành bị động · “is built” là Hiện tại đơn bị động · “has been built” là Hiện tại hoàn thành bị động.",
      },
      {
        kind: "mcq",
        id: "qkht-l5-q12",
        sentence: "By 1980, the factory _____ two more production lines.",
        translation: "Đến năm 1980, nhà máy đã thêm hai dây chuyền.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "had added",
          B: "added",
          C: "adds",
          D: "has added",
        },
        correct: "A",
        explanation:
          "'By 1980' → Quá khứ hoàn thành.",
        explanationVi:
          "Loại: “added” là Quá khứ đơn · “adds” là Hiện tại đơn · “has added” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "qkht-l5-q13",
        sentence: "Mr. Gomez _____ his job last month.",
        translation: "Ông Gomez nghỉ việc tháng trước.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "had quit",
          B: "quits",
          C: "quit",
          D: "has quit",
        },
        correct: "C",
        explanation:
          "'Last month' → Quá khứ đơn.",
        explanationVi:
          "Loại: “had quit” là Quá khứ hoàn thành · “quits” là Hiện tại đơn · “has quit” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "qkht-l5-q14",
        sentence: "Mr. Gomez told us that he _____ his job the previous week.",
        translation: "Ông Gomez kể với chúng tôi rằng ông đã nghỉ việc tuần trước đó.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "quits",
          B: "had quit",
          C: "has quit",
          D: "will quit",
        },
        correct: "B",
        explanation:
          "Tường thuật quá khứ + 'the previous week' → lùi thì: Quá khứ hoàn thành.",
        explanationVi:
          "Loại: “quits” là Hiện tại đơn · “has quit” là Hiện tại hoàn thành · “will quit” là Tương lai đơn.",
      },
      {
        kind: "mcq",
        id: "qkht-l5-q15",
        sentence: "The audience _____ loudly when the speaker finished.",
        translation: "Khán giả vỗ tay lớn khi diễn giả nói xong.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "had applauded",
          B: "applauds",
          C: "has applauded",
          D: "applauded",
        },
        correct: "D",
        explanation:
          "Vỗ tay ngay SAU khi nói xong → Quá khứ đơn.",
        explanationVi:
          "Loại: “had applauded” là Quá khứ hoàn thành · “applauds” là Hiện tại đơn · “has applauded” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "qkht-l5-q16",
        sentence: "The speaker was surprised because nobody _____ her about the change of schedule.",
        translation: "Diễn giả ngạc nhiên vì trước đó không ai báo cô việc đổi lịch.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "tells",
          B: "has told",
          C: "had told",
          D: "will tell",
        },
        correct: "C",
        explanation:
          "Việc báo (không xảy ra) trước lúc ngạc nhiên → Quá khứ hoàn thành.",
        explanationVi:
          "Loại: “tells” là Hiện tại đơn · “has told” là Hiện tại hoàn thành · “will tell” là Tương lai đơn.",
      },
      {
        kind: "mcq",
        id: "qkht-l5-q17",
        sentence: "We _____ a new supplier in January.",
        translation: "Chúng tôi chọn nhà cung cấp mới vào tháng Một.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "chose",
          B: "had chosen",
          C: "choose",
          D: "have chosen",
        },
        correct: "A",
        explanation:
          "'In January' → Quá khứ đơn.",
        explanationVi:
          "Loại: “had chosen” là Quá khứ hoàn thành · “choose” là Hiện tại đơn · “have chosen” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "qkht-l5-q18",
        sentence: "We were confident in the new supplier because we _____ them very carefully.",
        translation: "Chúng tôi tin nhà cung cấp mới vì trước đó đã chọn họ rất kỹ.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "choose",
          B: "have chosen",
          C: "will choose",
          D: "had chosen",
        },
        correct: "D",
        explanation:
          "Việc chọn diễn ra trước lúc 'were confident' → Quá khứ hoàn thành.",
        explanationVi:
          "Loại: “choose” là Hiện tại đơn · “have chosen” là Hiện tại hoàn thành · “will choose” là Tương lai đơn.",
      },
      {
        kind: "mcq",
        id: "qkht-l5-q19",
        sentence: "The store _____ by the time I got there, so I came back the next day.",
        translation: "Lúc tôi đến thì cửa hàng đã đóng cửa nên hôm sau tôi quay lại.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "closes",
          B: "had closed",
          C: "has closed",
          D: "will close",
        },
        correct: "B",
        explanation:
          "'By the time' + quá khứ → Quá khứ hoàn thành.",
        explanationVi:
          "Loại: “closes” là Hiện tại đơn · “has closed” là Hiện tại hoàn thành · “will close” là Tương lai đơn.",
      },
      {
        kind: "mcq",
        id: "qkht-l5-q20",
        sentence: "The store _____ at 9 p.m. yesterday, as usual.",
        translation: "Hôm qua cửa hàng đóng cửa lúc 9 giờ tối như thường lệ.",
        question: "Chọn dạng động từ đúng:",
        options: {
          A: "closed",
          B: "had closed",
          C: "closes",
          D: "has closed",
        },
        correct: "A",
        explanation:
          "Mốc giờ hôm qua, không so trước/sau → Quá khứ đơn.",
        explanationVi:
          "Loại: “had closed” là Quá khứ hoàn thành · “closes” là Hiện tại đơn · “has closed” là Hiện tại hoàn thành.",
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
        id: "qkht-l6-q01",
        sentence: "By the time the new CEO took over, the company _____ money for three consecutive years.",
        question: "Chọn đáp án đúng:",
        options: {
          A: "has lost",
          B: "loses",
          C: "will lose",
          D: "had lost",
        },
        correct: "D",
        explanation:
          "'By the time' + quá khứ → Quá khứ hoàn thành.",
        explanationVi:
          "Loại: “has lost” là Hiện tại hoàn thành · “loses” là Hiện tại đơn · “will lose” là Tương lai đơn.",
      },
      {
        kind: "mcq",
        id: "qkht-l6-q02",
        sentence: "The conference room _____ before the clients arrived, so the meeting started on time.",
        question: "Chọn đáp án đúng:",
        options: {
          A: "has been prepared",
          B: "had been prepared",
          C: "prepares",
          D: "will be prepared",
        },
        correct: "B",
        explanation:
          "Phòng 'được chuẩn bị' trước khi khách đến → bị động 'had been prepared'.",
        explanationVi:
          "Loại: “has been prepared” là Hiện tại hoàn thành bị động · “prepares” là Hiện tại đơn · “will be prepared” là Tương lai đơn bị động.",
      },
      {
        kind: "mcq",
        id: "qkht-l6-q03",
        sentence: "Ms. Yamada mentioned that she _____ with the vendor before.",
        question: "Chọn đáp án đúng:",
        options: {
          A: "had worked",
          B: "works",
          C: "has been worked",
          D: "will work",
        },
        correct: "A",
        explanation:
          "Tường thuật quá khứ + 'before' → Quá khứ hoàn thành.",
        explanationVi:
          "Loại: “works” là Hiện tại đơn · “has been worked” là Hiện tại hoàn thành bị động · “will work” là Tương lai đơn.",
      },
      {
        kind: "mcq",
        id: "qkht-l6-q04",
        sentence: "Before the regulations changed, most firms _____ their reports on paper.",
        question: "Chọn đáp án đúng:",
        options: {
          A: "submit",
          B: "have submitted",
          C: "had submitted",
          D: "will submit",
        },
        correct: "C",
        explanation:
          "Xảy ra trước khi luật đổi → Quá khứ hoàn thành.",
        explanationVi:
          "Loại: “submit” là Hiện tại đơn · “have submitted” là Hiện tại hoàn thành · “will submit” là Tương lai đơn.",
      },
      {
        kind: "mcq",
        id: "qkht-l6-q05",
        sentence: "By the end of last fiscal year, the department _____ its entire training budget.",
        question: "Chọn đáp án đúng:",
        options: {
          A: "spends",
          B: "had spent",
          C: "has been spent",
          D: "will spend",
        },
        correct: "B",
        explanation:
          "'By the end of last fiscal year' → Quá khứ hoàn thành.",
        explanationVi:
          "Loại: “spends” là Hiện tại đơn · “has been spent” là Hiện tại hoàn thành bị động · “will spend” là Tương lai đơn.",
      },
      {
        kind: "mcq",
        id: "qkht-l6-q06",
        sentence: "The marketing campaign _____ successful, so the company extended it for another month.",
        question: "Chọn đáp án đúng:",
        options: {
          A: "had",
          B: "is",
          C: "has been",
          D: "was",
        },
        correct: "D",
        explanation:
          "Nhận xét về sự việc quá khứ, nối tiếp 'extended' → Quá khứ đơn 'was'.",
        explanationVi:
          "Loại: “had” là động từ have (có), sai nghĩa · “is” là Hiện tại đơn · “has been” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "qkht-l6-q07",
        sentence: "Only after the investors _____ the financial statements did they agree to fund the project.",
        question: "Chọn đáp án đúng:",
        options: {
          A: "examine",
          B: "have examined",
          C: "had examined",
          D: "will examine",
        },
        correct: "C",
        explanation:
          "Xem xong rồi mới đồng ý → Quá khứ hoàn thành.",
        explanationVi:
          "Loại: “examine” là Hiện tại đơn · “have examined” là Hiện tại hoàn thành · “will examine” là Tương lai đơn.",
      },
      {
        kind: "mcq",
        id: "qkht-l6-q08",
        sentence: "The applicants _____ of the interview schedule well in advance.",
        question: "Chọn đáp án đúng:",
        options: {
          A: "had been notified",
          B: "had notified",
          C: "notify",
          D: "have notified",
        },
        correct: "A",
        explanation:
          "Ứng viên 'được thông báo' → bị động 'had been notified'.",
        explanationVi:
          "Loại: “had notified” là Quá khứ hoàn thành · “notify” là Hiện tại đơn · “have notified” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "qkht-l6-q09",
        sentence: "The renovation of the lobby _____ next month.",
        question: "Chọn đáp án đúng:",
        options: {
          A: "had been completed",
          B: "completed",
          C: "has completed",
          D: "will be completed",
        },
        correct: "D",
        explanation:
          "'Next month' → tương lai, bị động: will be completed.",
        explanationVi:
          "Loại: “had been completed” là Quá khứ hoàn thành bị động · “completed” là Quá khứ đơn · “has completed” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "qkht-l6-q10",
        sentence: "When Mr. Ortiz joined the firm in 2010, he _____ in sales for over a decade.",
        question: "Chọn đáp án đúng:",
        options: {
          A: "already works",
          B: "had already worked",
          C: "has already worked",
          D: "will already work",
        },
        correct: "B",
        explanation:
          "Kinh nghiệm tính đến mốc 2010 → Quá khứ hoàn thành.",
        explanationVi:
          "Loại: “already works” là Hiện tại đơn · “has already worked” là Hiện tại hoàn thành · “will already work” là Tương lai đơn.",
      },
      {
        kind: "mcq",
        id: "qkht-l6-q11",
        sentence: "The package _____ to the wrong address before the error was discovered.",
        question: "Chọn đáp án đúng:",
        options: {
          A: "had been delivered",
          B: "had delivered",
          C: "delivers",
          D: "has delivered",
        },
        correct: "A",
        explanation:
          "Kiện hàng 'được giao' trước khi phát hiện lỗi → 'had been delivered'.",
        explanationVi:
          "Loại: “had delivered” là Quá khứ hoàn thành · “delivers” là Hiện tại đơn · “has delivered” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "qkht-l6-q12",
        sentence: "Several employees _____ about the noise before management finally took action.",
        question: "Chọn đáp án đúng:",
        options: {
          A: "complain",
          B: "have complained",
          C: "had complained",
          D: "will complain",
        },
        correct: "C",
        explanation:
          "Phàn nàn trước khi ban lãnh đạo hành động → Quá khứ hoàn thành.",
        explanationVi:
          "Loại: “complain” là Hiện tại đơn · “have complained” là Hiện tại hoàn thành · “will complain” là Tương lai đơn.",
      },
      {
        kind: "mcq",
        id: "qkht-l6-q13",
        sentence: "Our revenue _____ by 12 percent since the new website launched.",
        question: "Chọn đáp án đúng:",
        options: {
          A: "had grown",
          B: "has grown",
          C: "grows",
          D: "will grow",
        },
        correct: "B",
        explanation:
          "'Since' + kéo dài đến hiện tại → Hiện tại hoàn thành.",
        explanationVi:
          "Loại: “had grown” là Quá khứ hoàn thành · “grows” là Hiện tại đơn · “will grow” là Tương lai đơn.",
      },
      {
        kind: "mcq",
        id: "qkht-l6-q14",
        sentence: "The technician discovered that the cable _____ during the storm.",
        question: "Chọn đáp án đúng:",
        options: {
          A: "had damaged",
          B: "damages",
          C: "has damaged",
          D: "had been damaged",
        },
        correct: "D",
        explanation:
          "Cáp 'bị hỏng' trước lúc phát hiện → 'had been damaged'.",
        explanationVi:
          "Loại: “had damaged” là Quá khứ hoàn thành · “damages” là Hiện tại đơn · “has damaged” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "qkht-l6-q15",
        sentence: "Prior to her promotion, Ms. Liu _____ the Busan branch for six years.",
        question: "Chọn đáp án đúng:",
        options: {
          A: "manages",
          B: "has managed",
          C: "had managed",
          D: "will manage",
        },
        correct: "C",
        explanation:
          "'Prior to' + mốc quá khứ → Quá khứ hoàn thành.",
        explanationVi:
          "Loại: “manages” là Hiện tại đơn · “has managed” là Hiện tại hoàn thành · “will manage” là Tương lai đơn.",
      },
      {
        kind: "mcq",
        id: "qkht-l6-q16",
        sentence: "By the time the error was noticed, thousands of invoices _____.",
        question: "Chọn đáp án đúng:",
        options: {
          A: "had been sent",
          B: "had sent",
          C: "send",
          D: "have sent",
        },
        correct: "A",
        explanation:
          "'By the time' + hóa đơn 'được gửi' → 'had been sent'.",
        explanationVi:
          "Loại: “had sent” là Quá khứ hoàn thành · “send” là Hiện tại đơn · “have sent” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "qkht-l6-q17",
        sentence: "The new policy _____ into effect on January 1 of last year.",
        question: "Chọn đáp án đúng:",
        options: {
          A: "had come",
          B: "comes",
          C: "has come",
          D: "came",
        },
        correct: "D",
        explanation:
          "Một ngày cụ thể năm ngoái, không so với việc khác → Quá khứ đơn.",
        explanationVi:
          "Loại: “had come” là Quá khứ hoàn thành · “comes” là Hiện tại đơn · “has come” là Hiện tại hoàn thành.",
      },
      {
        kind: "mcq",
        id: "qkht-l6-q18",
        sentence: "The director _____ the plan until all the department heads had reviewed it.",
        question: "Chọn đáp án đúng:",
        options: {
          A: "does not approve",
          B: "did not approve",
          C: "has not approved",
          D: "will not approve",
        },
        correct: "B",
        explanation:
          "Mệnh đề chính kể việc quá khứ, 'had reviewed' đã xảy ra trước → Quá khứ đơn.",
        explanationVi:
          "Loại: “does not approve” là Hiện tại đơn · “has not approved” là Hiện tại hoàn thành · “will not approve” là Tương lai đơn.",
      },
      {
        kind: "mcq",
        id: "qkht-l6-q19",
        sentence: "It was the first time the company _____ a product overseas.",
        question: "Chọn đáp án đúng:",
        options: {
          A: "had launched",
          B: "launches",
          C: "has launched",
          D: "will launch",
        },
        correct: "A",
        explanation:
          "'It was the first time' → Quá khứ hoàn thành.",
        explanationVi:
          "Loại: “launches” là Hiện tại đơn · “has launched” là Hiện tại hoàn thành · “will launch” là Tương lai đơn.",
      },
      {
        kind: "mcq",
        id: "qkht-l6-q20",
        sentence: "The client was upset because the shipment _____ on time.",
        question: "Chọn đáp án đúng:",
        options: {
          A: "does not arrive",
          B: "has not arrived",
          C: "had not arrived",
          D: "will not arrive",
        },
        correct: "C",
        explanation:
          "Hàng không đến kịp trước lúc khách bực → Quá khứ hoàn thành.",
        explanationVi:
          "Loại: “does not arrive” là Hiện tại đơn · “has not arrived” là Hiện tại hoàn thành · “will not arrive” là Tương lai đơn.",
      },
    ],
  },
];
