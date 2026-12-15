import { ImageResponse } from "next/og";
import { loadOgFonts } from "@/components/journal/self/RecapImage";
import { BrandMark } from "@/components/shared/BrandLogo";

export const alt = "TOEIC Diary – Nhật ký luyện thi TOEIC online";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/**
 * Ảnh chia sẻ mặc định cho mọi trang không có ảnh riêng (/course, /kiem-tra-trinh-do,
 * 4 trang chính sách…). Trang home có ảnh riêng ở app/home/opengraph-image.tsx.
 */
export default async function Image() {
  const fonts = await loadOgFonts();
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "#3D2B1F", color: "#FFFDF6", padding: 72, fontFamily: "Be Vietnam Pro" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{ display: "flex" }}><BrandMark size={56} outline="#FFFDF6" /></div>
          <div style={{ display: "flex", fontFamily: "Lora", fontSize: 34, fontWeight: 700 }}>TOEIC Diary</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", fontFamily: "Lora", fontSize: 64, fontWeight: 700, lineHeight: 1.15, marginTop: 64 }}>
          <span>Nhật ký luyện đề TOEIC</span>
          <span style={{ color: "#E8885C" }}>biết rõ bạn yếu ở đâu</span>
        </div>
        <div style={{ display: "flex", fontSize: 30, color: "#E9DCCB", marginTop: 32 }}>Chép chính tả · Ngữ pháp · Đọc hiểu · Đề ETS</div>
        <div style={{ display: "flex", fontSize: 26, color: "#E9DCCB", marginTop: "auto" }}>toeicdiary.com · Dùng thử 120 phút miễn phí</div>
      </div>
    ),
    { ...size, fonts },
  );
}
