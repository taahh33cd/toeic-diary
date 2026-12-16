# Logo TOEIC Diary — thiết kế

**Mục đích:** một thương hiệu duy nhất, "TOEIC Diary", thay cho tên "Anh Hiếu²" và ô "H²" đang dùng song song. Thương hiệu trông chuyên nghiệp và nhận ra ngay khi quảng bá Khoá 0.

**Bản đã chọn** (canvas: https://claude.ai/artifact/456LCckB9TUzoAf4oPJ7jN)
- **B1, không chữ:** cuốn sổ bìa kem, gáy cam đất `#C4622D`, viền espresso. Đường tiến bộ màu cam đi lên và vượt ra góc trên bên phải, kết thúc bằng mũi tên. Bản cỡ nhỏ (≤ 64px) bỏ dòng kẻ và có nét dày hơn.
- **V2, ngang:** sổ nằm ngang, trên bìa có "TOEIC" (Lora 700) và "*Diary*" (Lora 700 nghiêng, `#B05525`), mũi tên vượt ra khỏi bìa.
- **V3, huy hiệu vuông:** nền espresso `#2C1E0F`, biểu tượng B1, bên dưới là "TOEIC" (Be Vietnam Pro 700, giãn chữ) và "*Diary*" (Lora nghiêng, `#E8885C`).

**Mục tiêu:** đổi toàn bộ nhận diện trên web sang bộ logo này và xuất bộ file logo để dùng cho Facebook và in ấn.
**Không làm:** đổi bảng màu hay giao diện các trang. Đổi avatar "H²" của giáo viên ở `AdminTopBar`, vì đó là avatar người dùng, không phải logo.
**Coi là thất bại nếu:** favicon hoặc icon app bị nhoè hay sai; chữ trong logo hiện bằng font dự phòng xấu; còn sót chỗ hiện "Anh Hiếu²" ở nơi học viên nhìn thấy.

## Cách triển khai (đã chọn: thay toàn bộ)
- Thay toàn bộ (đã chọn): mọi nơi dùng nhận diện cũ đều đổi sang bộ logo mới.
- Chỉ thay phần người ngoài nhìn thấy: loại, vì thương hiệu sẽ vẫn mang hai tên.
- Chỉ xuất file: loại, vì website vẫn giữ "H²".

## Thay ở đâu
| Chỗ | Dùng |
|---|---|
| `public/icon.svg`, `icon-maskable.svg`, `icon-192.png`, `icon-512.png`, `app/favicon.ico`, iPhone icon PNG 180px mới (`app/layout.tsx` đang trỏ `apple` vào SVG) | B1 cỡ nhỏ trên ô espresso; bản maskable chừa vùng an toàn |
| `public/manifest.json`: `name`, `short_name` | "TOEIC Diary" |
| `app/layout.tsx` (`appleWebApp.title`), title template trong journal, roadmap, admin, onboarding | "TOEIC Diary" |
| `components/home/LandingHeader.tsx` | V2 |
| `components/shared/Brand.tsx` (journal, offline…) | không có `label`: V2; có `label` (vd "Lan's TOEIC Diary"): B1 kèm tên |
| `app/offline/page.tsx`, `components/shared/InstallBanner.tsx` | B1 và chữ "TOEIC Diary" |
| `components/admin/Sidebar.tsx`, `components/admin/HwExportModal.tsx` | B1 và chữ "TOEIC Diary" |
| `app/home/opengraph-image.tsx`, `components/journal/self/RecapImage.tsx` | thay ô "H²" bằng B1 (SVG inline) |
| `public/brand/` (mới) | B1, V2, V3 dạng SVG và PNG (V3 PNG 1024px làm ảnh đại diện) |

## Ràng buộc
- File SVG có chữ (V2, V3) phải đổi chữ thành đường vẽ (path), để hiện đúng ở mọi nơi mà không cần font. Trong React, dùng component SVG inline, chữ cũng ở dạng path.
- Một nguồn hình duy nhất là component `BrandMark` / `BrandLogo` trong `components/shared/`. Ảnh OG dùng chung dữ liệu path.
- Deploy theo `AGENTS.md`: kiểm tra xong thì push lên `main`, rồi kiểm tra bản live bằng tài khoản `TEST`.

## Phần để người làm tự quyết
Kích thước cụ thể trong từng header, công cụ đổi chữ thành path và xuất PNG/ICO.

## Cập nhật 2026-12-16: dùng logo có chữ ở mọi chỗ đủ lớn
- **Icon app** (192/512, maskable, iPhone 180): **V1**, tức sổ đứng có "TOEIC Diary" trên bìa, nằm trên ô espresso. Nguồn: `public/icon-app.svg`, `public/icon-maskable.svg`.
- **Favicon** (`favicon.ico`, `icon.svg`): vẫn là B1 không chữ, vì ở 16–48px chữ không đọc được.
- **Header các khu** (Nhật ký, Dictation/Practice/Test/Luyện đề/Tiến độ, Grammar, Reading, Subskills): `AreaBrand`, gồm **V2** cao 44px, vạch ngăn, rồi "tên khu · tên học viên". Bỏ kiểu "X's TOEIC … Diary".
- **Ảnh chia sẻ** (`app/opengraph-image.tsx`, `app/home/opengraph-image.tsx`) và **ảnh tổng kết tuần**: V2.
- File tải về: thêm `public/brand/toeic-diary-book.{svg,png}` (V1).
