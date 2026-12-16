import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { ToastProvider } from "@/components/shared/Toast";
import { AppRuntime } from "@/components/shared/AppRuntime";
import { ServiceWorkerRegistrar } from "@/components/shared/ServiceWorkerRegistrar";
import { WordLookupProvider } from "@/components/shared/WordLookupProvider";
import { CourseUnlockCelebration } from "@/components/course/CourseUnlockCelebration";

// ── Fonts ──────────────────────────────────────
//
// Font nằm TRONG repo (`app/fonts/`), không gọi `next/font/google` nữa.
// Lý do: `next/font/google` tải font lúc BUILD, mà máy build của Vercel mất
// đường ra fonts.googleapis.com khoảng 29% số lần (đo 2026-11-15: 4 lỗi / 14
// lần deploy production trong 3 ngày), mỗi lần hỏng cả bản deploy.
//
// File do `scripts/vendor-fonts.py` sinh ra từ kho chính thức google/fonts
// (giấy phép OFL, kèm trong app/fonts/), đã cắt còn latin + latin-ext +
// vietnamese và nén woff2. MUỐN THÊM/ĐỔI WEIGHT thì sửa cả script đó lẫn danh
// sách dưới đây — lệch nhau là trình duyệt giả lập nét đậm/nghiêng.
//
// `preload` CHỈ bật cho Be Vietnam Pro. Mặc định `next/font/local` preload MỌI
// face đã khai báo, tức 26 file / 1.387 KB tải ngay ở mọi trang — kể cả Noto
// Serif (289 KB, chỉ khu admin) và Playpen Sans (557 KB, chỉ sổ học tập). Tắt
// preload bốn họ kia thì trang nào dùng mới tải, tiết kiệm 1.059 KB mỗi lượt
// vào trang; `display: "swap"` lo phần hiện tạm bằng font dự phòng.

const jetbrainsMono = localFont({
  src: [
    { path: "./fonts/JetBrainsMono-400.woff2", weight: "400", style: "normal" },
    { path: "./fonts/JetBrainsMono-500.woff2", weight: "500", style: "normal" },
  ],
  variable: "--font-jetbrains-mono",
  display: "swap",
  preload: false,
});

// ── Journal fonts (warm beige theme — matches STUDENT.html) ──────────────────
const lora = localFont({
  src: [
    { path: "./fonts/Lora-400.woff2", weight: "400", style: "normal" },
    { path: "./fonts/Lora-400-italic.woff2", weight: "400", style: "italic" },
    { path: "./fonts/Lora-600.woff2", weight: "600", style: "normal" },
    { path: "./fonts/Lora-600-italic.woff2", weight: "600", style: "italic" },
    { path: "./fonts/Lora-700.woff2", weight: "700", style: "normal" },
    { path: "./fonts/Lora-700-italic.woff2", weight: "700", style: "italic" },
  ],
  variable: "--font-lora",
  display: "swap",
  preload: false,
  adjustFontFallback: "Times New Roman",
});

const beVietnamPro = localFont({
  src: [
    { path: "./fonts/BeVietnamPro-300.woff2", weight: "300", style: "normal" },
    { path: "./fonts/BeVietnamPro-300-italic.woff2", weight: "300", style: "italic" },
    { path: "./fonts/BeVietnamPro-400.woff2", weight: "400", style: "normal" },
    { path: "./fonts/BeVietnamPro-400-italic.woff2", weight: "400", style: "italic" },
    { path: "./fonts/BeVietnamPro-500.woff2", weight: "500", style: "normal" },
    { path: "./fonts/BeVietnamPro-500-italic.woff2", weight: "500", style: "italic" },
    { path: "./fonts/BeVietnamPro-600.woff2", weight: "600", style: "normal" },
    { path: "./fonts/BeVietnamPro-600-italic.woff2", weight: "600", style: "italic" },
    { path: "./fonts/BeVietnamPro-700.woff2", weight: "700", style: "normal" },
    { path: "./fonts/BeVietnamPro-700-italic.woff2", weight: "700", style: "italic" },
  ],
  variable: "--font-be-vietnam",
  display: "swap",
});

// Chữ viết tay cho tiêu đề mục / nhãn tab / ghi chú bên lề trong sổ.
// Playpen Sans có dấu tiếng Việt đầy đủ (Caveat, Architects Daughter, Kalam
// đều thiếu).
const playpenSans = localFont({
  src: [
    { path: "./fonts/PlaypenSans-400.woff2", weight: "400", style: "normal" },
    { path: "./fonts/PlaypenSans-500.woff2", weight: "500", style: "normal" },
    { path: "./fonts/PlaypenSans-600.woff2", weight: "600", style: "normal" },
    { path: "./fonts/PlaypenSans-700.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-hand-face",
  display: "swap",
  preload: false,
});

// ── Admin "Silk & Alexandria" fonts ─────────────────────
const notoSerif = localFont({
  src: [
    { path: "./fonts/NotoSerif-400.woff2", weight: "400", style: "normal" },
    { path: "./fonts/NotoSerif-500.woff2", weight: "500", style: "normal" },
    { path: "./fonts/NotoSerif-600.woff2", weight: "600", style: "normal" },
    { path: "./fonts/NotoSerif-700.woff2", weight: "700", style: "normal" },
  ],
  variable: "--font-noto-serif",
  display: "swap",
  preload: false,
  adjustFontFallback: "Times New Roman",
});

// ── Metadata ──────────────────────────────────────
export const metadata: Metadata = {
  // Gốc cho canonical / Open Graph. Đặt NEXT_PUBLIC_SITE_URL khi đổi tên miền.
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://toeicdiary.com"),
  title: {
    default: "TOEIC Diary",
    template: "%s | TOEIC Diary",
  },
  description:
    "Luyện nghe chép chính tả TOEIC chuyên sâu — 3 levels, AI feedback, bộ đề EST 2026",
  keywords: ["TOEIC", "dictation", "luyện nghe", "EST 2026", "listening"],
  robots: { index: true, follow: true },
  manifest: "/manifest.json",
  icons: {
    // favicon.ico (48×48) tự gắn từ app/favicon.ico. Thêm PNG 192×192 (bội số 48px
    // như Google khuyến nghị) để logo cạnh kết quả tìm kiếm sắc nét.
    // Favicon là cuốn sổ không chữ (icon app V1 có chữ chỉ dùng trong manifest).
    // ?v= đổi URL để trình duyệt bỏ favicon cũ đã cache (/icon.svg cache tới 8 ngày).
    icon: [
      { url: "/icon.svg?v=2", type: "image/svg+xml" },
      { url: "/favicon-192.png?v=2", sizes: "192x192", type: "image/png" },
    ],
    apple: "/apple-icon.png",
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "TOEIC Diary",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="vi"
      suppressHydrationWarning
      // suppressHydrationWarning cần thiết vì theme script
      // sẽ add class "dark" trước khi React hydrate
    >
      <head>
        {/* Font icon Material Symbols: nạp trong components/shared/AppRuntime.tsx (chỉ trang trong app). */}
        {/* Theme init script — chạy TRƯỚC khi React render để tránh flash */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
              (function() {
                try {
                  var stored = localStorage.getItem('toeic-theme');
                  var parsed = stored ? JSON.parse(stored) : null;
                  var theme = parsed && parsed.state ? parsed.state.theme : null;
                  if (theme === 'dark' || (!theme && window.matchMedia('(prefers-color-scheme: dark)').matches)) {
                    document.documentElement.classList.add('dark');
                  }
                } catch (e) {}
              })();
            `,
          }}
        />
      </head>
      <body
        className={`${jetbrainsMono.variable} ${lora.variable} ${beVietnamPro.variable} ${notoSerif.variable} ${playpenSans.variable}`}
        suppressHydrationWarning
      >
        <ServiceWorkerRegistrar />
        <ToastProvider>
          <WordLookupProvider>
            {children}
          </WordLookupProvider>
          <CourseUnlockCelebration />
          <AppRuntime />
        </ToastProvider>
      </body>
    </html>
  );
}
