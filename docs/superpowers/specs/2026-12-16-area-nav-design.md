# Thanh chuyển khu dùng chung: thiết kế

Trạng thái: đã code xong 16/12/2026 (AreaNav, AreaGrid, lib/nav/areas.ts).

Chốt với chủ web ngày 16/12/2026. Mockup: kiểu A (gạch chân), menu điện thoại dạng lưới.

## Mục đích
Mọi khu hiện cùng một thanh chuyển khu, với cùng tên và cùng icon. Học viên luôn biết mình đang ở khu nào. Hiện tại có 6 danh sách link viết riêng, mỗi cái lệch nhau một chút (emoji ở chỗ này, icon ở chỗ kia; "Grammar" ở chỗ này, "Ngữ pháp" ở chỗ kia).

## Phạm vi
- Chỉ đổi phần link chuyển khu trong 5 header: Nhật ký (`app/(student)/journal/layout.tsx` và `components/journal/MobileNav.tsx`), header dùng chung (`components/layout/Header.tsx`, dùng cho Dictation, Mock Tests, `/practice`, `/progress`, `/test`, `/series`, `/roadmap`), `GrammarShell`, `ReadingBannerAndNav`, `SubskillsHeader`.
- Giữ nguyên: màu từng khu, logo, các tab riêng trong khu (Tổng quan, Câu sai…), chuông thông báo, nút sáng/tối, menu tài khoản.
- Ngoài phạm vi:
  - Gộp các header thành một (đã chọn A, không chọn B).
  - Đổi ngôn ngữ toàn web (việc riêng, làm sau).
  - Tên trên tab trình duyệt.
  - Các tab riêng trong khu (vẫn tiếng Việt).

## Danh sách khu (một file: `lib/nav/areas.ts`)
| id | href | en | vi | mô tả (en) | icon (lucide) |
|---|---|---|---|---|---|
| journal | /journal | Journal | Nhật ký | Your study log | NotebookPen |
| dictation | /dictation | Dictation | Nghe chép | Listen & type | Headphones |
| grammar | /grammar | Grammar | Ngữ pháp | Rules & drills | GraduationCap |
| reading | /reading-practice | Reading | Đọc hiểu | Passages & questions | BookOpen |
| subskills | /subskills | Subskills | Bổ trợ | Fix one weak spot at a time | Puzzle |
| tests | /skills | Mock Tests | Luyện đề | Full 4-skill exam practice | ClipboardList |
| admin | /admin | Admin | Quản lý | Teachers & admins only | Settings (chỉ role teacher/admin) |

- Mỗi mục lưu sẵn tên và mô tả tiếng Việt để sau này nối với tính năng đổi ngôn ngữ. Hiện tại luôn hiện tiếng Anh.
- **Khu đang đứng:** dùng `activeArea(pathname)`. Mục được tính là đang đứng khi đường dẫn bằng `href` hoặc bắt đầu bằng `href/`. Riêng Dictation còn tính cả `/test` và `/series`. Các trang không thuộc khu nào (`/practice`, `/progress`, `/roadmap`) thì không có mục nào sáng.

## Giao diện
- **`AreaNav` (từ 1024px trở lên):** hàng link icon + chữ; khu đang đứng có chữ sáng và gạch chân 2px màu nhấn. Từ 1024 đến 1279px chỉ hiện icon, rê chuột thì hiện tên (`title`, `aria-label`). Khu đang đứng gắn `aria-current="page"`.
- **`AreaGrid` (dưới 1024px):** bảng lưới 2 cột, mỗi ô có icon, tên và mô tả; khu đang đứng có viền màu nhấn. Mỗi header đặt `AreaGrid` vào menu ☰ sẵn có của mình, thay cho danh sách link cũ. Các tab riêng trong khu (nếu có) giữ ở đầu menu.
- **Màu:** mỗi header truyền `colors={{ fg, dim, accent }}` theo màu của khu (ví dụ Grammar: chữ vàng `#FFD66B`). Nhật ký dùng biến theme (`--accent-on-dark`), nên đổi theo bộ màu học viên chọn.
- **Nút ☰ phải hiện ở mọi độ rộng dưới 1024px trong cả 5 header.** Grammar, Reading, Subskills đang ẩn nút này từ 768px; khoảng 768 đến 1023px của 3 khu này sẽ không còn chỗ nào để chuyển khu nếu không sửa.
- **Mục Admin:** hiện ở những header biết role của người dùng. Hiện chỉ Nhật ký có sẵn role. Các header khác không hiện mục Admin (giống hiện nay).

## Đổi tên kèm theo
- Tên khu cạnh logo:
  - Nhật ký: "Nhật ký" → "Journal". Tên cuốn sổ do học viên đặt vẫn được ưu tiên.
  - Header dùng chung: "Luyện đề" → "Mock Tests", "Luyện tập theo Part" → "Part Practice", "Tiến độ" → "Progress" (`components/layout/header-zones.ts`).
- Header dùng chung bỏ link Tiến độ và nút Home trên thanh. Tiến độ vẫn vào được từ menu tài khoản; logo vẫn dẫn về trang chủ của khu.

## Kiểm tra
- `node --test` cho `activeArea`: từng href, `/test/x` → dictation, `/practice` → null, `/grammarx` → null.
- Chạy thật bằng tài khoản `TEST` ở 1280, 1100 và 390px trên các khu Journal, Dictation, Grammar, Reading, Subskills, Mock Tests: mục đang đứng sáng đúng, bấm chuyển khu được, menu lưới mở và đóng được.

## Để người làm tự quyết
- Cỡ icon và khoảng cách cụ thể (theo mockup).
- Cách mỗi header nối `AreaGrid` vào menu sẵn có của mình.

## Bổ sung đã duyệt (16/12)
1. Dictation có tab riêng: Overview (`/dictation`, `/test`, `/series`) · Part Practice (`/practice`) · Progress (`/progress`). Mục Dictation trên thanh sáng ở cả các trang này. Thanh của Roadmap đổi tên khu thành "Roadmap".
2. Menu tài khoản (`UserAvatarMenu`) chỉ còn: Từ vựng đã lưu, Cài đặt, Đăng xuất. Header dùng chung bỏ bản menu tự viết, dùng chung `UserAvatarMenu`.
3. Nhật ký có thêm menu tài khoản (có Đăng xuất) trên bìa sổ. Bìa ghi đè màu chữ thành trắng, nên menu lấy lại màu giấy qua các biến `--sheet-*`.
4. Gỡ trang `/dev/firebase-test`.
