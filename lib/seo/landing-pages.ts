/**
 * Nội dung các trang đích SEO (giai đoạn 3 kế hoạch SEO). Mỗi trang nhắm một
 * nhóm từ khoá; dựng bằng components/landing/SeoLanding.tsx.
 *
 * Chỉ viết đúng những gì web có (đối chiếu trang home, lib/full-tests, lib/grammar).
 * FAQ dùng chung cho phần hiển thị và JSON-LD FAQPage — phải khớp từng chữ.
 * Thêm trang mới: thêm vào LANDING_PAGES và LANDING_LINKS (lib/seo/landing-links.ts),
 * tạo app/<slug>/page.tsx (vài dòng).
 */

import { LANDING_LINKS } from "@/lib/seo/landing-links";

export type LandingSection = {
  h2: string;
  paragraphs?: string[];
  bullets?: string[];
  /** Danh sách có tiêu đề in đậm (mỗi Part, mỗi bước…) */
  items?: { title: string; text: string }[];
};

export type LandingPage = {
  slug: string;
  title: string;
  description: string;
  h1: string;
  intro: string[];
  sections: LandingSection[];
  faq: { q: string; a: string }[];
};

export const LANDING_PAGES: LandingPage[] = [
  // ── Luyện nghe ──────────────────────────────────────────────────────────────
  {
    slug: "luyen-nghe-toeic",
    title: "Luyện nghe TOEIC online Part 1–4 – TOEIC Diary",
    description:
      "Luyện nghe TOEIC online bằng chép chính tả với audio đề ETS, luyện Part 2 theo loại câu hỏi, Part 3–4 theo hội thoại và bài nói. Nhật ký chỉ ra bạn nghe sót ở đâu.",
    h1: "Luyện nghe TOEIC online: biết chính xác bạn nghe sót ở đâu",
    intro: [
      "Phần Listening chiếm một nửa điểm TOEIC (495/990) nhưng là phần nhiều người luyện sai cách nhất: nghe đi nghe lại cả bài, thấy \"hiểu hiểu\", rồi vẫn chọn sai. Vấn đề không nằm ở số giờ nghe, mà ở chỗ bạn không biết mình đang sót âm nào.",
      "TOEIC Diary giúp bạn luyện nghe TOEIC theo cách ngược lại: nghe từng câu trong đề ETS thật, gõ lại những gì nghe được, và để nhật ký ghi lại chính xác từ nào, âm nào bạn hay bỏ lỡ.",
    ],
    sections: [
      {
        h2: "Vì sao luyện nghe TOEIC mãi không lên điểm?",
        paragraphs: [
          "Khi chỉ nghe rồi chọn đáp án, bạn chỉ biết mình đúng hay sai, không biết vì sao sai. Phần lớn lỗi nghe trong TOEIC rơi vào vài nhóm lặp lại:",
        ],
        bullets: [
          "Sót đuôi -s, -ed: \"has been arranged\" nghe thành \"has been arrange\", đổi luôn nghĩa câu ở Part 1.",
          "Từ nhỏ bị nuốt: a, the, to, of, at bị đọc lướt nên câu nghe như thiếu chữ.",
          "Số, ngày, giờ: \"fifteen\" và \"fifty\", \"Tuesday\" và \"Thursday\" là bẫy quen thuộc ở Part 3–4.",
          "Nối âm và giọng đọc: TOEIC dùng giọng Mỹ, Anh, Úc, Canada; cùng một từ có thể nghe rất khác.",
        ],
      },
      {
        h2: "Cách luyện nghe TOEIC trên TOEIC Diary",
        items: [
          { title: "Chép chính tả theo cấp độ", text: "Bắt đầu bằng điền vài từ còn trống, rồi nâng dần lên chép cả câu (Part 3–4 thêm cấp tóm tắt ý có AI chấm). Audio lấy từ đề ETS thật, nên bạn quen đúng tốc độ và giọng đọc của bài thi." },
          { title: "Part 2 theo loại câu hỏi", text: "10 nhóm luyện riêng: 7 loại câu hỏi Wh- (what, when, where, who, why, how, which), câu hỏi Yes/No, câu hỏi lựa chọn và câu hỏi đuôi, mỗi nhóm 3 cấp độ. Mỗi câu có giải thích vì sao phương án bẫy sai." },
          { title: "Part 3 và Part 4 theo hội thoại, bài nói", text: "Nghe sâu từng đoạn hội thoại và bài nói ngắn, tập bắt từ khoá trước khi nghe và định vị thông tin trả lời." },
          { title: "IPA và nghe theo cụm", text: "Khi nhật ký thấy bạn hay sót âm cuối hay từ nhỏ, nó gợi ý bài luyện phát âm IPA hoặc bài nghe theo cụm từ để sửa đúng chỗ đó." },
          { title: "Nhật ký lỗi tự động", text: "Mỗi bài nghe đều được ghi lại: loại lỗi, Part yếu nhất, điểm ước tính theo tuần. Bạn không phải tự ghi chép." },
        ],
      },
      {
        h2: "Mẹo luyện nghe từng Part TOEIC",
        items: [
          { title: "Part 1 – Mô tả tranh (6 câu)", text: "Nhìn tranh trước khi audio chạy, đoán sẵn chủ ngữ và động từ có thể xuất hiện. Cẩn thận với thể bị động hoàn thành (has been + V3) và đuôi -ed." },
          { title: "Part 2 – Hỏi đáp (25 câu)", text: "Nghe kỹ từ để hỏi ở đầu câu. Đáp án đúng nhiều khi là câu trả lời gián tiếp; phương án lặp lại đúng từ trong câu hỏi thường là bẫy." },
          { title: "Part 3 – Hội thoại (39 câu)", text: "Đọc lướt 3 câu hỏi trước khi nghe, gạch từ khoá. Thông tin trả lời thường xuất hiện theo đúng thứ tự câu hỏi." },
          { title: "Part 4 – Bài nói (30 câu)", text: "Xác định loại bài nói (thông báo, quảng cáo, tin nhắn thoại) ngay từ câu đầu để đoán mục đích và người nghe." },
        ],
      },
      {
        h2: "Mỗi ngày nên luyện nghe TOEIC bao lâu?",
        paragraphs: [
          "Khoảng 20–30 phút mỗi ngày, đều đặn, hiệu quả hơn 3 tiếng dồn vào cuối tuần. Một buổi gợi ý: 10 phút chép chính tả, 10 phút Part 2 hoặc Part 3 theo điểm yếu, 5 phút ôn từ mới vừa gặp.",
          "Trang Hôm nay trong nhật ký chia sẵn bài theo thời gian bạn có, ưu tiên đúng Part và loại lỗi bạn đang yếu.",
        ],
      },
    ],
    faq: [
      { q: "Luyện nghe TOEIC online có miễn phí không?", a: "Bạn được dùng thử 120 phút mọi bài luyện, không cần thẻ. Sau đó Gói Tự luyện chỉ từ 25k/tháng, không tự động trừ tiền." },
      { q: "Audio trên TOEIC Diary lấy từ đâu?", a: "Từ đề luyện ETS 2024 và ETS 2026, đúng tốc độ và giọng đọc của bài thi TOEIC thật." },
      { q: "Mất gốc tiếng Anh có luyện nghe TOEIC được không?", a: "Được. Hãy bắt đầu từ cấp độ chép chính tả thấp nhất (điền vài từ còn trống) và Part 1, rồi nâng dần khi nhật ký cho thấy bạn đã đúng đều." },
      { q: "Luyện nghe bao lâu thì lên điểm?", a: "Tuỳ điểm xuất phát, nhưng luyện đều 20–30 phút mỗi ngày thường thấy điểm ước tính phần Listening nhích lên sau vài tuần. Nhật ký vẽ biểu đồ điểm theo tuần để bạn tự theo dõi." },
    ],
  },

  // ── Chép chính tả ───────────────────────────────────────────────────────────
  {
    slug: "chep-chinh-ta-toeic",
    title: "Chép chính tả TOEIC online với audio đề ETS – TOEIC Diary",
    description:
      "Luyện chép chính tả (dictation) TOEIC online với audio đề ETS thật, từ điền từ đến chép cả câu, chấm ngay và ghi lại từng lỗi nghe vào nhật ký.",
    h1: "Chép chính tả TOEIC: luyện nghe từng từ với audio đề ETS",
    intro: [
      "Chép chính tả (dictation) là nghe một câu rồi gõ lại đúng từng từ. Cách luyện này chậm hơn nghe thụ động, nhưng là cách nhanh nhất để biết chính xác tai bạn đang bỏ lỡ điều gì.",
      "Trên TOEIC Diary, mọi câu chép chính tả đều lấy từ audio đề ETS thật, được chấm ngay khi bạn gõ xong, và lỗi được ghi vào nhật ký để bạn thấy mình tiến bộ ở đâu.",
    ],
    sections: [
      {
        h2: "Vì sao chép chính tả giúp tăng điểm Listening?",
        paragraphs: [
          "Khi nghe để chọn đáp án, não bạn tự \"lấp\" những chỗ không nghe rõ. Khi phải gõ lại từng từ, bạn không lấp được nữa: chỗ nào sót sẽ hiện ra ngay.",
        ],
        bullets: [
          "Thấy rõ âm bị nuốt: đuôi -s, -ed, mạo từ, giới từ ngắn.",
          "Quen tốc độ thật: audio đề ETS đọc ở tốc độ bài thi, không làm chậm.",
          "Học từ vựng trong ngữ cảnh: từ mới gặp khi chép có thể lưu thẳng vào sổ từ.",
          "Cải thiện cả Part 1 đến Part 4: câu ngắn Part 1–2 luyện bắt âm, đoạn dài Part 3–4 luyện giữ mạch câu.",
        ],
      },
      {
        h2: "Các cấp độ chép chính tả trên TOEIC Diary",
        paragraphs: [
          "Bạn không phải chép cả câu ngay từ đầu. Part 1–2 (câu ngắn) có 2 cấp: điền từ và chép cả câu. Part 3–4 (đoạn dài) có 4 cấp: điền từ, nhiều chỗ trống, chép cả câu và tóm tắt ý bằng lời của bạn, có AI chấm. Nhật ký đếm số bài bạn đạt từ 70 điểm ở từng cấp, để bạn biết khi nào nên lên cấp.",
          "Lên được cấp chép cả câu là lúc tai tiến bộ rõ nhất: bạn bắt đầu nghe ra những từ trước đây chỉ là một khoảng mờ.",
        ],
      },
      {
        h2: "Cách làm một bài chép chính tả TOEIC",
        items: [
          { title: "1. Nghe cả câu một lần", text: "Đừng gõ ngay. Nghe trọn câu để nắm ý chính và cấu trúc." },
          { title: "2. Nghe lại và gõ", text: "Nghe lại từng đoạn, gõ những gì nghe được. Chỗ nào không chắc, cứ gõ theo âm bạn nghe thấy." },
          { title: "3. Xem chấm điểm", text: "Từ đúng, từ sai và từ thiếu được đánh dấu riêng. Đây là phần quan trọng nhất của bài." },
          { title: "4. Nghe lại đúng chỗ sai", text: "Nghe lại đoạn có lỗi, đọc to theo, rồi chép lại lần nữa. Nhật ký tự ghi loại lỗi cho bạn." },
        ],
      },
      {
        h2: "Những lỗi hay gặp khi chép chính tả TOEIC",
        bullets: [
          "Đuôi -ed sau âm /t/, /d/ (arranged, attended) hoặc bị nối vào từ sau.",
          "Số nhiều và ngôi thứ ba số ít: \"the manager approves\" nghe thành \"approve\".",
          "Cụm từ nối âm: \"want to\" thành \"wanna\", \"going to\" thành \"gonna\" trong giọng Mỹ.",
          "Tên riêng, số tiền, ngày giờ: hãy luyện riêng vì Part 3–4 hay hỏi vào đây.",
        ],
      },
    ],
    faq: [
      { q: "Chép chính tả TOEIC mỗi ngày bao nhiêu câu là đủ?", a: "Khoảng 10–15 phút mỗi ngày là đủ để thấy tiến bộ. Chất lượng quan trọng hơn số lượng: nghe lại kỹ những chỗ sai hiệu quả hơn chép thật nhiều câu." },
      { q: "Chép chính tả có cần gõ đúng chính tả từng chữ không?", a: "Có, vì mục tiêu là nghe ra từng từ. Lỗi gõ nhầm phím khác với lỗi nghe sót; xem kỹ phần chấm để phân biệt hai loại này." },
      { q: "Người mới bắt đầu nên chép chính tả Part nào trước?", a: "Part 1, vì câu ngắn và có tranh hỗ trợ. Khi đã đúng đều ở cấp độ thấp, chuyển sang Part 2 rồi Part 3–4." },
      { q: "Có dùng thử chép chính tả miễn phí được không?", a: "Có, 120 phút dùng thử cho mọi bài luyện, không cần thẻ. Sau đó Gói Tự luyện chỉ từ 25k/tháng." },
    ],
  },

  // ── Ngữ pháp ────────────────────────────────────────────────────────────────
  {
    slug: "ngu-phap-toeic",
    title: "Ngữ pháp TOEIC Part 5–6 có giải thích chi tiết – TOEIC Diary",
    description:
      "Luyện ngữ pháp TOEIC Part 5–6 theo chủ đề với hơn 1.200 câu, giải thích từng đáp án. Nhật ký chỉ ra chủ đề ngữ pháp bạn hay sai nhất để ôn đúng chỗ.",
    h1: "Ngữ pháp TOEIC Part 5–6: luyện theo chủ đề, hiểu vì sao sai",
    intro: [
      "Part 5 (30 câu) và Part 6 (16 câu) là phần lấy điểm nhanh nhất của Reading nếu bạn chắc ngữ pháp. Phần lớn câu hỏi xoay quanh một số chủ đề lặp lại, nên luyện đúng chủ đề sẽ lên điểm rõ rệt.",
      "TOEIC Diary có hơn 1.200 câu ngữ pháp chia theo chủ đề, mỗi câu đều có giải thích vì sao đáp án đúng và vì sao các phương án còn lại sai.",
    ],
    sections: [
      {
        h2: "Part 5 và Part 6 kiểm tra những gì?",
        paragraphs: [
          "Part 5 là câu đơn có một chỗ trống, chọn từ hoặc cụm từ phù hợp. Part 6 là đoạn văn ngắn có 4 chỗ trống, trong đó có câu phải chọn cả một câu văn phù hợp ngữ cảnh. Cả hai kiểm tra hai thứ: ngữ pháp và từ vựng theo ngữ cảnh công việc.",
        ],
      },
      {
        h2: "Các chủ đề ngữ pháp hay gặp trong TOEIC",
        bullets: [
          "Từ loại: danh từ, tính từ, trạng từ, động từ ở đúng vị trí trong câu.",
          "Thì của động từ: dựa vào dấu hiệu thời gian như since, by the time, next week.",
          "Câu bị động và hoà hợp chủ ngữ – động từ.",
          "Danh động từ và động từ nguyên thể sau một số động từ, giới từ.",
          "Giới từ và liên từ: because hay because of, although hay despite.",
          "Mệnh đề quan hệ và mệnh đề danh ngữ: who, which, that, what, whether.",
          "Câu điều kiện và so sánh.",
          "Đại từ: phân biệt they, them, their, theirs, themselves.",
        ],
      },
      {
        h2: "Mẹo làm Part 5 nhanh và chắc",
        items: [
          { title: "Nhìn 4 phương án trước", text: "Nếu 4 phương án cùng gốc từ (decide, decision, decisive, decisively), đây là câu từ loại: chỉ cần nhìn vị trí chỗ trống, không cần dịch cả câu." },
          { title: "Tìm dấu hiệu thời gian", text: "Nếu 4 phương án là các thì khác nhau, tìm trạng từ thời gian trong câu để chọn thì." },
          { title: "Câu từ vựng: đọc cả câu", text: "Khi 4 phương án là 4 từ khác nghĩa, mới cần đọc hiểu cả câu và chọn theo ngữ cảnh." },
          { title: "Giữ nhịp thời gian", text: "Cố gắng làm Part 5 trong khoảng 10–12 phút để dành thời gian cho Part 7." },
        ],
      },
      {
        h2: "Luyện ngữ pháp TOEIC trên TOEIC Diary",
        paragraphs: [
          "Chọn chủ đề, làm bài, đọc giải thích ngay sau mỗi câu. Nhật ký ghi lại chủ đề bạn hay sai (ví dụ thì của động từ hay từ loại) và đưa bài ôn chủ đề đó vào trang Hôm nay, để bạn không phải tự đoán nên ôn gì.",
        ],
      },
    ],
    faq: [
      { q: "Ngữ pháp TOEIC có khó không?", a: "Không quá khó, vì câu hỏi lặp lại một số chủ đề quen thuộc. Khó nhất là làm nhanh và chắc trong giới hạn thời gian, nên cần luyện theo chủ đề và đọc kỹ giải thích." },
      { q: "Nên học ngữ pháp TOEIC theo thứ tự nào?", a: "Bắt đầu với từ loại và thì của động từ vì xuất hiện nhiều nhất, sau đó đến bị động, giới từ – liên từ, rồi mệnh đề quan hệ và các chủ đề còn lại." },
      { q: "Mỗi câu ngữ pháp có giải thích không?", a: "Có. Mỗi câu đều giải thích vì sao đáp án đúng và vì sao từng phương án còn lại sai." },
      { q: "Luyện ngữ pháp TOEIC trên điện thoại được không?", a: "Được, web chạy tốt trên điện thoại và thêm được vào màn hình chính như một ứng dụng." },
    ],
  },

  // ── Đọc hiểu ────────────────────────────────────────────────────────────────
  {
    slug: "doc-hieu-toeic",
    title: "Luyện đọc hiểu TOEIC Part 7 theo dạng câu hỏi – TOEIC Diary",
    description:
      "Luyện đọc hiểu TOEIC Part 7 với đoạn đơn, đoạn đôi, đoạn ba theo từng dạng câu hỏi. Mẹo định vị thông tin, phân bổ thời gian và giải thích chi tiết từng đáp án.",
    h1: "Đọc hiểu TOEIC Part 7: luyện theo từng dạng câu hỏi",
    intro: [
      "Part 7 có 54 câu, nhiều nhất bài thi TOEIC, và cũng là phần nhiều người không kịp làm hết. Bí quyết không phải đọc nhanh hơn, mà là biết mỗi dạng câu hỏi cần tìm thông tin ở đâu.",
      "TOEIC Diary chia bài đọc Part 7 theo đoạn đơn, đoạn đôi, đoạn ba và theo từng dạng câu hỏi, để bạn luyện đúng dạng mình hay sai.",
    ],
    sections: [
      {
        h2: "Part 7 TOEIC gồm những gì?",
        items: [
          { title: "Đoạn đơn (29 câu)", text: "Email, thông báo, quảng cáo, tin nhắn, bài báo ngắn. Mỗi đoạn có 2–4 câu hỏi." },
          { title: "Đoạn đôi và đoạn ba (25 câu)", text: "Hai hoặc ba văn bản liên quan nhau, ví dụ email và hoá đơn. Có câu hỏi buộc bạn ghép thông tin từ hai văn bản." },
        ],
      },
      {
        h2: "Các dạng câu hỏi Part 7 thường gặp",
        bullets: [
          "Mục đích, chủ đề chính: thường nằm ở đầu văn bản.",
          "Thông tin chi tiết: ai, khi nào, bao nhiêu, ở đâu. Tìm từ khoá trong câu hỏi rồi dò trong bài.",
          "Suy luận: đáp án không viết thẳng trong bài, phải suy ra từ thông tin có sẵn.",
          "Câu NOT/true: kiểm tra từng phương án, loại dần.",
          "Từ đồng nghĩa: chọn nghĩa của từ theo đúng ngữ cảnh câu, không phải nghĩa phổ biến nhất.",
          "Chèn câu: tìm vị trí [1]–[4] hợp lý cho một câu cho sẵn.",
          "Ý định người viết trong đoạn chat: hiểu một câu nói ngắn mang ý gì trong ngữ cảnh.",
        ],
      },
      {
        h2: "Mẹo làm Part 7 kịp giờ",
        items: [
          { title: "Đọc câu hỏi trước", text: "Đọc câu hỏi để biết cần tìm gì, rồi mới đọc bài. Gạch từ khoá như tên người, số, ngày." },
          { title: "Phân bổ thời gian", text: "Phần Reading có 75 phút. Dành khoảng 10–12 phút cho Part 5, 8 phút cho Part 6, phần còn lại cho Part 7." },
          { title: "Đừng sa lầy", text: "Câu nào quá 1–2 phút thì chọn tạm đáp án hợp lý nhất, đánh dấu và quay lại sau." },
          { title: "Làm đoạn đơn trước nếu cần", text: "Đoạn đơn thường nhanh hơn; đừng để hết giờ khi còn những câu dễ chưa làm." },
        ],
      },
      {
        h2: "Luyện Part 7 trên TOEIC Diary",
        paragraphs: [
          "Mỗi câu có giải thích dạng câu hỏi, cách định vị vùng thông tin chứa đáp án và lý do loại từng phương án sai. Nhật ký ghi lại dạng câu hỏi bạn hay sai để bạn luyện thêm đúng dạng đó.",
        ],
      },
    ],
    faq: [
      { q: "Làm sao để làm kịp Part 7 TOEIC?", a: "Đọc câu hỏi trước khi đọc bài, tìm đúng vùng thông tin thay vì đọc kỹ cả bài, và giữ Part 5–6 trong khoảng 20 phút để còn đủ thời gian cho Part 7." },
      { q: "Đoạn đôi, đoạn ba có khó hơn đoạn đơn không?", a: "Dài hơn và có câu phải ghép thông tin từ hai văn bản, nhưng câu hỏi vẫn theo các dạng quen thuộc. Luyện theo dạng câu hỏi giúp bạn làm nhanh hơn." },
      { q: "Có giải thích đáp án Part 7 không?", a: "Có. Mỗi câu giải thích dạng câu hỏi, từ khoá cần tìm, vị trí thông tin trong bài và vì sao các phương án khác sai." },
      { q: "Luyện đọc hiểu TOEIC có miễn phí không?", a: "Bạn được dùng thử 120 phút mọi bài luyện. Sau đó Gói Tự luyện chỉ từ 25k/tháng." },
    ],
  },

  // ── Thi thử ─────────────────────────────────────────────────────────────────
  {
    slug: "thi-thu-toeic",
    title: "Thi thử TOEIC online đề ETS 2024, 2026 – TOEIC Diary",
    description:
      "Thi thử TOEIC online với 20 đề ETS 2024 và ETS 2026: 200 câu, tính giờ 120 phút, quy đổi điểm thang 990, giải thích từng câu và chỉ ra Part cần luyện.",
    h1: "Thi thử TOEIC online với đề ETS 2024 và ETS 2026",
    intro: [
      "Làm đề full test là cách tốt nhất để biết bạn đang ở mức điểm nào và có giữ được sức trong 2 tiếng thi hay không. TOEIC Diary có 20 đề luyện ETS (10 đề ETS 2024 và 10 đề ETS 2026), làm online, tính giờ như thi thật.",
      "Làm xong, bạn có điểm quy đổi thang 990, xem lại từng câu kèm giải thích, và kết quả tự ghi vào nhật ký để so sánh giữa các lần thi thử.",
    ],
    sections: [
      {
        h2: "Đề thi thử TOEIC trên TOEIC Diary có gì?",
        items: [
          { title: "200 câu, 120 phút", text: "Đủ 7 Part: 100 câu Listening (45 phút) và 100 câu Reading (75 phút), tính giờ như phòng thi." },
          { title: "Audio gốc đề ETS", text: "Phần nghe dùng audio gốc, đúng tốc độ và giọng đọc của bài thi." },
          { title: "Quy đổi điểm thang 990", text: "Điểm Listening và Reading được quy đổi theo thang điểm TOEIC, kèm tổng điểm." },
          { title: "Giải thích từng câu", text: "Xem lại câu sai, đọc giải thích dạng câu hỏi và lý do loại từng phương án." },
          { title: "Luyện lẻ từng Part", text: "Không có đủ 2 tiếng? Chọn làm riêng một vài Part với thời gian gợi ý tương ứng." },
        ],
      },
      {
        h2: "Khi nào nên thi thử TOEIC?",
        bullets: [
          "Lần đầu: làm 1 đề để biết điểm xuất phát (hoặc làm bài kiểm tra trình độ 5 phút nếu chưa sẵn sàng làm cả đề).",
          "Trong quá trình luyện: 1–2 tuần một đề, đủ để thấy tiến bộ mà không mất thời gian luyện kỹ năng.",
          "4–6 tuần trước ngày thi: tăng lên 1–2 đề mỗi tuần, làm đúng khung giờ thi thật.",
        ],
      },
      {
        h2: "Cách đọc kết quả thi thử",
        paragraphs: [
          "Đừng chỉ nhìn tổng điểm. Xem số câu sai ở từng Part: sai nhiều ở Part 2 thì luyện nghe theo loại câu hỏi, sai nhiều ở Part 5 thì ôn chủ đề ngữ pháp, không kịp Part 7 thì luyện chiến lược thời gian.",
          "Nhật ký trên TOEIC Diary làm sẵn việc này: nó chỉ ra Part và loại lỗi kéo điểm bạn xuống nhiều nhất, rồi gợi ý bài luyện cho những ngày tiếp theo.",
        ],
      },
    ],
    faq: [
      { q: "Thi thử TOEIC online có giống thi thật không?", a: "Cấu trúc giống thi thật: 200 câu, 7 Part, 120 phút, audio gốc. Điểm quy đổi chỉ là ước tính để định hướng, điểm thi thật còn phụ thuộc đề và tâm lý phòng thi." },
      { q: "Có bao nhiêu đề thi thử?", a: "20 đề: 10 đề ETS 2024 và 10 đề ETS 2026." },
      { q: "Thi thử có xem lại đáp án và giải thích không?", a: "Có, sau khi nộp bài bạn xem lại từng câu kèm giải thích chi tiết." },
      { q: "Thi thử TOEIC có miễn phí không?", a: "Bạn được dùng thử 120 phút, đủ để làm một đề. Sau đó Gói Tự luyện chỉ từ 25k/tháng mở toàn bộ đề." },
    ],
  },
];

/** Tên ngắn (breadcrumb, link liên quan) lấy từ LANDING_LINKS. */
export function landingLabel(slug: string): string {
  const link = LANDING_LINKS.find((l) => l.href === `/${slug}`);
  if (!link) throw new Error(`Missing LANDING_LINKS entry: ${slug}`);
  return link.label;
}

export function getLandingPage(slug: string): LandingPage & { label: string } {
  const page = LANDING_PAGES.find((p) => p.slug === slug);
  if (!page) throw new Error(`Unknown landing page: ${slug}`);
  return { ...page, label: landingLabel(slug) };
}
