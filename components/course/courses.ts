/** Dữ liệu 3 khoá có giáo viên — dùng chung cho thẻ khoá học (CourseCards) và JSON-LD trang /course. */

export type Course = {
  id: number;
  badge: string;
  featured?: boolean;
  title: string;
  subtitle: string;
  price: string;
  priceUnit: string;
  priceNote: string;
  duration: string;
  schedule: string;
  features: string[];
  ideal: string;
  waitNote?: string;
  /** Cho JSON-LD (lib/seo/schema.ts) — giữ khớp với price/priceUnit ở trên. */
  seo: { name: string; priceVnd: number; unitText: string; mode: "online" | "onsite"; location?: string };
};

export const COURSES: Course[] = [
  {
    id: 1,
    badge: "1-1 · Cá nhân",
    title: "Khoá 1 — Học 1-1",
    subtitle: "Theo từng buổi hàng tuần",
    price: "150.000đ",
    priceUnit: "/ buổi · 90 phút",
    priceNote: "≈ 1.2tr / tháng · Đóng theo tháng hoặc tuần",
    duration: "3 tháng + 1 tháng luyện đề",
    schedule: "2 buổi / tuần",
    features: [
      "Lộ trình cá nhân theo năng lực từng người",
      "Sát sao 1-1 mỗi buổi học",
      "Linh hoạt điều chỉnh theo tốc độ tiếp thu",
      "Online · Lịch thoả thuận linh hoạt",
    ],
    ideal: "Bạn muốn được chỉ dẫn trực tiếp 1-1",
    seo: { name: "Khoá 1 – Học TOEIC 1-1 online", priceVnd: 150000, unitText: "buổi 90 phút", mode: "online" },
  },
  {
    id: 2,
    badge: "Phổ biến nhất",
    featured: true,
    title: "Khoá 2 — Tự luyện có HD",
    subtitle: "Không lên lớp · Đồng hành đến khi thi",
    price: "999.000đ",
    priceUnit: "trọn gói",
    priceNote: "Đóng 1 lần · Hỗ trợ không giới hạn đến ngày thi",
    duration: "Đến khi đạt 5 đề ≥ mục tiêu",
    schedule: "Book tối đa 4 buổi / tuần",
    features: [
      "Bài tập soạn riêng theo năng lực mỗi 2 ngày",
      "Book lịch chữa bài / hỏi lý thuyết không giới hạn",
      "Đồng hành đến khi luyện đề vượt mục tiêu 80–120đ",
      "Online · Hoàn toàn linh hoạt về thời gian",
    ],
    ideal: "Bạn bận, muốn tự học nhưng cần định hướng rõ",
    seo: { name: "Khoá 2 – Tự luyện TOEIC có hướng dẫn", priceVnd: 999000, unitText: "trọn gói", mode: "online" },
  },
  {
    id: 3,
    badge: "Offline · Hà Nội",
    title: "Khoá 3 — Học nhóm",
    subtitle: "33 Cầu Đất, Hồng Hà, Hà Nội",
    price: "120.000đ",
    priceUnit: "/ buổi",
    priceNote: "Đóng theo tháng hoặc tuần · Nhóm 2–4 học viên",
    duration: "3 tháng + 1 tháng luyện đề",
    schedule: "3 buổi / tuần",
    features: [
      "Lớp nhỏ 2–4 học viên, vẫn sát sao",
      "Học trực tiếp tại cơ sở Hà Nội",
      "Có sách, tài liệu in đầy đủ",
      "Học phí thấp hơn khoá 1-1",
    ],
    ideal: "Bạn ở Hà Nội, thích học cùng nhóm nhỏ",
    waitNote: "Cần thêm ít nhất 1 học viên nữa để khai giảng",
    seo: { name: "Khoá 3 – Học TOEIC nhóm nhỏ tại Hà Nội", priceVnd: 120000, unitText: "buổi", mode: "onsite", location: "33 Cầu Đất, Hồng Hà, Hà Nội" },
  },
];
