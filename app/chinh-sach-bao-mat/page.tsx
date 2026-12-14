import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, Fill } from "@/components/legal/LegalPage";
import { CONTACT, DELETE_WITHIN_DAYS, OWNER, SITE_NAME, SITE_URL } from "@/lib/legal/info";

export const metadata: Metadata = {
  title: "Chính sách bảo mật",
  description:
    "TOEIC Diary thu thập dữ liệu gì, dùng vào việc gì, chia sẻ với ai và quyền của bạn với dữ liệu cá nhân theo Nghị định 13/2023/NĐ-CP.",
  alternates: { canonical: `${SITE_URL}/chinh-sach-bao-mat` },
};

export default function PrivacyPolicyPage() {
  return (
    <LegalPage
      title="Chính sách bảo mật"
      intro={
        <>
          Chính sách này giải thích {SITE_NAME} ({SITE_URL}) thu thập, sử dụng, lưu trữ và bảo vệ dữ liệu cá nhân của
          bạn như thế nào, theo Nghị định 13/2023/NĐ-CP về bảo vệ dữ liệu cá nhân. Khi đăng ký hoặc sử dụng web, bạn
          đồng ý cho chúng tôi xử lý dữ liệu theo chính sách này.
        </>
      }
    >
      <h2>1. Bên kiểm soát và xử lý dữ liệu</h2>
      <ul>
        <li>Đứng tên: <Fill value={OWNER.type} /> — <Fill value={OWNER.name} /></li>
        <li>Mã số thuế: <Fill value={OWNER.taxCode} /></li>
        <li>Địa chỉ: <Fill value={OWNER.address} /></li>
        <li>Email liên hệ về dữ liệu cá nhân: <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a></li>
      </ul>

      <h2>2. Dữ liệu chúng tôi thu thập</h2>
      <table>
        <thead>
          <tr><th>Loại dữ liệu</th><th>Ví dụ</th></tr>
        </thead>
        <tbody>
          <tr>
            <td>Thông tin tài khoản</td>
            <td>Email, tên hiển thị, mật khẩu (chỉ lưu dạng đã băm), mã học viên nếu có.</td>
          </tr>
          <tr>
            <td>Đăng nhập bằng Google</td>
            <td>Email, tên và ảnh đại diện mà Google chia sẻ khi bạn chọn đăng nhập bằng Google.</td>
          </tr>
          <tr>
            <td>Dữ liệu học tập</td>
            <td>Tiến độ học, kết quả bài làm, thời gian luyện tập, sổ từ vựng, nhật ký và ghi chú.</td>
          </tr>
          <tr>
            <td>Bài Writing và Speaking</td>
            <td>Bài viết bạn nộp và bản ghi âm giọng nói khi làm bài Speaking hoặc luyện phát âm.</td>
          </tr>
          <tr>
            <td>Đơn hàng</td>
            <td>
              Gói đã mua, mã đơn, số tiền, trạng thái thanh toán, hạn sử dụng. Chúng tôi <strong>không</strong> lưu số
              thẻ hay số tài khoản ngân hàng của bạn.
            </td>
          </tr>
          <tr>
            <td>Thông báo</td>
            <td>Thông tin đăng ký nhận thông báo đẩy của trình duyệt, nếu bạn bật thông báo.</td>
          </tr>
          <tr>
            <td>Dữ liệu kỹ thuật</td>
            <td>Địa chỉ IP, loại trình duyệt, thời điểm truy cập trong log của máy chủ.</td>
          </tr>
        </tbody>
      </table>

      <h2>3. Mục đích sử dụng</h2>
      <ul>
        <li>Tạo và quản lý tài khoản, cho phép bạn đăng nhập.</li>
        <li>Cung cấp bài học, lưu và hiển thị tiến độ, lịch sử làm bài.</li>
        <li>Chấm bài Writing và Speaking bằng AI, chấm phát âm và nhận dạng giọng nói.</li>
        <li>Xử lý thanh toán, kích hoạt và gia hạn gói học, nhắc trước khi gói hết hạn.</li>
        <li>Gửi thông báo liên quan đến việc học (nếu bạn bật thông báo).</li>
        <li>Giới hạn lượt dùng tính năng AI để chống lạm dụng, bảo đảm web chạy ổn định và an toàn.</li>
        <li>Hỗ trợ khi bạn liên hệ.</li>
      </ul>
      <p>Chúng tôi không dùng dữ liệu của bạn cho quảng cáo nhắm mục tiêu và <strong>không bán dữ liệu cá nhân</strong>.</p>

      <h2>4. Chia sẻ với bên thứ ba</h2>
      <p>
        Để vận hành web, một phần dữ liệu được xử lý bởi các nhà cung cấp dịch vụ dưới đây. Họ chỉ được dùng dữ liệu để
        cung cấp dịch vụ cho chúng tôi. Máy chủ của các bên này có thể đặt ngoài Việt Nam.
      </p>
      <table>
        <thead>
          <tr><th>Bên xử lý</th><th>Dữ liệu và mục đích</th></tr>
        </thead>
        <tbody>
          <tr><td>Supabase</td><td>Cơ sở dữ liệu và đăng nhập: tài khoản, dữ liệu học tập, đơn hàng.</td></tr>
          <tr><td>Google Firebase</td><td>Đồng bộ một phần dữ liệu học tập và gửi thông báo.</td></tr>
          <tr><td>Google (Đăng nhập Google)</td><td>Xác thực khi bạn chọn đăng nhập bằng Google.</td></tr>
          <tr>
            <td>Google Gemini (AI)</td>
            <td>
              <strong>Bài Writing, bản ghi âm Speaking</strong> và nội dung bạn gửi cho tính năng AI (ví dụ từ cần tra)
              được gửi cho Google Gemini để chấm điểm, nhận xét và giải thích.
            </td>
          </tr>
          <tr><td>Microsoft Azure Speech</td><td>Bản ghi âm được gửi để nhận dạng giọng nói và chấm phát âm.</td></tr>
          <tr><td>Cloudinary</td><td>Lưu trữ file ghi âm Speaking và hình ảnh bạn tải lên.</td></tr>
          <tr><td>payOS</td><td>Tạo mã QR thanh toán và đối soát giao dịch: mã đơn, số tiền, trạng thái.</td></tr>
          <tr><td>Upstash</td><td>Đếm lượt dùng tính năng AI theo tài khoản để giới hạn lạm dụng.</td></tr>
          <tr><td>Vercel</td><td>Lưu trữ web (hosting) và log truy cập.</td></tr>
        </tbody>
      </table>
      <p>
        Ngoài ra, chúng tôi chỉ cung cấp dữ liệu cho cơ quan nhà nước có thẩm quyền khi pháp luật yêu cầu.
      </p>

      <h2>5. Thời gian lưu trữ</h2>
      <ul>
        <li>Dữ liệu tài khoản và học tập được lưu trong thời gian tài khoản còn hoạt động.</li>
        <li>
          Khi bạn yêu cầu xoá tài khoản, dữ liệu cá nhân và dữ liệu học tập sẽ được xoá hẳn trong vòng{" "}
          {DELETE_WITHIN_DAYS} ngày.
        </li>
        <li>
          Thông tin đơn hàng có thể được giữ lâu hơn trong phạm vi pháp luật về kế toán, thuế yêu cầu.
        </li>
      </ul>

      <h2>6. Quyền của bạn</h2>
      <p>Theo Nghị định 13/2023/NĐ-CP, bạn có quyền:</p>
      <ul>
        <li>Được biết về việc xử lý dữ liệu và xem dữ liệu của mình.</li>
        <li>Yêu cầu sửa dữ liệu sai.</li>
        <li>Yêu cầu xoá dữ liệu hoặc xoá tài khoản.</li>
        <li>Rút lại sự đồng ý, yêu cầu hạn chế xử lý hoặc phản đối việc xử lý dữ liệu.</li>
        <li>Yêu cầu nhận bản sao dữ liệu của mình.</li>
        <li>Khiếu nại, tố cáo theo quy định pháp luật.</li>
      </ul>
      <p>
        Để thực hiện các quyền này, gửi email tới <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a> từ email
        đăng ký tài khoản, nêu rõ yêu cầu. Việc rút lại sự đồng ý có thể khiến một số tính năng (ví dụ chấm bài bằng AI)
        không dùng được nữa.
      </p>

      <h2>7. Cookie và bộ nhớ trình duyệt</h2>
      <ul>
        <li>
          <strong>Cookie đăng nhập:</strong> cần thiết để giữ bạn ở trạng thái đăng nhập. Web không dùng cookie quảng
          cáo.
        </li>
        <li>
          <strong>localStorage:</strong> lưu cài đặt (ví dụ giao diện sáng/tối), ghi chú nháp và dữ liệu dùng khi mất
          mạng ngay trên trình duyệt của bạn. Bạn có thể xoá bằng cách xoá dữ liệu trang web trong cài đặt trình
          duyệt.
        </li>
      </ul>

      <h2>8. Bảo mật</h2>
      <ul>
        <li>Toàn bộ kết nối được mã hoá bằng HTTPS.</li>
        <li>Mật khẩu chỉ được lưu dưới dạng đã băm; chúng tôi không xem được mật khẩu của bạn.</li>
        <li>Quyền truy cập dữ liệu được phân theo tài khoản và vai trò (học viên, giáo viên, quản trị).</li>
        <li>Thanh toán đi qua payOS; web không nhận và không lưu thông tin thẻ hay tài khoản ngân hàng.</li>
      </ul>
      <p>
        Không có hệ thống nào an toàn tuyệt đối. Nếu xảy ra sự cố lộ lọt dữ liệu, chúng tôi sẽ thông báo cho người dùng
        bị ảnh hưởng và cơ quan có thẩm quyền theo quy định.
      </p>

      <h2>9. Dữ liệu của trẻ em</h2>
      <p>
        Người dưới 16 tuổi cần có sự đồng ý của cha mẹ hoặc người giám hộ trước khi đăng ký và sử dụng web. Nếu phát
        hiện tài khoản của trẻ em chưa có sự đồng ý này, chúng tôi có thể tạm khoá tài khoản và xoá dữ liệu liên quan.
      </p>

      <h2>10. Thay đổi chính sách</h2>
      <p>
        Chúng tôi có thể cập nhật chính sách này. Khi có thay đổi quan trọng, chúng tôi sẽ thông báo trên web. Ngày
        hiệu lực ở đầu trang cho biết phiên bản đang áp dụng.
      </p>
      <p>
        Xem thêm: <Link href="/dieu-khoan-su-dung">Điều khoản sử dụng</Link>.
      </p>
    </LegalPage>
  );
}
