import type { Metadata } from "next";
import { DEFAULT_OG_IMAGES } from "@/lib/seo/og";
import { getCurrentUser } from "@/lib/supabase/server";
import { LandingHeader } from "@/components/home/LandingHeader";
import { Footer } from "@/components/layout/Footer";
import { QuickTest } from "@/components/quick-test/QuickTest";

const TITLE = "Kiểm tra trình độ TOEIC miễn phí 5 phút – TOEIC Diary";
const DESCRIPTION = "Làm 10 câu đề ETS (nghe và đọc, Part 1–7) để biết khoảng điểm TOEIC hiện tại và Part cần luyện nhất. Miễn phí, không cần đăng ký.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "/kiem-tra-trinh-do" },
  openGraph: { title: TITLE, description: DESCRIPTION, url: "/kiem-tra-trinh-do", siteName: "TOEIC Diary", locale: "vi_VN", type: "website", images: DEFAULT_OG_IMAGES },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: DEFAULT_OG_IMAGES },
};

const INK = "#3D2B1F";
const SEPIA = "#6B4C2A";
const BEIGE = "#F5EFE6";
const SERIF = "var(--font-display,'Lora',Georgia,serif)";

// Nội dung tĩnh để Google đọc được (bài test chỉ hiện ở trình duyệt). FAQ dùng
// chung cho phần hiển thị và JSON-LD FAQPage — Google yêu cầu khớp từng chữ.
const FAQ: { q: string; a: string }[] = [
  {
    q: "Bài kiểm tra trình độ TOEIC này có miễn phí không?",
    a: "Miễn phí hoàn toàn, không cần đăng ký hay đăng nhập. Bạn chỉ cần tạo tài khoản nếu muốn lưu kết quả vào nhật ký luyện thi.",
  },
  {
    q: "Điểm ước tính có chính xác không?",
    a: "Với 10 câu, kết quả là một khoảng điểm (khoảng ±75 điểm) để bạn định hướng, không thay thế bài thi thật. Muốn biết sát hơn, hãy làm một đề thi thử đủ 200 câu.",
  },
  {
    q: "Mất bao lâu để làm xong?",
    a: "Khoảng 5 phút. Phần nghe có audio, nên dùng tai nghe hoặc bật loa trước khi bắt đầu.",
  },
  {
    q: "Câu hỏi lấy từ đâu?",
    a: "Từ đề luyện ETS 2024, đúng định dạng 7 Part của bài thi TOEIC Listening & Reading hiện hành.",
  },
  {
    q: "Làm xong nên luyện tiếp thế nào?",
    a: "Kết quả chỉ ra Part bạn cần luyện nhất và gợi ý bài luyện phù hợp. Tạo tài khoản miễn phí để kết quả được ghi vào nhật ký và dùng thử 120 phút; sau đó Gói Tự luyện chỉ từ 25k/tháng.",
  },
];

const JSON_LD = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
};

/** Kiểm tra nhanh — công khai, không cần đăng nhập. */
export default async function QuickTestPage({ searchParams }: { searchParams: Promise<{ [k: string]: string | string[] | undefined }> }) {
  const user = await getCurrentUser();
  const { next } = await searchParams;
  // Chỉ cho quay về trong nhật ký, không nhận đường dẫn ngoài.
  const safeNext = typeof next === "string" && next.startsWith("/journal") ? next : "/journal";

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "#FFFDF6", color: INK }}>
      <LandingHeader isLoggedIn={!!user} />
      <main className="flex-1 w-full max-w-[720px] mx-auto px-4 py-10">
        <h1 className="text-center font-bold mb-2" style={{ fontFamily: "var(--font-display,'Lora',Georgia,serif)", fontSize: "clamp(28px, 5vw, 40px)" }}>
          Kiểm tra trình độ TOEIC
        </h1>
        <p className="text-center text-sm mb-8" style={{ color: SEPIA }}>10 câu đề ETS thật, chấm ngay, không cần đăng ký.</p>
        <QuickTest isLoggedIn={!!user} next={safeNext} />

        <section className="mt-14">
          <h2 className="font-bold mb-3" style={{ fontFamily: SERIF, fontSize: 24, color: INK }}>Bài kiểm tra trình độ TOEIC gồm những gì?</h2>
          <p className="leading-relaxed mb-3" style={{ color: SEPIA }}>
            10 câu lấy từ đề ETS thật, rải đủ 7 Part của bài thi TOEIC Listening &amp; Reading: 5 câu phần Nghe (Part 1–4, có audio) và 5 câu phần Đọc (Part 5–7). Làm xong, bạn biết ngay:
          </p>
          <ul className="list-disc leading-relaxed pl-6 m-0" style={{ color: SEPIA }}>
            <li>Khoảng điểm TOEIC ước tính hiện tại</li>
            <li>Số câu đúng ở phần Nghe và phần Đọc</li>
            <li>Part cần luyện nhất, kèm bài luyện gợi ý</li>
          </ul>
        </section>

        <section className="mt-12">
          <h2 className="font-bold mb-4" style={{ fontFamily: SERIF, fontSize: 24, color: INK }}>Câu hỏi thường gặp</h2>
          <div className="flex flex-col gap-2.5">
            {FAQ.map((f) => (
              <details key={f.q} className="rounded-[14px] px-5 py-4" style={{ background: BEIGE }}>
                <summary className="cursor-pointer"><h3 className="inline text-base m-0">{f.q}</h3></summary>
                <p className="mt-2.5 mb-0 leading-relaxed" style={{ color: SEPIA }}>{f.a}</p>
              </details>
            ))}
          </div>
        </section>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD).replace(/</g, "\\u003c") }} />
      </main>
      {/* Màu chữ mờ mặc định của theme quá nhạt trên nền kem (Lighthouse: tương phản 2.6) */}
      <div style={{ ["--text-muted" as string]: "#6B4C2A", ["--border" as string]: "#D9C9B8" }}>
        <Footer />
      </div>
    </div>
  );
}
