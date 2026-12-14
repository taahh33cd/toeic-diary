import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal/LegalPage";
import { CONTACT, SITE_URL } from "@/lib/legal/info";
import { PLANS, PRODUCT_NAME, fmtVnd, fmtK, perMonth } from "@/lib/payment/khoa0-plans";

export const metadata: Metadata = {
  title: "Thanh toán & hoàn tiền",
  description:
    "Giá các gói Tự luyện của TOEIC Diary, cách thanh toán qua mã QR payOS, gia hạn, chính sách hoàn tiền và cách xử lý khi thanh toán gặp sự cố.",
  alternates: { canonical: `${SITE_URL}/thanh-toan-hoan-tien` },
};

export default function PaymentRefundPage() {
  return (
    <LegalPage title="Thanh toán & hoàn tiền">
      <h2>1. Các gói và giá</h2>
      <p>{PRODUCT_NAME} mở toàn bộ bài luyện trên web trong thời hạn của gói.</p>
      <table>
        <thead>
          <tr><th>Gói</th><th>Giá</th><th>Quy ra mỗi tháng</th></tr>
        </thead>
        <tbody>
          {PLANS.map((p) => (
            <tr key={p.months}>
              <td>{p.label}{p.recommended ? " (khuyên dùng)" : ""}</td>
              <td>{fmtVnd(p.price)}</td>
              <td>~{fmtK(perMonth(p))}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        Mua gói tại trang <Link href="/course/khoa-0">{PRODUCT_NAME}</Link> (cần đăng nhập).
      </p>

      <h2>2. Cách thanh toán</h2>
      <ul>
        <li>Chọn gói, web tạo một đơn hàng có mã riêng và mã QR chuyển khoản qua payOS.</li>
        <li>Quét mã QR bằng app ngân hàng: số tiền và nội dung chuyển khoản đã được điền sẵn. Giữ nguyên nội dung để hệ thống nhận đúng đơn.</li>
        <li>Gói được <strong>tự động kích hoạt</strong> vài giây sau khi tiền về, không cần chờ duyệt.</li>
        <li>
          Nếu cổng payOS tạm gián đoạn, web có thể hiện thông tin chuyển khoản thủ công; khi đó gói được kích hoạt sau
          khi quản trị viên xác nhận đã nhận tiền.
        </li>
        <li>Web không nhận và không lưu thông tin thẻ hay tài khoản ngân hàng của bạn.</li>
      </ul>

      <h2>3. Gia hạn</h2>
      <ul>
        <li>Mua thêm khi gói còn hạn: thời gian mới được <strong>cộng nối tiếp</strong> vào ngày hết hạn hiện tại, không mất ngày còn lại.</li>
        <li>Web nhắc gia hạn trước 3 ngày và vào ngày hết hạn.</li>
        <li><strong>Không tự động trừ tiền.</strong> Gói chỉ gia hạn khi bạn chủ động thanh toán đơn mới.</li>
        <li>Khi hết hạn, bạn vẫn xem được lịch sử và kết quả cũ, nhưng không làm bài mới cho tới khi gia hạn.</li>
        <li>Người đã mua gói trọn đời trước đây được giữ nguyên quyền trọn đời.</li>
      </ul>

      <h2>4. Hoàn tiền</h2>
      <p>
        Vì gói được kích hoạt và dùng được ngay sau khi thanh toán, <strong>chúng tôi không hoàn tiền</strong> sau khi
        gói đã kích hoạt, kể cả khi bạn không dùng hết thời hạn.
      </p>
      <p>Chúng tôi chỉ hoàn tiền khi có <strong>lỗi từ phía hệ thống</strong>, ví dụ:</p>
      <ul>
        <li>Bạn đã chuyển tiền nhưng gói không được kích hoạt và chúng tôi không khắc phục được.</li>
        <li>Bạn bị thu tiền hai lần cho cùng một đơn.</li>
        <li>Số tiền bị thu khác với giá của gói do lỗi hệ thống.</li>
      </ul>
      <p>
        Tiền được hoàn về đúng tài khoản đã chuyển, sau khi chúng tôi đối chiếu giao dịch. Gói gắn với đơn được hoàn
        tiền sẽ bị huỷ.
      </p>

      <h2>5. Thanh toán gặp sự cố</h2>
      <p>
        Nếu đã chuyển tiền mà sau vài phút gói vẫn chưa được kích hoạt, hãy liên hệ và gửi kèm{" "}
        <strong>mã đơn</strong> (nội dung chuyển khoản), email tài khoản và ảnh chụp giao dịch:
      </p>
      <ul>
        <li>Email: <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a></li>
        <li>Zalo: <a href={CONTACT.zaloUrl} target="_blank" rel="noopener noreferrer">{CONTACT.zalo}</a></li>
      </ul>
      <p>
        Xem thêm <Link href="/dieu-khoan-su-dung">Điều khoản sử dụng</Link> và{" "}
        <Link href="/chinh-sach-bao-mat">Chính sách bảo mật</Link>.
      </p>
    </LegalPage>
  );
}
