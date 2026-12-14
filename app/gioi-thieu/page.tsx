import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage, Fill } from "@/components/legal/LegalPage";
import { CONTACT, SITE_NAME, SITE_URL, TODO } from "@/lib/legal/info";

export const metadata: Metadata = {
  title: "Giới thiệu & liên hệ",
  description:
    "TOEIC Diary là web luyện nghe TOEIC bằng phương pháp chép chính tả, kèm ngữ pháp, đọc hiểu và luyện đề 4 kỹ năng. Thông tin liên hệ và hỗ trợ.",
  alternates: { canonical: `${SITE_URL}/gioi-thieu` },
};

export default function AboutPage() {
  return (
    <LegalPage title="Giới thiệu & liên hệ" showEffectiveDate={false}>
      <h2>{SITE_NAME} là gì?</h2>
      <p>
        {SITE_NAME} là web luyện thi TOEIC lấy <strong>chép chính tả (dictation)</strong> làm trọng tâm: bạn nghe
        audio TOEIC rồi tự gõ lại từng câu, web so từng từ và chỉ ra chỗ nghe sai. Cách học này buộc bạn nghe chủ động
        từng âm, từng từ nối, thay vì nghe lướt rồi đoán đáp án.
      </p>
      <p>Bên cạnh chép chính tả, web có:</p>
      <ul>
        <li>Luyện nghe Part 1–4 theo nhiều cấp độ.</li>
        <li>Ngữ pháp theo chủ đề, có ngân hàng câu sai để ôn lại.</li>
        <li>Đọc hiểu Part 7 và đề thi thử đầy đủ.</li>
        <li>Luyện Speaking và Writing, chấm bằng AI để tham khảo.</li>
        <li>Sổ học tập: từ vựng, nhật ký, tiến độ và chuỗi ngày học.</li>
      </ul>

      <h2>Ai đứng sau {SITE_NAME}?</h2>
      {/* Owner viết: người xây dựng và giảng dạy, kinh nghiệm, điểm TOEIC. */}
      <p>
        <Fill value={TODO} />
      </p>

      <h2>Kết quả học viên</h2>
      {/* Owner cung cấp số liệu/câu chuyện thật — không tự bịa. */}
      <p>
        <Fill value={TODO} />
      </p>

      <h2>Liên hệ</h2>
      <ul>
        <li>Email: <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a></li>
        <li>Zalo: <a href={CONTACT.zaloUrl} target="_blank" rel="noopener noreferrer">{CONTACT.zalo}</a></li>
        <li>Facebook: <a href={CONTACT.facebookUrl} target="_blank" rel="noopener noreferrer">{CONTACT.facebookUrl.replace("https://www.", "")}</a></li>
        <li>Thời gian phản hồi: <Fill value={CONTACT.responseTime} /></li>
      </ul>
      <p>
        Gặp sự cố thanh toán? Xem <Link href="/thanh-toan-hoan-tien">Thanh toán &amp; hoàn tiền</Link>.
      </p>
    </LegalPage>
  );
}
