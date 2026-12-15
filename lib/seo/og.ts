/**
 * Ảnh chia sẻ mặc định (app/opengraph-image.tsx). Trang nào tự khai báo
 * `openGraph`/`twitter` trong metadata thì Next không tự gắn ảnh của thư mục
 * gốc nữa — phải thêm `images: DEFAULT_OG_IMAGES` vào.
 */
export const DEFAULT_OG_IMAGES = [
  { url: "/opengraph-image", width: 1200, height: 630, alt: "TOEIC Diary – Nhật ký luyện thi TOEIC online" },
];
