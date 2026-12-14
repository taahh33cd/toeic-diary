import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { fmtMinutes, type WeeklyRecap } from "@/lib/journal/self/recap";

export const RECAP_SIZE = { width: 1080, height: 1350 };

const FONT_DIR = join(process.cwd(), "assets/og-fonts");

/**
 * Font cho next/og: mỗi họ 2 tệp (latin + vietnamese), Satori tự lấy chữ có dấu.
 * Không dùng Playpen Sans: Satori chưa đọc được bảng GSUB (lookup type 7) của nó.
 */
export async function loadOgFonts() {
  const f = (file: string) => readFile(join(FONT_DIR, file));
  const d = await Promise.all([
    f("be-vietnam-pro-latin-400-normal.woff"), f("be-vietnam-pro-vietnamese-400-normal.woff"),
    f("be-vietnam-pro-latin-700-normal.woff"), f("be-vietnam-pro-vietnamese-700-normal.woff"),
    f("lora-latin-700-normal.woff"), f("lora-vietnamese-700-normal.woff"),
  ]);
  return [
    { name: "Be Vietnam Pro", data: d[0], weight: 400 as const, style: "normal" as const },
    { name: "Be Vietnam Pro", data: d[1], weight: 400 as const, style: "normal" as const },
    { name: "Be Vietnam Pro", data: d[2], weight: 700 as const, style: "normal" as const },
    { name: "Be Vietnam Pro", data: d[3], weight: 700 as const, style: "normal" as const },
    { name: "Lora", data: d[4], weight: 700 as const, style: "normal" as const },
    { name: "Lora", data: d[5], weight: 700 as const, style: "normal" as const },
  ];
}

/** Ảnh tổng kết tuần (Satori: chỉ flexbox, mọi khối nhiều con phải display:flex). */
export function RecapImage({ r, name, tiles, highlight }: { r: WeeklyRecap; name: string; tiles: { big: string; small: string }[]; highlight?: string }) {
  const maxMin = Math.max(30, ...r.days.map((d) => d.minutes));
  const diff = r.minutes - r.prevMinutes;
  return (

      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", background: "#3D2B1F", color: "#FFFDF6", padding: "80px 84px 72px", fontFamily: "Be Vietnam Pro" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
          <div style={{ display: "flex", fontFamily: "Lora", fontSize: 54, fontWeight: 700 }}>{name ? `Tuần ${r.weekNo} của ${name}` : `Tuần ${r.weekNo}`}</div>
          <div style={{ display: "flex", fontSize: 28, color: "#E9DCCB" }}>{r.label}</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", marginTop: 56 }}>
          <div style={{ display: "flex", fontFamily: "Lora", fontSize: 200, fontWeight: 700, lineHeight: 1 }}>{fmtMinutes(r.minutes)}</div>
          <div style={{ display: "flex", fontSize: 32, color: "#E9DCCB", marginTop: 16 }}>
            {`luyện TOEIC trong tuần${diff !== 0 && r.prevMinutes > 0 ? ` · ${diff > 0 ? "+" : "−"}${fmtMinutes(Math.abs(diff))} so với tuần trước` : ""}`}
          </div>
        </div>

        <div style={{ display: "flex", gap: 16, marginTop: 56, height: 190, alignItems: "flex-end" }}>
          {r.days.map((d) => (
            <div key={d.key} style={{ display: "flex", flexDirection: "column", alignItems: "center", flex: 1, gap: 12 }}>
              <div style={{ display: "flex", width: "100%", height: Math.max(14, (d.minutes / maxMin) * 140), borderRadius: 16, background: d.minutes > 0 ? "#E8885C" : "#5A4333" }} />
              <div style={{ display: "flex", fontSize: 26, color: "#E9DCCB" }}>{d.label}</div>
            </div>
          ))}
        </div>

        <div style={{ display: "flex", gap: 20, marginTop: 48 }}>
          {tiles.map((t) => (
            <div key={t.small} style={{ display: "flex", flexDirection: "column", flex: 1, background: "#4E3A2C", borderRadius: 24, padding: "26px 28px" }}>
              <div style={{ display: "flex", fontFamily: "Lora", fontSize: 64, fontWeight: 700 }}>{t.big}</div>
              <div style={{ display: "flex", fontSize: 26, color: "#E9DCCB" }}>{t.small}</div>
            </div>
          ))}
        </div>

        {highlight && (
          <div style={{ display: "flex", alignItems: "center", gap: 18, marginTop: 40, fontSize: 32 }}>
            <div style={{ display: "flex", width: 22, height: 22, borderRadius: 11, background: "#E8885C" }} />
            <div style={{ display: "flex" }}>{highlight}</div>
          </div>
        )}

        <div style={{ display: "flex", marginTop: "auto", justifyContent: "space-between", alignItems: "center", borderTop: "2px dashed #6E4E38", paddingTop: 30 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <div style={{ display: "flex", width: 60, height: 60, borderRadius: 16, background: "#C4622D", alignItems: "center", justifyContent: "center", fontFamily: "Lora", fontSize: 30, fontWeight: 700 }}>H²</div>
            <div style={{ display: "flex", fontFamily: "Lora", fontSize: 36, fontWeight: 700 }}>TOEIC Diary</div>
          </div>
          <div style={{ display: "flex", fontSize: 28, color: "#E9DCCB" }}>toeicdiary.com</div>
        </div>
      </div>
  );
}
