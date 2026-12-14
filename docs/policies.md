# Các trang chính sách — TOEIC Diary

Tạo 4 trang công khai và đặt link ở footer. Mục đích:
- Đủ điều kiện pháp lý (Nghị định 13/2023 về bảo vệ dữ liệu cá nhân; quy định thương mại điện tử khi bán hàng online).
- Đáp ứng yêu cầu của Google OAuth, payOS và nền tảng quảng cáo Facebook/Google.
- Tăng độ tin cậy với Google (E-E-A-T).

> Bản nháp do Claude soạn, **không phải tư vấn pháp lý**. Owner duyệt nội dung; nếu doanh thu lớn, nhờ luật sư rà soát.

## Owner cần cung cấp trước khi viết

- [ ] Web đứng tên **cá nhân hay công ty**? Họ tên hoặc tên công ty, mã số thuế (nếu có), địa chỉ.
- [ ] Email liên hệ / hỗ trợ; link fanpage; số điện thoại (không bắt buộc).
- [ ] **Chính sách hoàn tiền:** có hoàn không, trong bao nhiêu ngày, điều kiện gì.
- [ ] Thời gian lưu dữ liệu sau khi xoá tài khoản (gợi ý: xoá trong 30 ngày).
- [ ] Ngày hiệu lực của chính sách.

Mục nào chưa có thông tin thì để `[CẦN ĐIỀN]` và báo owner. **Không tự bịa thông tin.**

## Dữ liệu và bên thứ ba (đã kiểm tra trong code, 12/2026)

| Dữ liệu | Bên xử lý | Ghi chú |
|---|---|---|
| Email, tên, mật khẩu (băm), mã học viên | Supabase | `profiles` |
| Đăng nhập Google: email, tên, ảnh đại diện | Google OAuth | `app/auth/login`, `app/auth/register` |
| Tiến độ học, kết quả bài làm, sổ từ vựng, nhật ký | Supabase, Firebase | |
| Bài Writing và bản ghi âm Speaking | Lưu trữ của web; chấm bởi Google Gemini (`@google/genai`) | Ghi âm qua `components/skills/exam/SpeakingRunner.tsx`. Cần nói rõ trong chính sách rằng bài làm được gửi cho AI để chấm |
| Đơn hàng: gói, mã đơn, trạng thái thanh toán | payOS (đối soát), Supabase | Web **không** lưu số thẻ / tài khoản ngân hàng |
| Hosting, log truy cập | Vercel | |
| Cài đặt và dữ liệu offline | localStorage trên trình duyệt | `lib/vocab/*` |

Trước khi viết, rà lại nhanh xem có thêm analytics hay dịch vụ email không (`package.json`, `lib/`).

## 4 trang cần làm

### 1. `/chinh-sach-bao-mat` — Chính sách bảo mật

1. Thông tin bên quản lý dữ liệu (theo thông tin owner cung cấp).
2. Dữ liệu thu thập (theo bảng trên).
3. Mục đích: cung cấp dịch vụ học, chấm bài bằng AI, theo dõi tiến độ, xử lý thanh toán, nhắc gia hạn.
4. Chia sẻ với bên thứ ba: Supabase, Firebase, Google (đăng nhập, Gemini), payOS, Vercel. **Không bán dữ liệu.**
5. Thời gian lưu trữ.
6. Quyền của người dùng: xem, sửa, xoá dữ liệu, rút lại sự đồng ý; cách gửi yêu cầu (qua email).
7. Cookie và localStorage.
8. Bảo mật: HTTPS, mật khẩu được băm, phân quyền truy cập.
9. Dữ liệu của trẻ em: người dưới 16 tuổi cần có sự đồng ý của phụ huynh.
10. Thay đổi chính sách và ngày hiệu lực.

### 2. `/dieu-khoan-su-dung` — Điều khoản sử dụng

1. Chấp nhận điều khoản khi đăng ký hoặc sử dụng web.
2. Tài khoản: mỗi người một tài khoản, không chia sẻ, tự bảo mật mật khẩu.
3. Quyền truy cập: 120 phút dùng thử; Khoá 0 theo gói; khi hết hạn vẫn xem được lịch sử nhưng không làm bài mới (theo `docs/khoa0-subscription.md`).
4. Bản quyền nội dung: không sao chép, tải xuống hay phát tán audio và đề.
5. Hành vi bị cấm: dùng công cụ tự động, khai thác lỗi, chia sẻ tài khoản.
6. Chấm bằng AI chỉ mang tính tham khảo; không đảm bảo điểm thi thật.
7. Giới hạn trách nhiệm; tạm ngưng hoặc chấm dứt tài khoản khi vi phạm.
8. Luật áp dụng: pháp luật Việt Nam. Liên hệ khi có tranh chấp.

### 3. `/thanh-toan-hoan-tien` — Thanh toán & hoàn tiền

1. Các gói và giá: lấy từ `lib/payment/khoa0-plans.ts` (**không viết cứng số tiền**, để tránh lệch khi đổi giá).
2. Cách thanh toán: chuyển khoản qua mã QR payOS, tự động kích hoạt sau khi thanh toán.
3. Gia hạn: thời gian mới cộng nối tiếp vào hạn hiện tại; nhắc trước 3 ngày; **không tự động trừ tiền**.
4. Hoàn tiền: theo quyết định của owner.
5. Xử lý sự cố: đã trả tiền nhưng chưa được kích hoạt thì liên hệ, kèm mã đơn.

### 4. `/gioi-thieu` — Giới thiệu & liên hệ

- Ai đứng sau TOEIC Diary, phương pháp học (chép chính tả), kết quả học viên.
- Email, fanpage, thời gian phản hồi.

## Kỹ thuật

- Next.js 16.2.3: đọc `node_modules/next/dist/docs/` trước khi code.
- Server component tĩnh; mỗi trang có `metadata` riêng (title, description, canonical).
- Mở công khai trong `proxy.ts`. Hiện chỉ `/home` được mở công khai; đăng nhập rồi vẫn xem được.
- Thêm 4 link vào `components/layout/Footer.tsx`, và kiểm tra footer có hiện trên `/home` không (nếu chưa thì thêm).
- Thêm câu "Bằng việc đăng ký, bạn đồng ý với Điều khoản sử dụng và Chính sách bảo mật" kèm link, ở `app/auth/register` và tại bước thanh toán Khoá 0.
- Đưa 4 URL vào sitemap (nếu đã có `app/sitemap.ts`).
- Sau khi deploy: nhắc owner dán link chính sách bảo mật và điều khoản vào **Google Cloud Console → OAuth consent screen**, và vào hồ sơ payOS nếu được yêu cầu.

## Xong khi

- [ ] 4 trang mở được khi chưa đăng nhập, trên bản live.
- [ ] Footer và trang đăng ký có link tới các trang này.
- [ ] Không còn `[CẦN ĐIỀN]`, hoặc owner đã biết những mục còn thiếu.
- [ ] Deploy theo `AGENTS.md` (push `main`), kiểm tra bản live.
