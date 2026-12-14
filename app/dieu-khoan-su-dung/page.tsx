import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal/LegalPage";
import { CONTACT, SITE_NAME, SITE_URL } from "@/lib/legal/info";
import { FREE_LIMIT_SECONDS } from "@/lib/access";
import { SELF_STUDY_AI_GRADES_PER_MONTH } from "@/lib/submissions/quota";
import { PRODUCT_NAME } from "@/lib/payment/khoa0-plans";

export const metadata: Metadata = {
  title: "Điều khoản sử dụng",
  description:
    "Điều khoản khi đăng ký và sử dụng TOEIC Diary: tài khoản, quyền truy cập, bản quyền nội dung, chấm bài bằng AI và giới hạn trách nhiệm.",
  alternates: { canonical: `${SITE_URL}/dieu-khoan-su-dung` },
};

const FREE_MINUTES = Math.round(FREE_LIMIT_SECONDS / 60);

export default function TermsPage() {
  return (
    <LegalPage
      title="Điều khoản sử dụng"
      intro={
        <>
          Vui lòng đọc kỹ các điều khoản dưới đây trước khi sử dụng {SITE_NAME} ({SITE_URL}). Khi đăng ký tài khoản
          hoặc sử dụng web, bạn đồng ý với các điều khoản này và với{" "}
          <Link href="/chinh-sach-bao-mat">Chính sách bảo mật</Link>.
        </>
      }
    >
      <h2>1. Chấp nhận điều khoản</h2>
      <p>
        Nếu không đồng ý với bất kỳ điều khoản nào, vui lòng không sử dụng web. Người dưới 16 tuổi cần có sự đồng ý
        của cha mẹ hoặc người giám hộ trước khi đăng ký.
      </p>

      <h2>2. Tài khoản</h2>
      <ul>
        <li>Mỗi người chỉ dùng một tài khoản và cung cấp thông tin đăng ký chính xác.</li>
        <li>Tài khoản là của riêng bạn: không chia sẻ, cho mượn hay bán lại tài khoản.</li>
        <li>
          Bạn tự bảo mật mật khẩu và chịu trách nhiệm về hoạt động trên tài khoản của mình. Nếu nghi ngờ tài khoản bị
          dùng trái phép, hãy báo ngay qua email <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>.
        </li>
      </ul>

      <h2>3. Quyền truy cập</h2>
      <ul>
        <li>
          <strong>Dùng thử:</strong> tài khoản miễn phí có {FREE_MINUTES} phút luyện tập (tính cộng dồn, dùng một lần,
          không làm mới).
        </li>
        <li>
          <strong>{PRODUCT_NAME}:</strong> mở toàn bộ bài luyện trong thời hạn của gói đã mua. Giá và cách thanh toán
          xem tại <Link href="/thanh-toan-hoan-tien">Thanh toán &amp; hoàn tiền</Link>.
        </li>
        <li>
          Chấm Writing và Speaking bằng AI trong {PRODUCT_NAME} giới hạn {SELF_STUDY_AI_GRADES_PER_MONTH} bài mỗi
          tháng.
        </li>
        <li>
          <strong>Khi gói hết hạn:</strong> bạn vẫn xem được lịch sử và kết quả cũ, nhưng không làm bài mới cho tới khi
          gia hạn.
        </li>
        <li>Học viên các khoá có giáo viên đồng hành được cấp quyền theo thoả thuận của từng khoá.</li>
      </ul>

      <h2>4. Bản quyền nội dung</h2>
      <p>
        Audio, đề thi và câu hỏi TOEIC thuộc bản quyền của ETS và các chủ sở hữu tương ứng; bài giảng, giao diện và
        tài liệu do {SITE_NAME} biên soạn thuộc về {SITE_NAME}. Nội dung chỉ dùng cho mục đích học tập cá nhân trên
        web. Bạn <strong>không được</strong> sao chép, tải xuống, ghi lại, chia sẻ hay phát tán audio, đề và nội dung
        của web dưới bất kỳ hình thức nào.
      </p>

      <h2>5. Hành vi bị cấm</h2>
      <ul>
        <li>Dùng bot, script hay công cụ tự động để truy cập, tải hoặc thu thập nội dung.</li>
        <li>Khai thác lỗi, tìm cách vượt qua giới hạn truy cập hay thanh toán, hoặc làm gián đoạn hệ thống.</li>
        <li>Chia sẻ tài khoản, hoặc dùng tài khoản của người khác.</li>
        <li>Tải lên nội dung vi phạm pháp luật, xúc phạm người khác hoặc vi phạm bản quyền.</li>
      </ul>

      <h2>6. Chấm bài bằng AI</h2>
      <p>
        Điểm và nhận xét do AI đưa ra chỉ mang tính <strong>tham khảo</strong> để bạn tự luyện. Kết quả này có thể
        sai và <strong>không bảo đảm</strong> điểm trong kỳ thi TOEIC thật. Bài làm của bạn được gửi cho dịch vụ AI để
        chấm, như mô tả trong <Link href="/chinh-sach-bao-mat">Chính sách bảo mật</Link>.
      </p>

      <h2>7. Giới hạn trách nhiệm</h2>
      <ul>
        <li>
          Web được cung cấp theo hiện trạng. Chúng tôi cố gắng giữ web hoạt động ổn định nhưng không bảo đảm web luôn
          liên tục hay không có lỗi; web có thể tạm dừng để bảo trì.
        </li>
        <li>
          Chúng tôi không chịu trách nhiệm về kết quả thi cụ thể của bạn, hoặc thiệt hại gián tiếp phát sinh từ việc sử
          dụng web, trong phạm vi pháp luật cho phép.
        </li>
        <li>
          Khi bạn vi phạm các điều khoản này, chúng tôi có thể cảnh báo, tạm ngưng hoặc chấm dứt tài khoản. Với vi phạm
          nghiêm trọng (như chia sẻ tài khoản hay phát tán nội dung), thời gian còn lại của gói không được hoàn tiền.
        </li>
      </ul>

      <h2>8. Thay đổi điều khoản</h2>
      <p>
        Chúng tôi có thể cập nhật điều khoản này và sẽ thông báo trên web khi có thay đổi quan trọng. Tiếp tục sử dụng
        web sau khi thay đổi có hiệu lực nghĩa là bạn đồng ý với điều khoản mới.
      </p>

      <h2>9. Luật áp dụng và giải quyết tranh chấp</h2>
      <p>
        Điều khoản này được điều chỉnh bởi pháp luật Việt Nam. Khi có tranh chấp, hai bên ưu tiên thương lượng; vui
        lòng liên hệ <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a> trước. Nếu không thương lượng được, tranh
        chấp được giải quyết tại cơ quan có thẩm quyền của Việt Nam.
      </p>
    </LegalPage>
  );
}
