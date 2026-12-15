# Đề xuất SEO cho trang `/home`

File cần sửa: `app/home/page.tsx` (server component, công khai qua `proxy.ts`).

## Trước khi code

- Đây là Next.js 16.2.3: đọc `node_modules/next/dist/docs/` về `metadata` và JSON-LD trước khi viết.
- Giá và thông điệp lấy theo `docs/marketing.md`: Khoá 0 là sản phẩm chủ lực. Giá: 29.000đ / 1 tháng · 169.000đ / 6 tháng · 299.000đ / 12 tháng. Người dùng miễn phí được 120 phút dùng thử trọn đời.
- Giữ nguyên style hiện tại (các hằng `SERIF`, `INK`, `SEPIA`, `TERRA`, `CREAM`).

## Hiện trạng

- ✅ Server component, chỉ có 1 H1, các H2 rõ ràng, có mục tính năng, kết quả học viên và CTA.
- ❌ Không có metadata riêng: title chỉ là "TOEIC Diary" (lấy từ `app/layout.tsx`).
- ❌ Chưa có Open Graph, canonical, JSON-LD.
- ⚠️ H1 "Luyện TOEIC hiệu quả mỗi ngày" thiếu từ khoá "luyện nghe", "chép chính tả".
- ⚠️ Dùng nhiều chữ tiếng Anh ("Dictation", "tracking"), trong khi người Việt tìm bằng tiếng Việt.
- ⚠️ Ghi "từ 25k/tháng" nhưng chưa có bảng giá Khoá 0.
- ❌ Chưa có FAQ; link nội bộ chủ yếu chỉ về `/auth/register`; tổng lượng chữ còn ít.

## Việc cần làm

### 1. Phần Google đọc (metadata)

- [x] **Title** (chủ web chọn 12/2026): `TOEIC Diary – Nhật ký luyện thi TOEIC online mỗi ngày`. Dùng `title.absolute` để template của layout không thêm hậu tố.
- [x] **Meta description** (khoảng 150 ký tự): `Luyện nghe TOEIC bằng chép chính tả với audio đề ETS, ngữ pháp và đọc hiểu Part 5–7. Dùng thử 120 phút miễn phí, Khoá 0 chỉ từ 25k/tháng.`
- [x] **Canonical** trỏ về `/` (proxy hiển thị /home ngay tại "/" cho khách; tên miền vercel.app cũ 301 sang toeicdiary.com; sitemap ở `app/sitemap.ts`). Cần `metadataBase` trong `app/layout.tsx`, đọc từ env, dùng `https://toeicdiary.com`.
- [x] **Open Graph và Twitter card:** title, description, ảnh 1200×630.
- [x] **JSON-LD** (thẻ `<script type="application/ld+json">`):
  - `Organization`: tên, logo `/icon-512.png`, link Facebook.
  - `Course`: Khoá 0, `offers` gồm 3 gói giá, `priceCurrency: VND`.
  - `FAQPage`: nội dung **phải khớp đúng** với mục FAQ hiển thị trên trang.

### 2. Phần người đọc thấy

- [x] **H1 có từ khoá**, ví dụ: "Luyện nghe & chép chính tả TOEIC mỗi ngày — tự học, không cần giáo viên".
- [x] **Đoạn mở đầu** viết bằng tiếng Việt, chứa "luyện nghe TOEIC", "chép chính tả" trong khoảng 100 chữ đầu.
- [x] **Đổi chữ tiếng Anh sang tiếng Việt:** "Dictation" → "Chép chính tả", "tracking" → "theo dõi tiến độ".
- [x] **Mỗi khối tính năng (H2/H3) nhắm một từ khoá phụ:**
  - Luyện nghe TOEIC Part 1–4 (chép chính tả)
  - Ngữ pháp TOEIC Part 5–6
  - Đọc hiểu TOEIC Part 7
  - Đề ETS 2024 / 2026
- [x] **Bảng giá Khoá 0** với 3 gói, gói 12 tháng ghi "~24.900đ/tháng". Nút CTA trỏ về `/course/khoa-0`.
- [x] **Mục FAQ** (H2 "Câu hỏi thường gặp", mỗi câu là `<details>` hoặc H3), gồm:
  1. Tự luyện TOEIC online có hiệu quả không?
  2. Chép chính tả giúp tăng điểm Listening thế nào?
  3. Mỗi ngày nên luyện bao lâu?
  4. TOEIC Diary có đề ETS 2026 không?
  5. Dùng thử miễn phí được những gì?
  6. Khoá 0 gồm những gì, giá bao nhiêu?
  7. Có dùng được trên điện thoại không?
- [x] **Link nội bộ:** thêm link tới `/course/khoa-0` và các trang luyện. Không chỉ link về `/auth/register`.
- [x] **Ảnh:** có `alt` mô tả bằng tiếng Việt.
- [x] **Tổng lượng chữ:** khoảng 600–1.000 chữ.

### 3. Kỹ thuật

- [x] Giữ trang là server component; không biến nội dung chính thành client-only.
- [x] Mỗi trang chỉ 1 H1; các heading theo thứ tự H1 → H2 → H3.
- [x] Hiển thị tốt trên điện thoại; trang tải nhanh (ảnh dùng `next/image`).

## Từ khoá cần có trên trang

luyện nghe TOEIC · chép chính tả TOEIC · luyện thi TOEIC online · tự học TOEIC · TOEIC Part 1–7 · đề ETS 2026

## Xong khi

- [x] Lighthouse SEO ≥ 95 cho `/home` (mobile).
- [ ] [Rich Results Test](https://search.google.com/test/rich-results) nhận `FAQPage` và `Course`, không có lỗi.
- [x] Xem mã nguồn trang (View source) thấy đúng title, description, canonical, og:image và JSON-LD.
- [x] Deploy theo `AGENTS.md` (push `main`), kiểm tra bản live.

## Kết quả (14/12/2026, bản live)

- Lighthouse mobile `/home`: SEO 100 · Accessibility 100 · Best practices 96 · Performance 93–99 (15/12/2026, sau khi bỏ Firebase + font icon khỏi trang công khai — `components/shared/AppRuntime.tsx`).
- Performance: LCP là H1, chậm vì font Lora không preload (`app/layout.tsx` cố ý chỉ preload Be Vietnam Pro). Muốn nhanh hơn thì bật preload Lora — đổi lại mọi trang tải thêm font.
- Rich Results Test: chưa chạy được từ môi trường này (bị chặn mạng) — cần kiểm tra tay.

