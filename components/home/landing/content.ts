/**
 * Nội dung tĩnh của trang home. FAQ dùng chung cho phần hiển thị và JSON-LD
 * FAQPage — Google yêu cầu hai bên khớp nhau từng chữ (docs/seo-home.md).
 */

import { PLANS, fmtVnd } from "@/lib/payment/khoa0-plans";

const price = (m: number) => fmtVnd(PLANS.find((p) => p.months === m)!.price);

export const FAQ: { q: string; a: string }[] = [
  {
    q: "Nhật ký theo dõi năng lực của tôi thế nào?",
    a: "Mỗi bài nghe, ngữ pháp, đọc hiểu, đề thử và bài Speaking/Writing đều được ghi lại. Nhật ký tính điểm ước tính, chỉ ra Part và loại lỗi yếu nhất, rồi gợi ý bài cho hôm nay.",
  },
  { q: "Tự luyện TOEIC online có hiệu quả không?", a: "Có, khi bạn luyện đều và biết mình yếu ở đâu. Nhật ký làm phần đó thay bạn." },
  {
    q: "Chép chính tả giúp tăng điểm Listening thế nào?",
    a: "Gõ lại từng từ cho thấy chính xác chỗ bạn nghe sót: đuôi -s/-ed, từ nhỏ bị nuốt, số và ngày giờ. Sửa được những chỗ này thì nghe Part 1–4 rõ hơn.",
  },
  { q: "Mỗi ngày nên luyện bao lâu?", a: "Khoảng 20–30 phút mỗi ngày. Trang Hôm nay chia sẵn bài theo thời gian bạn có." },
  { q: "TOEIC Diary có đề ETS 2026 không?", a: "Có, cùng bộ ETS 2024, dùng audio gốc." },
  {
    q: "Dùng thử miễn phí được những gì?",
    a: "120 phút luyện mọi bài. Nhật ký vẫn ghi đủ; phần phân tích chi tiết mở khi có Gói Tự luyện. Không cần thẻ, không tự động trừ tiền.",
  },
  {
    q: "Khoá 0 gồm những gì, giá bao nhiêu?",
    a: `Khoá 0 (Gói Tự luyện) mở toàn bộ bài luyện, nhật ký đầy đủ và 20 lượt AI chấm Writing/Speaking mỗi tháng. Giá ${price(1)}/1 tháng, ${price(6)}/6 tháng, ${price(12)}/12 tháng.`,
  },
  { q: "Có dùng được trên điện thoại không?", a: "Có, và thêm được vào màn hình chính như một ứng dụng." },
];

export const CERTS = [
  { img: "/certificates/cert-935.jpg", name: "Nguyễn Đức Lân", score: 935, listening: 485, reading: 450, portrait: true },
  { img: "/certificates/cert-760.png", name: "Vũ Minh Thuận", score: 760, listening: 410, reading: 350, portrait: false },
  { img: "/certificates/cert-715.png", name: "Đào Duy Thành", score: 715, listening: 445, reading: 270, portrait: false },
];

/** Câu demo ở hero: Part 1, ETS 2024 Test 6 — mốc giây lấy từ bảng sentences. */
export const DEMO = {
  audio: "https://tcpolxjxtgptbzpbtwvq.supabase.co/storage/v1/object/public/audio/tests/ets-2024-test-6/q4-4.mp3",
  start: 19.28,
  end: 27.7,
  before: "Some chairs",
  middle: "around a",
  blanks: ["have been", "arranged", "fountain"],
  word: "fountain",
};

/** Tin nhắn học viên báo điểm (ảnh chụp do chủ web gửi, 12/2026). */
export const MESSAGES = [
  { img: "/testimonials/tuong-vi-900.png", w: 471, h: 743, name: "Tường Vi", score: 900, note: "kèm cấp tốc 1 tháng, vượt mục tiêu" },
  { img: "/testimonials/nhi-tue-960.png", w: 473, h: 681, name: "Nhi Tuệ", score: 960, note: "tân sinh viên UEL, sau 4 tháng" },
  { img: "/testimonials/hoang-quynh-845.png", w: 473, h: 687, name: "Hoàng Quỳnh", score: 845, note: "báo điểm ngay sáng thi xong" },
];
