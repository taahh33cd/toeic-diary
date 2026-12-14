import { ImageResponse } from "next/og";
import { loadOgFonts } from "@/components/journal/self/RecapImage";

export const alt = "TOEIC Diary – Nhật ký luyện thi TOEIC online mỗi ngày";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Ảnh chia sẻ Facebook/Zalo của trang home (docs/seo-home.md: 1200×630). */
export default async function Image() {
  const fonts = await loadOgFonts();
  const lines = ["Part 1: đúng 2/3 chỗ trống", "Lỗi: sót đuôi -ed (arranged)", "Từ mới vào sổ: fountain"];
  const dots = ["#3D2B1F", "#B5483A", "#2F7A55"];
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#3D2B1F", color: "#FFFDF6", padding: 72, fontFamily: "Be Vietnam Pro" }}>
        <div style={{ display: "flex", flexDirection: "column", flex: 1, paddingRight: 40 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div style={{ display: "flex", width: 56, height: 56, borderRadius: 14, background: "#C4622D", alignItems: "center", justifyContent: "center", fontFamily: "Lora", fontSize: 28, fontWeight: 700 }}>H²</div>
            <div style={{ display: "flex", fontFamily: "Lora", fontSize: 34, fontWeight: 700 }}>TOEIC Diary</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", fontFamily: "Lora", fontSize: 58, fontWeight: 700, lineHeight: 1.15, marginTop: 48 }}>
            <span>Nhật ký luyện thi TOEIC</span>
            <span style={{ color: "#E8885C" }}>biết rõ bạn yếu ở đâu</span>
          </div>
          <div style={{ display: "flex", fontSize: 28, color: "#E9DCCB", marginTop: 28 }}>Chép chính tả · Ngữ pháp · Đọc hiểu · Đề ETS</div>
          <div style={{ display: "flex", fontSize: 26, color: "#E9DCCB", marginTop: "auto" }}>toeicdiary.com · Dùng thử 120 phút miễn phí</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", width: 380, background: "#FFFDF6", color: "#3D2B1F", borderRadius: "8px 24px 24px 8px", padding: "32px 30px", boxShadow: "-14px 0 0 #C4622D", alignSelf: "center" }}>
          <div style={{ display: "flex", fontFamily: "Lora", fontSize: 30, fontWeight: 700, marginBottom: 18 }}>Trang hôm nay</div>
          {lines.map((l, i) => (
            <div key={l} style={{ display: "flex", alignItems: "center", gap: 12, fontSize: 22, padding: "10px 0", borderBottom: "1px solid #EFE4D6", color: dots[i] }}>
              <div style={{ display: "flex", width: 10, height: 10, borderRadius: 5, background: dots[i] }} />
              <div style={{ display: "flex" }}>{l}</div>
            </div>
          ))}
          <div style={{ display: "flex", marginTop: 20, fontSize: 20, color: "#6B4C2A" }}>Mục tiêu 750 · chuỗi 12 ngày</div>
        </div>
      </div>
    ),
    { ...size, fonts },
  );
}
