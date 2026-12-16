"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { LEGAL_PATHS } from "@/lib/legal/info";
import { LANDING_PATHS } from "@/lib/seo/landing-links";
import { SAMPLE_PATHS } from "@/lib/seo/dictation-samples";

// Firebase (Auth bridge + kết nối Realtime DB) nặng: SDK, iframe đăng nhập,
// websocket. Trang giới thiệu cho khách không cần nó, nên chỉ nạp ở các trang
// trong app — tách chunk riêng nhờ next/dynamic. Giúp điểm Performance trang home.
// Thẻ font icon cũng chỉ thêm ở đây (xem ICON_FONT_HREF).
const FirebaseBridgeProvider = dynamic(
  () => import("./FirebaseBridgeProvider").then((m) => m.FirebaseBridgeProvider),
  { ssr: false },
);
const ConnectionStatus = dynamic(
  () => import("./ConnectionStatus").then((m) => m.ConnectionStatus),
  { ssr: false },
);

// Font icon chỉ dùng trong app; trang giới thiệu không có icon nào. React tự đưa
// thẻ này lên <head> (nhờ `precedence`) và chờ nó tải xong khi chuyển trang.
const ICON_FONT_HREF =
  "https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:opsz,wght,FILL,GRAD@20..48,100..700,0..1,-50..200&display=block";

const MARKETING_PATHS = new Set<string>(["/", "/home", "/course", "/kiem-tra-trinh-do", ...LEGAL_PATHS, ...LANDING_PATHS, ...SAMPLE_PATHS]);

/** Đặt trong ToastProvider (ConnectionStatus dùng toast). */
export function AppRuntime() {
  const pathname = usePathname();
  if (MARKETING_PATHS.has(pathname)) return null;
  return (
    <>
      <link rel="stylesheet" href={ICON_FONT_HREF} precedence="default" />
      <FirebaseBridgeProvider />
      <ConnectionStatus />
    </>
  );
}
