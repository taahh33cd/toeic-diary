# Đổi ngôn ngữ giao diện (VI/EN): thiết kế

Chốt với chủ web ngày 16/12/2026.

## Mục đích
Học viên người Việt muốn luyện trong môi trường tiếng Anh: bật EN để quen đọc và thao tác bằng tiếng Anh như khi đi thi. Bản tiếng Anh cần tự nhiên, gần ngôn ngữ đề TOEIC, và không được làm học viên hiểu sai.

## Đã chốt
- **Phạm vi dịch:** chỉ phần giao diện (nút, menu, tiêu đề, thông báo, nhãn số liệu). Đề bài, hướng dẫn, giải thích, mẹo và nội dung bài học giữ tiếng Việt.
- **Mặc định:** tiếng Việt. Thanh chuyển khu (AreaNav/AreaGrid) luôn tiếng Anh ở cả hai chế độ.
- **Ai dùng được:** mọi người, kể cả tài khoản miễn phí. Không khoá theo gói.
- **Cách viết:** hai thứ tiếng cạnh nhau trong code, `t("Tiếng Việt", "English")`, mở rộng từ helper đang có (`hooks/useLocale.tsx`). Không dùng thư viện i18n. Đã cân nhắc `next-intl` (mỗi câu một khoá, chữ nằm trong JSON) và từ điển theo khu; cả hai bị loại vì phải đặt khoá cho hơn 1.500 câu, và code khó đọc hơn.

## Phạm vi khu
- **Dịch:** Journal, Dictation (gồm Part Practice, Progress, `/test`, `/series`), Grammar, Reading, Subskills, Mock Tests, Roadmap.
- **Giữ tiếng Việt:** trang chủ, trang khoá học, thanh toán, chính sách, đăng nhập/đăng ký, khu giáo viên/admin (`/admin`, `/hq`), và chữ do giáo viên hoặc học viên tự viết (nhận xét, ghi chú, thông báo).

## Cách làm
- **Lưu lựa chọn:**
  - Cột `profiles.ui_locale` (`'vi' | 'en'`, rỗng = vi), kèm một cookie `ui_locale` cùng giá trị để server đọc nhanh, không phải truy vấn hồ sơ ở mọi trang.
  - API `PATCH /api/me/locale` ghi cả hai.
  - Sau khi đăng nhập (`/auth/post-login`), cookie được đặt lại theo hồ sơ, nên sang máy khác vẫn giữ lựa chọn.
- **Ra mắt từng khu:**
  - `lib/i18n/ready.ts` giữ danh sách `EN_READY: AreaId[]`.
  - `effectiveLocale(pref, areaId)` chỉ trả `'en'` khi khu nằm trong danh sách. Khu chưa xong thì luôn hiện tiếng Việt trọn vẹn.
- **Server:** `getLocale(areaId)` (đọc cookie rồi qua `effectiveLocale`) và `tFor(locale)` trả hàm `t(vi, en)` để dùng trong server component.
- **Client:**
  - `LocaleProvider` đổi sang nhận `locale` từ server (layout của từng khu truyền vào), bỏ phần đọc localStorage.
  - `useLocale()` giữ nguyên `{ locale, t }`, nên 130 câu đang có không phải sửa.
  - `setLocale` gọi API rồi `router.refresh()`.
- **Ngày giờ:** `toLocaleDateString("vi-VN")` đổi theo locale (`en-US` khi EN), qua một helper `fmtDate(d, locale)`.
- **Công tắc:**
  - Menu tài khoản có dòng "English interface" khi đang VI, và "Giao diện tiếng Việt" khi đang EN.
  - Trang Cài đặt có mục "Ngôn ngữ giao diện".
  - Bỏ `LanguageToggle` trên tab chương của Nhật ký.
- **Soát bản dịch:**
  - `scripts/i18n/export-pairs.ts` xuất mọi cặp `t("…","…")` ra `docs/i18n/pairs.csv` (file, dòng, vi, en) để chủ web duyệt một lần.
  - `scripts/i18n/check-untranslated.ts` báo chữ có dấu tiếng Việt nằm ngoài `t()` trong các file thuộc khu đã nằm trong `EN_READY`. Lệnh này chạy trong `npm test`, giúp khu đã ra mắt không bị lọt chữ tiếng Việt mới.

## Các đợt
1. **Đợt 1 (lần này):** toàn bộ phần nền (cột, cookie, API, công tắc, ra mắt từng khu, script soát), cộng **Journal** dịch xong và đưa vào `EN_READY`.
2. **Các đợt sau,** mỗi đợt một khu: Dictation → Mock Tests → Reading → Grammar → Subskills → Roadmap. Mỗi đợt xong thì xuất bảng để chủ web duyệt trước khi đưa khu đó vào `EN_READY`.

## Kiểm tra
- `node --test`: `effectiveLocale` (khu chưa xong luôn VI; cookie lạ coi là VI), `tFor`, `fmtDate`.
- `check-untranslated` cho các khu trong `EN_READY`.
- Chạy thật bằng tài khoản `TEST`: bật EN từ menu tài khoản, Journal chuyển sang tiếng Anh ngay từ server (không nháy tiếng Việt), các khu khác vẫn tiếng Việt, tải lại trang vẫn giữ EN, tắt về VI được.

## Để người làm tự quyết
- Câu chữ tiếng Anh cụ thể: viết tự nhiên, theo kiểu chữ của đề TOEIC và các app học quen thuộc. Chủ web duyệt qua bảng xuất ra.
- Cách chia nhỏ `check-untranslated`, vì chữ có dấu nằm trong dữ liệu bài học hoặc chuỗi gửi lên server là hợp lệ.
