import type { Metadata } from "next";
import { getCurrentUser } from "@/lib/supabase/server";
import { LandingHeader } from "@/components/home/LandingHeader";
import { Footer } from "@/components/layout/Footer";
import { QuickTest } from "@/components/quick-test/QuickTest";

export const metadata: Metadata = {
  title: { absolute: "Kiểm tra trình độ TOEIC miễn phí 5 phút – TOEIC Diary" },
  description: "Làm 10 câu đề ETS (nghe và đọc, Part 1–7) để biết khoảng điểm TOEIC hiện tại và Part cần luyện nhất. Miễn phí, không cần đăng ký.",
  alternates: { canonical: "/kiem-tra-trinh-do" },
};

/** Kiểm tra nhanh — công khai, không cần đăng nhập. */
export default async function QuickTestPage({ searchParams }: { searchParams: Promise<{ [k: string]: string | string[] | undefined }> }) {
  const user = await getCurrentUser();
  const { next } = await searchParams;
  // Chỉ cho quay về trong nhật ký, không nhận đường dẫn ngoài.
  const safeNext = typeof next === "string" && next.startsWith("/journal") ? next : "/journal";

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "#FFFDF6", color: "#3D2B1F" }}>
      <LandingHeader isLoggedIn={!!user} />
      <main className="flex-1 w-full max-w-[720px] mx-auto px-4 py-10">
        <h1 className="text-center font-bold mb-2" style={{ fontFamily: "var(--font-display,'Lora',Georgia,serif)", fontSize: "clamp(28px, 5vw, 40px)" }}>
          Kiểm tra trình độ TOEIC
        </h1>
        <p className="text-center text-sm mb-8" style={{ color: "#6B4C2A" }}>10 câu đề ETS thật, chấm ngay, không cần đăng ký.</p>
        <QuickTest isLoggedIn={!!user} next={safeNext} />
      </main>
      {/* Màu chữ mờ mặc định của theme quá nhạt trên nền kem (Lighthouse: tương phản 2.6) */}
      <div style={{ ["--text-muted" as string]: "#6B4C2A", ["--border" as string]: "#D9C9B8" }}>
        <Footer />
      </div>
    </div>
  );
}
