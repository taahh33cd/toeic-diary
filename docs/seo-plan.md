# Kế hoạch SEO — TOEIC Diary

Mục tiêu: TOEIC Diary lên **trang 1 Google** với (1) từ khoá thương hiệu "toeic diary" và (2) các từ khoá chung về luyện TOEIC.

## Quyết định đã chốt với owner

| Câu hỏi | Quyết định |
|---|---|
| Loại từ khoá | Cả hai: thương hiệu trước (nhanh), từ khoá chung song song (3–6 tháng) |
| Tên miền | Mua tên miền riêng (owner tự mua; Claude không mua). Tên cũ `toeic-dictation-diary.vercel.app` redirect 301 sang tên mới |
| Nội dung | Claude viết, owner duyệt trước khi đăng |
| Mở nội dung | Mở **một phần** bài luyện không cần đăng nhập; phần còn lại giữ cho Khoá 0 |

## Trước khi code

- Next.js **16.2.3** khác với kiến thức cũ: đọc `node_modules/next/dist/docs/` về `sitemap`, `robots`, `generateMetadata`, `opengraph-image`, JSON-LD trước khi viết.
- Giá và trọng tâm marketing: `docs/marketing.md` (Khoá 0 là sản phẩm chủ lực) và `docs/khoa0-subscription.md`. Giá Khoá 0: 29.000đ / 1 tháng · 169.000đ / 6 tháng · 299.000đ / 12 tháng; người dùng miễn phí có 120 phút dùng thử trọn đời.
- Middleware ở `proxy.ts`: `/home` là trang công khai; `/` chuyển người chưa đăng nhập sang `/home`. Có host HQ/admin riêng (`HQ_HOST`, `SITE_MODE`): host này **không được index**.
- Deploy theo `AGENTS.md`: push thẳng `main`, sau đó kiểm tra bản live.

## Hiện trạng (14/12/2026)

- ✅ `app/layout.tsx` có `title` (template `%s | TOEIC Diary`), `description`, `keywords`, `robots: index`.
- ✅ `app/home/page.tsx` là server component, có 1 H1, các H2, mục tính năng, kết quả học viên và CTA.
- ❌ Chưa có `app/sitemap.ts` và `app/robots.ts`.
- ❌ Chưa có `metadataBase`, Open Graph, canonical, JSON-LD.
- ❌ `/home` không có metadata riêng; title chỉ là "TOEIC Diary".
- ❌ Hầu như toàn bộ bài luyện nằm sau màn đăng nhập.
- ❌ Chưa có blog hay trang đích nhắm theo từ khoá.

---

## Giai đoạn 1 — Nền tảng kỹ thuật (tuần 1–2)

- [ ] **Tên miền:** owner mua và báo tên. Add domain vào Vercel project, đặt làm primary, redirect 301 từ `*.vercel.app`.
- [ ] `metadataBase` trong `app/layout.tsx`, trỏ về tên miền chính (đọc từ env; tạm dùng vercel.app nếu chưa có).
- [ ] `app/robots.ts`: cho phép các trang công khai; chặn `/admin`, `/hq`, `/api`, `/auth`, `/dev`, `/journal`, các trang của teacher/student cần đăng nhập. Trên host HQ: `Disallow: /` toàn bộ.
- [ ] `app/sitemap.ts`: chỉ liệt kê URL công khai: `/home`, `/course/khoa-0`, các trang đích, các bài luyện mở công khai, bài blog. Sitemap phải sinh tự động từ data.
- [ ] Open Graph và Twitter card mặc định, kèm ảnh 1200×630 (`app/opengraph-image.*`).
- [ ] Canonical URL cho từng trang công khai.
- [ ] Các trang cần đăng nhập: đặt `robots: { index: false }`.
- [ ] **Search Console:** hướng dẫn owner xác minh tên miền (DNS TXT) rồi gửi `sitemap.xml`.
- [ ] Kiểm tra Lighthouse (SEO, Performance, mobile) cho `/home`; mục tiêu SEO ≥ 95.

**Xong khi:** `/robots.txt` và `/sitemap.xml` chạy trên bản live, sitemap đã gửi lên Search Console, và tìm "toeic diary" ra trang 1 (thường 1–2 tuần sau khi gửi).

## Giai đoạn 2 — Tối ưu trang `/home`

### Phần Google đọc

- [ ] **Title** (50–60 ký tự), ví dụ: `TOEIC Diary – Luyện nghe chép chính tả TOEIC online mỗi ngày`.
- [ ] **Meta description** (khoảng 150 ký tự), có lợi ích, giá và lời mời hành động. Ví dụ: `Luyện nghe TOEIC bằng chép chính tả với audio đề ETS, ngữ pháp và đọc hiểu Part 5–7. Dùng thử 120 phút miễn phí, Khoá 0 chỉ từ 25k/tháng.`
- [ ] **JSON-LD:** `Organization` (tên, logo, link Facebook), `Course` (Khoá 0, kèm `offers` theo 3 gói giá), `FAQPage` (khớp với mục FAQ hiển thị trên trang).
- [ ] Ảnh có `alt` mô tả bằng tiếng Việt.

### Phần người đọc thấy

- [ ] **H1** có từ khoá chính, ví dụ: "Luyện nghe & chép chính tả TOEIC mỗi ngày — tự học, không cần giáo viên".
- [ ] **Đoạn mở đầu** bằng tiếng Việt, chứa từ khoá trong khoảng 100 chữ đầu. Giảm tiếng Anh ("Dictation" → "Chép chính tả", "tracking" → "theo dõi tiến độ").
- [ ] **Các khối tính năng (H2):** mỗi khối nhắm một từ khoá phụ.
  - Luyện nghe TOEIC Part 1–4 (chép chính tả)
  - Ngữ pháp TOEIC Part 5–6
  - Đọc hiểu TOEIC Part 7
  - Đề ETS 2024 / 2026
- [ ] **Bảng giá Khoá 0:** 3 gói, theo `docs/marketing.md`.
- [ ] **FAQ** (5–8 câu, dùng `<details>` hoặc H3). Gợi ý:
  1. Tự luyện TOEIC online có hiệu quả không?
  2. Chép chính tả (dictation) giúp tăng điểm Listening thế nào?
  3. Mỗi ngày nên luyện bao lâu?
  4. TOEIC Diary có đề ETS 2026 không?
  5. Dùng thử miễn phí được những gì?
  6. Khoá 0 khác các khoá khác thế nào?
  7. Có dùng được trên điện thoại không?
- [ ] **Link nội bộ** tới trang đích, bài luyện công khai và blog; không chỉ link về `/auth/register`.
- [ ] Tổng nội dung khoảng 600–1.000 chữ.

**Xong khi:** Lighthouse SEO ≥ 95; [Rich Results Test](https://search.google.com/test/rich-results) nhận `FAQPage` và `Course` không lỗi; trang vẫn render ở server.

## Giai đoạn 3 — Mở bài luyện và làm trang đích (tháng 1–3)

- [ ] **Mở công khai** (không cần đăng nhập) khoảng 10 bài chép chính tả mẫu và 1 đề mẫu. Cuối mỗi bài có CTA sang Khoá 0. Cần sửa `proxy.ts` để cho phép các route này.
- [ ] **Trang đích** (mỗi trang một nhóm từ khoá, khoảng 800+ chữ, có bài mẫu nhúng và FAQ riêng):

| URL gợi ý | Từ khoá chính |
|---|---|
| `/luyen-nghe-toeic` | luyện nghe toeic, luyện nghe toeic online |
| `/chep-chinh-ta-toeic` | chép chính tả toeic, dictation toeic |
| `/toeic-part-1` … `/toeic-part-4` | toeic part N, mẹo part N |
| `/de-ets-2026` | đề ets 2026, giải đề ets 2026 |
| `/ngu-phap-toeic` | ngữ pháp toeic part 5 |

- [ ] **Blog** `/blog/[slug]`: 2–3 bài/tuần, Claude viết và owner duyệt. Ưu tiên từ khoá dài, ít cạnh tranh, ví dụ "cách nghe part 2 câu hỏi wh-" hay "từ vựng toeic part 3 chủ đề văn phòng". Mỗi bài có schema `Article`, link về trang đích liên quan và CTA Khoá 0.
- [ ] Bài mới tự vào sitemap.

## Giai đoạn 4 — Backlink và theo dõi (tháng 3+)

- [ ] Chia sẻ bài blog lên Facebook, các group TOEIC và YouTube, luôn kèm link.
- [ ] Xin backlink từ blog và trang giáo dục, đối tác.
- [ ] **Mỗi tháng** xem Search Console: tìm từ khoá đang ở hạng 8–20 rồi tối ưu thêm title, nội dung và link nội bộ cho trang đó.

## Bộ từ khoá

- **Thương hiệu:** toeic diary
- **Chính:** luyện nghe toeic, chép chính tả toeic, luyện thi toeic online, tự học toeic
- **Phụ:** toeic part 1–7, đề ets 2024, đề ets 2026, ngữ pháp toeic, từ vựng toeic, mẹo nghe toeic

## Kỳ vọng

- "toeic diary": trang 1 sau khoảng 1–2 tuần kể từ giai đoạn 1.
- Từ khoá chung: bắt đầu vào trang 1 sau khoảng 3–6 tháng nếu đăng nội dung đều. Google không đảm bảo thứ hạng.
