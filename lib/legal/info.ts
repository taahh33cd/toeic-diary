/**
 * Thông tin pháp lý dùng chung cho 4 trang chính sách
 * (/chinh-sach-bao-mat, /dieu-khoan-su-dung, /thanh-toan-hoan-tien, /gioi-thieu).
 *
 * Mục nào còn "[CẦN ĐIỀN]" là owner chưa cung cấp — điền ở đây, 4 trang tự
 * cập nhật theo. Không tự bịa thông tin (xem spec chính sách đã dán 12/2026).
 */

export const TODO = "[CẦN ĐIỀN]";

/** Cùng nguồn với metadataBase ở app/layout.tsx. */
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://toeicdiary.com";
export const SITE_NAME = "TOEIC Diary";

/** Ngày hiệu lực của cả 4 trang. */
export const EFFECTIVE_DATE = "14/12/2026";

export const OWNER = {
  /** "Cá nhân" hoặc "Công ty …" */
  type: "Cá nhân",
  /** Họ tên chủ web hoặc tên công ty. */
  name: "Lâm Quang Hiếu",
  // Mã số thuế cá nhân = số CCCD nên owner chọn KHÔNG đăng công khai (12/2026).
  address: "28 Cầu Đất, Hồng Hà, Hà Nội",
};

export const CONTACT = {
  email: "hieubin28@gmail.com",
  zalo: "0789066326",
  zaloUrl: "https://zalo.me/0789066326",
  facebookUrl: "https://www.facebook.com/hieu.hieu.211400/",
  /** Thời gian phản hồi cam kết, ví dụ "trong 2 ngày làm việc". */
  responseTime: "trong 24 giờ",
};

/** Sau khi xoá tài khoản, dữ liệu học tập bị xoá hẳn trong số ngày này. */
export const DELETE_WITHIN_DAYS = 30;

export const LEGAL_LINKS = [
  { href: "/chinh-sach-bao-mat", label: "Chính sách bảo mật" },
  { href: "/dieu-khoan-su-dung", label: "Điều khoản sử dụng" },
  { href: "/thanh-toan-hoan-tien", label: "Thanh toán & hoàn tiền" },
  { href: "/gioi-thieu", label: "Giới thiệu & liên hệ" },
] as const;

export const LEGAL_PATHS: readonly string[] = LEGAL_LINKS.map((l) => l.href);
