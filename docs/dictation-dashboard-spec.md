# /dictation — dashboard nghe chép

Chốt với chủ web (05/12/2026, chỉnh lại cùng ngày):
- Đo: tiến độ + lỗi nghe.
- Màu: theo loại bài (level).
- Bố cục: trang rộng tối đa 1440px.
  - Từ 1024px trở lên: cột trái dính khi cuộn (Tiếp tục, Đã đạt theo Part/level, Hay nghe sai), cột phải là tab Part + lưới bài.
  - Màn hình nhỏ hơn: xếp chồng.
  - Không có ô "7 ngày qua" hay streak (đã có ở Nhật ký/Tiến độ).
  - Tên bài không bao giờ bị cắt.
- Quyền xem: tiến độ ai cũng xem được, phần "lỗi nghe" chỉ dành cho Khoá 0.

## Dữ liệu
- `user_progress` chỉ giữ **lần nộp cuối**. Học viên làm lại tới khi đạt ≥70, nên điểm ở đây không cho biết họ nghe sai gì.
- `dictation_attempts` (migration `prisma/manual-migrations/023`) ghi **mọi lần nộp**.
  - `mistakes = [{e, g}]`: chữ gõ sai ở **lần thử đầu** của từng chỗ trống (L1–2) hoặc từng từ (chép cả câu).
  - Thu ở client: `firstWrong` trong Level1/2, `firstOk/firstGiven` trong Level3.
  - Gửi qua `saveProgress({ attempt })`.
- Dashboard chỉ dùng `attempt_no = 1` trong 60 ngày gần nhất. Làm lại thì đã nhớ đáp án nên không tính.
- Cần ≥3 bài và ≥40 chỗ thì mới hiện thống kê lỗi.

## Phân loại lỗi (`lib/dictation/mistakes.ts`, phân loại lúc đọc)
- Số/ngày/giờ.
- Đuôi -s/-ed.
- Từ nhỏ bị nuốt.
- Bỏ trống.
- Gần đúng (lệch ≤1–2 chữ).
- Nghe nhầm sang từ khác.

Mỗi loại trỏ tới một subskill trong registry để chữa.

## Màu level (`--lvl-*`, `lib/dictation/levels.ts`)
Màu đi theo loại bài:

| Loại bài | Biến màu |
|---|---|
| Điền từ | `fill` |
| Nhiều chỗ trống | `more` |
| Chép cả câu | `full` |
| Tóm tắt AI | `summary` |

Part 1–2 có level 2 là chép cả câu, nên dùng cùng màu với L3 của Part 3–4.

## Chưa làm
- Trang `/practice/part-N` và trang bài vẫn theo giao diện cũ (còn emoji).
- Panel giáo viên cho lỗi nghe.
