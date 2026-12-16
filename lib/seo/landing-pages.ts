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
  // ── Part 1 ──────────────────────────────────────────────────────────────────
  {
    slug: "toeic-part-1",
    title: "TOEIC Part 1 mô tả tranh: mẹo, bẫy và cách luyện – TOEIC Diary",
    description:
      "TOEIC Part 1 (6 câu mô tả tranh): các dạng tranh, bẫy hay gặp như âm giống nhau và câu bị động, mẹo đoán trước đáp án và cách luyện bằng chép chính tả audio đề ETS.",
    h1: "TOEIC Part 1 mô tả tranh: mẹo, bẫy và cách luyện",
    intro: [
      "Part 1 là phần mở đầu bài thi TOEIC: 6 bức tranh, mỗi tranh có 4 câu mô tả chỉ được đọc một lần và không in trong đề. Bạn chọn câu mô tả đúng nhất.",
      "Đây là Part dễ lấy điểm nhất, nhưng cũng dễ mất điểm oan vì vài âm nghe sót. Luyện đúng cách, bạn có thể đúng gần như trọn 6 câu.",
    ],
    sections: [
      {
        h2: "Các dạng tranh trong TOEIC Part 1",
        items: [
          { title: "Tranh một người", text: "Câu mô tả thường tập trung vào hành động: đang làm gì, đang cầm, nhìn, mặc gì." },
          { title: "Tranh nhiều người", text: "Để ý hành động chung (đang họp, đang đi) và hành động riêng của từng người." },
          { title: "Tranh đồ vật, cảnh không người", text: "Câu mô tả vị trí, trạng thái của đồ vật; hay dùng bị động như \"has been placed\", \"are stacked\"." },
        ],
      },
      {
        h2: "Những bẫy hay gặp ở Part 1",
        bullets: [
          "Âm nghe giống nhau: \"walking\" và \"working\", \"copy\" và \"coffee\". Phương án có từ nghe giống vật trong tranh thường là bẫy.",
          "Đúng vật, sai hành động: câu nhắc đúng chiếc xe trong tranh nhưng nói người đàn ông đang lái, trong khi ông ấy chỉ đứng cạnh xe.",
          "\"is being + V3\" và \"has been + V3\": \"is being painted\" là đang có người sơn; \"has been painted\" là đã sơn xong. Tranh không có người thì gần như không chọn \"is being\".",
          "Sót đuôi -s, -ed: \"some chairs have been arranged\" nghe thành \"arrange\" là đổi hẳn nghĩa câu.",
        ],
      },
      {
        h2: "Mẹo làm TOEIC Part 1",
        items: [
          { title: "Nhìn tranh trước", text: "Tận dụng lúc đọc hướng dẫn để xem cả 6 tranh, đoán trước chủ ngữ và động từ có thể xuất hiện." },
          { title: "Loại trừ khi nghe", text: "Nghe tới đâu loại tới đó: câu nào sai một chi tiết thì gạch ngay, không cần nhớ cả 4 câu." },
          { title: "Ưu tiên câu mô tả chắc chắn", text: "Câu đúng mô tả những gì thấy rõ trong tranh, không đoán ý định hay cảm xúc của người trong tranh." },
        ],
      },
      {
        h2: "Luyện TOEIC Part 1 trên TOEIC Diary",
        items: [
          { title: "Chép chính tả Part 1", text: "Nghe từng câu mô tả trong đề ETS, điền từ còn trống rồi lên cấp chép cả câu. Mỗi bài chỉ vài phút." },
          { title: "Luyện phát âm IPA", text: "Nguyên âm đơn, nguyên âm đôi và phụ âm, để phân biệt những cặp âm dễ nhầm như \"walking\" và \"working\"." },
          { title: "Nhật ký lỗi", text: "Nhật ký ghi lại bạn hay sót âm nào (đuôi -ed, từ nhỏ…) và gợi ý bài sửa đúng lỗi đó." },
        ],
      },
    ],
    faq: [
      { q: "TOEIC Part 1 có bao nhiêu câu?", a: "6 câu. Mỗi câu là một bức tranh với 4 câu mô tả (A, B, C, D) chỉ đọc một lần và không in trong đề." },
      { q: "Làm sao để không mất điểm Part 1?", a: "Nhìn tranh trước khi audio chạy, cẩn thận với các từ có âm giống nhau và phân biệt \"is being + V3\" với \"has been + V3\"." },
      { q: "Người mới bắt đầu nên luyện Part 1 thế nào?", a: "Bắt đầu bằng chép chính tả Part 1 ở cấp điền từ: câu ngắn, có tranh hỗ trợ, giúp bạn quen tốc độ đọc của đề ETS." },
      { q: "Luyện Part 1 trên TOEIC Diary có miễn phí không?", a: "Bạn được dùng thử 120 phút mọi bài luyện, không cần thẻ. Sau đó Gói Tự luyện chỉ từ 25k/tháng." },
    ],
  },

  // ── Part 2 ──────────────────────────────────────────────────────────────────
  {
    slug: "toeic-part-2",
    title: "TOEIC Part 2 hỏi đáp: mẹo theo từng loại câu hỏi – TOEIC Diary",
    description:
      "TOEIC Part 2 (25 câu hỏi – đáp): mẹo nghe theo từng loại câu hỏi Wh-, Yes/No, lựa chọn, câu hỏi đuôi, các bẫy hay gặp và cách luyện với 10 nhóm bài theo cấp độ.",
    h1: "TOEIC Part 2 hỏi đáp: mẹo theo từng loại câu hỏi",
    intro: [
      "Part 2 có 25 câu: bạn nghe một câu hỏi hoặc câu nói, rồi chọn 1 trong 3 câu đáp. Không có tranh, không có chữ trong đề, mọi thứ chỉ được đọc một lần.",
      "Nhiều người thấy Part 2 khó vì câu ngắn và nhanh. Nhưng câu hỏi Part 2 lặp lại một số loại quen thuộc; luyện theo từng loại là cách lên điểm nhanh nhất.",
    ],
    sections: [
      {
        h2: "Các loại câu hỏi trong TOEIC Part 2",
        items: [
          { title: "Câu hỏi Wh-", text: "What, When, Where, Who, Why, How, Which. Nghe thật rõ từ để hỏi ở đầu câu: hỏi When thì đáp án là thời gian, hỏi Where là nơi chốn." },
          { title: "Câu hỏi Yes/No", text: "Bắt đầu bằng Do, Are, Have, Can… Đáp án đúng không nhất thiết có \"Yes\" hay \"No\"." },
          { title: "Câu hỏi lựa chọn", text: "\"A or B?\" Đáp án thường chọn một bên, chọn cả hai, hoặc đưa ra phương án khác; hiếm khi trả lời Yes/No." },
          { title: "Câu hỏi đuôi", text: "\"…, isn't it?\", \"…, don't you?\" Trả lời như câu hỏi Yes/No bình thường, tập trung vào nội dung." },
        ],
      },
      {
        h2: "Những bẫy hay gặp ở Part 2",
        bullets: [
          "Lặp lại từ trong câu hỏi: phương án nhắc lại đúng một từ trong câu hỏi thường là bẫy.",
          "Từ có âm giống: hỏi về \"copy\" mà phương án nói về \"coffee\".",
          "Trả lời Yes/No cho câu hỏi Wh-: hỏi \"Where…?\" mà đáp \"Yes, I did\" chắc chắn sai.",
          "Sai thì hoặc sai người: hỏi về tương lai mà đáp bằng quá khứ, hỏi \"you\" mà đáp về \"he\".",
        ],
      },
      {
        h2: "Mẹo làm TOEIC Part 2",
        items: [
          { title: "Giữ từ để hỏi trong đầu", text: "Chỉ cần nhớ chắc từ để hỏi và động từ chính, phần còn lại của câu hỏi có thể nghe không trọn." },
          { title: "Chấp nhận câu trả lời gián tiếp", text: "\"I'm not sure, let me check\", \"Ask Ms. Lee\" là những câu đáp đúng rất hay gặp, dù không trả lời thẳng." },
          { title: "Loại trừ nhanh", text: "Gạch phương án sai ngay khi nghe; còn lại phương án hợp lý nhất thì chọn." },
          { title: "Không tiếc câu đã qua", text: "Câu nào bỏ lỡ thì chọn tạm và tập trung câu tiếp theo, đừng để mất luôn câu sau." },
        ],
      },
      {
        h2: "Luyện TOEIC Part 2 trên TOEIC Diary",
        paragraphs: [
          "Phần luyện Part 2 chia thành 10 nhóm theo loại câu hỏi: 7 loại câu hỏi Wh-, câu hỏi Yes/No, câu hỏi lựa chọn và câu hỏi đuôi. Mỗi nhóm có 3 cấp độ dễ, vừa, khó, và mỗi câu đều có giải thích vì sao phương án bẫy sai.",
          "Ngoài ra bạn có thể chép chính tả câu hỏi Part 2 trong đề ETS để quen tốc độ đọc. Nhật ký ghi lại loại câu hỏi bạn hay sai và gợi ý luyện đúng nhóm đó.",
        ],
      },
    ],
    faq: [
      { q: "TOEIC Part 2 có bao nhiêu câu?", a: "25 câu. Mỗi câu gồm một câu hỏi hoặc câu nói và 3 câu đáp (A, B, C), chỉ đọc một lần và không in trong đề." },
      { q: "Vì sao Part 2 khó?", a: "Câu ngắn, đọc nhanh và không có gì để nhìn. Cách khắc phục là luyện theo từng loại câu hỏi để quen cách đáp của mỗi loại." },
      { q: "Đáp án Part 2 có luôn trả lời thẳng câu hỏi không?", a: "Không. Câu đáp gián tiếp như \"Let me check\" hay hỏi ngược lại rất hay là đáp án đúng." },
      { q: "Luyện Part 2 trên TOEIC Diary có giải thích không?", a: "Có. Mỗi câu giải thích vì sao đáp án đúng và vì sao từng phương án bẫy sai." },
    ],
  },

  // ── Part 3 ──────────────────────────────────────────────────────────────────
  {
    slug: "toeic-part-3",
    title: "TOEIC Part 3 hội thoại: mẹo nghe và cách luyện – TOEIC Diary",
    description:
      "TOEIC Part 3 (39 câu, 13 đoạn hội thoại): các dạng câu hỏi, mẹo đọc trước câu hỏi, bắt paraphrase, câu hỏi biểu đồ và cách luyện nghe sâu 5 bước với audio đề ETS.",
    h1: "TOEIC Part 3 hội thoại: mẹo nghe và cách luyện",
    intro: [
      "Part 3 có 39 câu chia thành 13 đoạn hội thoại, mỗi đoạn 3 câu hỏi. Có đoạn 2 người, có đoạn 3 người, và một số câu kèm biểu đồ hay bảng thông tin.",
      "Khác Part 1–2, câu hỏi và đáp án Part 3 được in trong đề. Biết cách đọc trước câu hỏi và nhận ra cách diễn đạt lại (paraphrase) là chìa khoá của Part này.",
    ],
    sections: [
      {
        h2: "Các dạng câu hỏi trong TOEIC Part 3",
        bullets: [
          "Câu hỏi chung: chủ đề cuộc hội thoại, người nói làm nghề gì, đang ở đâu. Thường trả lời trong vài câu đầu.",
          "Câu hỏi chi tiết: thời gian, số lượng, lý do, vấn đề. Thông tin thường xuất hiện theo đúng thứ tự câu hỏi.",
          "Câu hỏi hành động tiếp theo: người nói sẽ làm gì, đề nghị gì. Thường nằm ở cuối đoạn.",
          "Câu hỏi ý định người nói: \"Why does the man say…?\" Phải hiểu câu nói trong ngữ cảnh, không dịch từng chữ.",
          "Câu hỏi kèm hình: nhìn biểu đồ, bảng giá, lịch trình rồi ghép với thông tin nghe được.",
        ],
      },
      {
        h2: "Mẹo làm TOEIC Part 3",
        items: [
          { title: "Đọc trước 3 câu hỏi", text: "Trong lúc audio đọc câu hỏi đoạn trước, đọc lướt 3 câu hỏi của đoạn tiếp theo và gạch từ khoá." },
          { title: "Bắt paraphrase", text: "Đáp án hiếm khi lặp đúng từ trong bài nghe. \"The meeting was postponed\" có thể thành \"An event has been rescheduled\"." },
          { title: "Nghe theo thứ tự", text: "Thông tin trả lời câu 1, 2, 3 thường xuất hiện lần lượt. Bỏ lỡ câu 1 thì chuyển ngay sang câu 2." },
          { title: "Chọn xong trước khi đoạn hết", text: "Chọn đáp án ngay khi nghe được, để còn thời gian đọc trước câu hỏi đoạn sau." },
        ],
      },
      {
        h2: "Luyện TOEIC Part 3 trên TOEIC Diary",
        items: [
          { title: "5 cấp độ kỹ năng", text: "Nền móng, Bắt tín hiệu, Paraphrase, Tốc độ & bẫy, Chống nhiễu. Bài tập gồm phân loại câu hỏi, đoán vị trí đáp án, đoán trước nội dung, nhận ra paraphrase, tìm bằng chứng và tránh bẫy." },
          { title: "Nghe sâu 5 bước", text: "Làm 3 câu hỏi như đi thi; đọc transcript, tra từ mới; nghe theo transcript và đọc nhại; nghe chay không transcript; nghe đến khi gần như thuộc lời." },
          { title: "Chép chính tả Part 3", text: "4 cấp: điền từ, nhiều chỗ trống, chép cả câu và tóm tắt ý có AI chấm, với audio hội thoại đề ETS." },
        ],
      },
    ],
    faq: [
      { q: "TOEIC Part 3 có bao nhiêu câu?", a: "39 câu, gồm 13 đoạn hội thoại, mỗi đoạn 3 câu hỏi với 4 phương án in sẵn trong đề." },
      { q: "Có nên đọc câu hỏi Part 3 trước khi nghe không?", a: "Nên. Đọc trước 3 câu hỏi giúp bạn biết cần nghe thông tin gì, và thông tin thường xuất hiện theo thứ tự câu hỏi." },
      { q: "Paraphrase trong Part 3 là gì?", a: "Là cách đáp án diễn đạt lại thông tin trong bài nghe bằng từ khác. Nhận ra paraphrase là kỹ năng quan trọng nhất để làm đúng Part 3–4." },
      { q: "Nghe sâu là gì?", a: "Là cách luyện kỹ một đoạn hội thoại qua 5 bước, từ làm câu hỏi như đi thi đến nghe gần như thuộc lời, thay vì nghe lướt thật nhiều đoạn." },
    ],
  },

  // ── Part 4 ──────────────────────────────────────────────────────────────────
  {
    slug: "toeic-part-4",
    title: "TOEIC Part 4 bài nói: mẹo nghe và cách luyện – TOEIC Diary",
    description:
      "TOEIC Part 4 (30 câu, 10 bài nói): các loại bài nói hay gặp như thông báo, tin nhắn thoại, quảng cáo; mẹo đoán mục đích, câu hỏi biểu đồ và cách luyện với audio đề ETS.",
    h1: "TOEIC Part 4 bài nói: mẹo nghe và cách luyện",
    intro: [
      "Part 4 là phần cuối của Listening: 30 câu, gồm 10 bài nói ngắn của một người, mỗi bài 3 câu hỏi. Giống Part 3, câu hỏi và đáp án được in trong đề, một số câu kèm biểu đồ hay bảng.",
      "Bài nói Part 4 dài và liền mạch hơn hội thoại Part 3, không có người thứ hai để \"nghỉ\". Biết trước cấu trúc từng loại bài nói giúp bạn đoán được thông tin sẽ đến.",
    ],
    sections: [
      {
        h2: "Các loại bài nói hay gặp trong TOEIC Part 4",
        items: [
          { title: "Thông báo", text: "Ở sân bay, nhà ga, cửa hàng, công ty: thường có vấn đề, thay đổi và hướng dẫn người nghe làm gì." },
          { title: "Tin nhắn thoại", text: "Người gọi giới thiệu bản thân, lý do gọi và đề nghị người nghe làm gì tiếp theo." },
          { title: "Quảng cáo", text: "Sản phẩm hay dịch vụ gì, ưu đãi gì, áp dụng đến khi nào." },
          { title: "Bản tin, dự báo", text: "Tin kinh doanh, giao thông, thời tiết: chú ý số liệu và nguyên nhân." },
          { title: "Hướng dẫn, giới thiệu", text: "Hướng dẫn tham quan, giới thiệu diễn giả, mở đầu cuộc họp: chú ý trình tự và tên người." },
        ],
      },
      {
        h2: "Mẹo làm TOEIC Part 4",
        items: [
          { title: "Đoán loại bài nói từ câu hỏi", text: "Câu hỏi nhắc \"caller\" là tin nhắn thoại, \"listeners\" ở sân bay là thông báo. Biết loại bài giúp đoán cấu trúc." },
          { title: "Câu đầu tiên rất quan trọng", text: "Mục đích bài nói, người nói là ai, người nghe là ai thường nằm ngay trong 1–2 câu đầu." },
          { title: "Câu hỏi biểu đồ", text: "Nhìn biểu đồ trước để biết thông tin nào khác nhau giữa các dòng; đáp án thường ở cột bạn không nghe thấy trực tiếp." },
          { title: "Ý định người nói", text: "\"What does the speaker mean when she says…?\" Đọc trước câu được trích, nghe kỹ câu trước và sau nó." },
        ],
      },
      {
        h2: "Luyện TOEIC Part 4 trên TOEIC Diary",
        items: [
          { title: "5 cấp độ kỹ năng Part 3 & 4", text: "Nền móng, Bắt tín hiệu, Paraphrase, Tốc độ & bẫy, Chống nhiễu, với bài nói lấy từ đề ETS 2026." },
          { title: "Nghe sâu bài nói", text: "Luyện kỹ từng bài nói qua 5 bước: làm câu hỏi, đọc transcript, nghe và đọc nhại, nghe chay, nghe đến khi gần thuộc." },
          { title: "Chép chính tả Part 4", text: "4 cấp: điền từ, nhiều chỗ trống, chép cả câu và tóm tắt ý có AI chấm." },
        ],
      },
    ],
    faq: [
      { q: "TOEIC Part 4 có bao nhiêu câu?", a: "30 câu, gồm 10 bài nói ngắn của một người, mỗi bài 3 câu hỏi với 4 phương án in sẵn trong đề." },
      { q: "Part 4 khác Part 3 thế nào?", a: "Part 3 là hội thoại 2–3 người, Part 4 là bài nói của một người như thông báo, tin nhắn thoại, quảng cáo. Cách làm tương tự: đọc trước câu hỏi và bắt paraphrase." },
      { q: "Làm sao để không bị đuối ở Part 4?", a: "Part 4 ở cuối phần Listening nên dễ mất tập trung. Luyện nghe sâu từng bài nói và làm đề full test tính giờ giúp bạn quen giữ sức." },
      { q: "Luyện Part 4 trên TOEIC Diary có miễn phí không?", a: "Bạn được dùng thử 120 phút mọi bài luyện, không cần thẻ. Sau đó Gói Tự luyện chỉ từ 25k/tháng." },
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
