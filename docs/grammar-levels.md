# Mức Dễ / TB / Khó xếp tay

Thẻ có trong `scripts/grammar/manual-levels.mjs` (`MANUAL_LEVELS`) không dùng
bậc tự dò ở `tiers.mjs`. Test đi từ Dễ đến Khó, trong mỗi mức theo thứ tự nhóm
dưới đây. Nhãn câu trên web lấy thẳng từ mức.

Sửa mức một câu: chuyển id sang nhóm khác trong `manual-levels.mjs`, chạy
`node scripts/grammar/build-questions.mjs --write`. Thêm/bớt câu thì phải sửa
`testSizes` của thẻ trong `lib/grammar/topics.ts` cho khớp tổng (build báo lỗi
nếu lệch).

## Mệnh đề quan hệ

| Mức | Nhóm |
|---|---|
| Dễ | who/which/that **làm chủ ngữ** (chỉ phân biệt người/vật) · whom/which **làm tân ngữ** (sau chỗ trống là S + V) — hai nhóm trộn chung |
| TB | chia động từ trong MĐQH theo danh từ trước · **whose + N** · **where/when/why** · MĐQH **không xác định** (", which/who") · **rút gọn có dấu hiệu rõ** (V3 + by, V-ing + tân ngữ, starting at) |
| Khó | whoever/whichever/anyone · **giới từ + whom/which**, lượng từ + of whom/which · the way / those who / ", which" thay cả mệnh đề / lược đại từ · **rút gọn khó**: không có by, V-ing + giới từ/to, mệnh đề phân từ sau dấu phẩy hoặc đầu câu |

## Mệnh đề danh ngữ

| Mức | Nhóm |
|---|---|
| Dễ | that sau động từ tường thuật · what làm tân ngữ · when/how/where/why sau say/know/decide |
| TB | what đầu câu / what thay that (mệnh đề thiếu thành phần) · who làm chủ ngữ trong mệnh đề · trật tự từ câu hỏi gián tiếp · whether/if cơ bản · which + N / which of · giới từ + wh- quen |
| Khó | mệnh đề chủ ngữ mà đáp án là cả cụm (That…, How many…) · whether… or not / if or not · giới từ + mệnh đề (aware of where) · whoever và anyone/everyone · giả định (request that + V nguyên mẫu) / the fact that |
