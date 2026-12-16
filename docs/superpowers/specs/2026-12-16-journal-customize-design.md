# Tuỳ chỉnh nhật ký nâng cấp: thiết kế

Chốt với chủ web ngày 16/12/2026. Mockup tham khảo đã gửi trong cuộc trao đổi, gồm bảng Cài đặt bên trái và cuốn sổ xem trước bên phải.

## Mục đích
Học viên thấy cuốn nhật ký là "của mình" nên quay lại thường hơn. Đây cũng là một quyền lợi của Gói Tự luyện để kéo người dùng thử mua gói.

## Phạm vi
1. **Tên cuốn sổ:** tối đa 32 ký tự. Tên này thay toàn bộ phần chữ trên bìa, ví dụ `Sổ tay TOEIC của Mai` thay cho `Nhật ký · Mai`. Để trống thì hiện như cũ. Chỉ học viên thấy; giáo viên và admin vẫn dùng `displayName`.
2. **Màu:**
   - 18 bộ màu cũ cộng 8 bộ mới. Nhóm "Tối" gồm Nửa đêm, Trà xanh đêm, Mận chín. Nhóm "Đậm" gồm Cà phê, Matcha, Hoàng hôn, Mực tím, Than chì.
   - Tab "Tự phối màu": chọn 3 màu (bìa, nhấn, giấy), các biến màu còn lại tự tính ra. Có cảnh báo khi màu nhấn khó đọc.
3. **Kiểu giấy:** kẻ dòng (mặc định), ô ly, chấm bi, trơn.
4. **Chữ tiêu đề:** viết tay (mặc định, Playpen Sans), cổ điển (Lora), hiện đại (Be Vietnam Pro). Đổi bằng biến `--font-hand`, nên mọi chữ kiểu viết tay trong sổ đều đổi theo.
5. **Sửa lỗi:** màu nhấn trên bìa đang cố định cam `#FF7A3D` (`journal/layout.tsx`). Sửa thành biến `--accent-on-dark`, ăn theo bộ màu đang chọn.

Ngoài phạm vi: ảnh bìa, đổi chữ trên thanh điều hướng, đồng bộ giao diện sang các khu ngoài nhật ký.

## Quyền
- **Ai được tuỳ chỉnh:** những tài khoản thoả `isUsageExempt(profile)` (`lib/access.ts`), gồm admin, giáo viên, học viên có mã, học viên Khoá 1–3 và người còn hạn Gói Tự luyện.
- **Tài khoản không có quyền** (miễn phí, hoặc gói đã hết hạn): cuốn sổ hiện giao diện mặc định (bộ "Ấm áp", giấy kẻ dòng, chữ viết tay, tên mặc định). Áp dụng cho cả 18 bộ màu cũ. Dữ liệu đã lưu không bị xoá, gia hạn xong là hiện lại.
- **Trang Cài đặt với tài khoản không có quyền:**
  - Mọi lựa chọn hiện kèm 🔒 nhưng vẫn bấm được để xem trước trực tiếp trên trang.
  - Nút "Lưu" đổi thành "Mở Gói Tự luyện để dùng", dẫn tới `/course/khoa-0`.
  - Người có gói đã hết hạn thấy thêm dòng "Gia hạn để dùng lại giao diện của bạn".
- **Kiểm tra ở server:** trang nhật ký (`journal/layout.tsx`) chỉ áp tuỳ chỉnh khi có quyền. API lưu trả 403 khi không có quyền.

## Cách làm (đã chọn)
**Lưu trữ:** chọn phương án A, một cột `profiles.journal_prefs jsonb`. Phương án B (mỗi tuỳ chọn một cột) bị loại vì mỗi lần thêm tuỳ chọn phải thay đổi bảng.

```ts
type JournalPrefs = {
  v: 1;
  color: { kind: "preset"; id: string } | { kind: "custom"; header: string; accent: string; paper: string }; // #RRGGBB
  bookName?: string;                          // trim, ≤32 ký tự, không xuống dòng
  paper?: "lines" | "grid" | "dots" | "plain";
  font?: "hand" | "serif" | "sans";
};
```
- **Tương thích với dữ liệu cũ:** khi `journal_prefs` rỗng, đọc `journal_theme` cũ như một bộ màu có sẵn. Cột cũ giữ nguyên, không xoá.
- **Thay đổi cơ sở dữ liệu:** file `prisma/manual-migrations/032_journal_prefs.sql`, thêm `journalPrefs Json? @map("journal_prefs")` vào `schema.prisma`, áp lên Supabase trước khi deploy.
- **Logic thuần trong `lib/journal/prefs.ts`** (không phụ thuộc React):
  - `parsePrefs(raw)`: kiểm tra và làm sạch dữ liệu; giá trị lỗi thì về mặc định.
  - `effectivePrefs(stored, legacyTheme, canCustomize)`: chọn tuỳ chỉnh thực sự được áp.
  - `themeVars(prefs)`: trả về bộ biến CSS. Bộ màu cũ dùng bảng màu hiện có. Bộ mới và màu tự phối tính qua `deriveVars(header, accent, paper)`, giống mockup.
  - Danh sách bộ màu chuyển từ `ThemeProvider.tsx` sang `lib/journal/theme-presets.ts` để cả server lẫn client dùng chung.
- **API:** `PATCH /api/journal/prefs` nhận cả object `JournalPrefs`. Server kiểm tra quyền, chạy `parsePrefs`, rồi lưu. Bỏ `/api/journal/theme` và phần cache bằng localStorage trong `ThemeProvider`; cơ sở dữ liệu là nguồn duy nhất.
- **Hiển thị:**
  - `JournalThemeWrapper` nhận `initialPrefs` đã qua `effectivePrefs`. Nó gắn biến màu inline, cùng `data-journal-paper` và `--font-hand`.
  - CSS cho ô ly, chấm bi, trơn đặt dưới `.journal-paper[data-journal-paper=…]`.
  - Tên cuốn sổ truyền vào `AreaBrand`: có `bookName` thì `area = bookName` và bỏ `name`.
- **Trang Cài đặt:** `ThemePickerModal` được thay bằng phần "Giao diện" giống mockup, gồm tên sổ, 2 tab màu, kiểu giấy, chữ tiêu đề, nút Lưu và "Khôi phục mặc định".
  - Mọi thay đổi xem trước ngay trên toàn trang qua context.
  - Chỉ lưu khi bấm Lưu. Rời trang khi chưa lưu thì trở về tuỳ chỉnh đã lưu.

## Kiểm tra
- `node --test` cho `lib/journal/prefs.ts`: làm sạch dữ liệu lỗi, giới hạn tên, đọc `journal_theme` cũ, chặn khi không có quyền, tính đủ biến màu.
- Chạy thật bằng tài khoản `TEST` (có mã nên có quyền): đổi từng mục, Lưu, tải lại trang, kiểm tra trên cả máy tính lẫn điện thoại.
- Trạng thái không có quyền: kiểm tra bằng unit test của `effectivePrefs` và API trả 403.

## Để người làm tự quyết
- Mã màu cụ thể của 8 bộ mới (bắt đầu từ mockup).
- Ngưỡng cảnh báo tương phản (mockup dùng 2.2 giữa màu nhấn và màu giấy).
- Bố cục chi tiết trên điện thoại.
