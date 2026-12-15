Font TTF cho ảnh tạo bằng `next/og` (ImageResponse không đọc được woff2 trong
`app/fonts/`). Mỗi tệp gộp 2 subset latin + vietnamese của @fontsource bằng
fontTools — để 2 tệp riêng thì Satori không ghép được chữ có dấu nằm ở hai
tệp trong cùng một từ ("đâu" = đ ở tệp vietnamese, âu ở tệp latin).
Không có Playpen Sans: Satori báo lỗi `lookupType: 7` với font này.
Bản quyền OFL: xem `app/fonts/OFL-*.txt`.
