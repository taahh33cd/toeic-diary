"use client";

import { useState } from "react";

const INK = "#3D2B1F", SEPIA = "#6B4C2A", BORDER = "#D9C9B8", CREAM = "#FFFDF6", BEIGE = "#F5EFE6";
const GOOD = "#2F7A55", BAD = "#A33A2A", TERRA = "#B4531F";
const TABS = ["Hôm nay", "Nhật ký lỗi", "Lịch & biểu đồ", "Thành tựu"] as const;

/** Số liệu minh hoạ — ghi rõ "Ví dụ" trên khung, không phải số của ai. */
const MISTAKES = [
  { label: "Sót đuôi -s, -ed", w: 78, trend: "▼ 40%", good: true, fix: "Luyện IPA" },
  { label: "Từ nhỏ bị nuốt", w: 64, trend: "▼ 12%", good: true, fix: "Nghe theo cụm" },
  { label: "Số, ngày, giờ", w: 46, trend: "▲ 8%", good: false, fix: "Part 3 chuyên đề" },
  { label: "Ngữ pháp · thì", w: 30, trend: "▲ 3%", good: false, fix: "Part 5 · thì" },
];
const HEAT = Array.from({ length: 182 }, (_, c) => {
  const v = (c * 37 + (c % 7) * 11) % 10;
  return c < 40 ? (v > 6 ? 1 : 0) : v > 7 ? 3 : v > 4 ? 2 : v > 1 ? 1 : 0;
});
const HEAT_COLOR = ["#EFE4D6", "#F3C7A8", "#E8885C", TERRA];
const SCORES = [480, 490, 505, 500, 530, 545, 560, 575, 590, 610, 625, 640];
const PTS = SCORES.map((v, k) => `${10 + k * 29},${Math.round(150 - (v - 400) * 0.25)}`).join(" ");
const BADGES = [["🎯", "Bắt đầu", 1], ["📅", "Chuỗi 7 ngày", 1], ["🏅", "Marathon", 1], ["🗺️", "Toàn diện", 1], ["📋", "Đề đầu tiên", 1], ["🏁", "Về đích tháng", 0], ["💎", "Centurion", 0], ["🧠", "Vocab Legend", 0]] as const;

/** 4 chương của cuốn sổ, bấm tab để xem — minh hoạ, không phải dữ liệu thật. */
export function ChapterShowcase() {
  const [tab, setTab] = useState(0);
  return (
    <div>
      <div role="tablist" aria-label="Các chương nhật ký" className="flex flex-wrap justify-center gap-2 mb-6">
        {TABS.map((t, k) => (
          <button key={t} type="button" role="tab" id={`ch-tab-${k}`} aria-selected={tab === k} aria-controls="ch-panel" onClick={() => setTab(k)}
            className="px-5 rounded-t-xl font-semibold text-[15px]"
            style={{ minHeight: 44, border: `1px solid ${BORDER}`, borderBottom: `3px solid ${tab === k ? TERRA : "transparent"}`, background: tab === k ? CREAM : "#EFE4D6", color: INK }}>
            {t}
          </button>
        ))}
      </div>
      <div id="ch-panel" role="tabpanel" aria-labelledby={`ch-tab-${tab}`} className="rounded-[22px] p-6 md:p-8 relative" style={{ background: CREAM, border: `1px solid ${BORDER}`, boxShadow: "0 18px 40px rgba(61,43,31,.08)", minHeight: 320 }}>
        <span className="absolute top-3 right-4 text-xs" style={{ color: SEPIA }}>Ví dụ</span>

        {tab === 0 && (
          <div key="t0" className="lp-in flex flex-wrap gap-8 items-center">
            <div className="flex flex-col items-center gap-2 mx-auto">
              <svg width="170" height="170" viewBox="0 0 120 120" role="img" aria-label="Đã đi được 85% chặng tới mục tiêu 750">
                <circle cx="60" cy="60" r="50" fill="none" stroke="#EFE4D6" strokeWidth="12" />
                <circle cx="60" cy="60" r="50" fill="none" stroke={TERRA} strokeWidth="12" strokeLinecap="round" strokeDasharray="267 314" transform="rotate(-90 60 60)" />
                <text x="60" y="58" textAnchor="middle" fontFamily="Lora, Georgia, serif" fontSize="26" fontWeight="700" fill={INK}>640</text>
                <text x="60" y="76" textAnchor="middle" fontSize="10" fill={SEPIA}>/ 750 mục tiêu</text>
              </svg>
              <span className="text-sm" style={{ color: SEPIA }}>còn 46 ngày</span>
            </div>
            <ol className="flex-[1_1_320px] list-none m-0 p-0 flex flex-col gap-2.5">
              {[["Ôn 18 từ đến hạn", "5 phút", true], ["Part 2 · câu hỏi Wh-", "vì Part 2 đúng 14/25", false], ["IPA · âm cuối -ed", "vì sót đuôi -ed 9 lần", false]].map(([t, why, done]) => (
                <li key={String(t)} className="flex gap-3.5 items-center rounded-2xl px-4 py-3.5" style={{ background: BEIGE }}>
                  <span className="w-[26px] h-[26px] rounded-full flex items-center justify-center text-sm shrink-0" style={done ? { background: GOOD, color: "#fff" } : { border: `2px solid ${TERRA}` }}>{done ? "✓" : ""}</span>
                  <span className="flex-1 text-sm"><span className={done ? "line-through" : "font-semibold"} style={{ color: done ? SEPIA : INK }}>{t}</span><span className="block text-xs" style={{ color: done ? SEPIA : BAD }}>{why}</span></span>
                </li>
              ))}
            </ol>
          </div>
        )}

        {tab === 1 && (
          <div key="t1" className="lp-in flex flex-col gap-3.5 max-w-[760px] mx-auto">
            {MISTAKES.map((m) => (
              <div key={m.label} className="grid items-center gap-3 text-[15px]" style={{ gridTemplateColumns: "minmax(0,1.3fr) minmax(0,1fr) 64px" }}>
                <span className="font-semibold">{m.label}</span>
                <span className="h-3.5 rounded-full overflow-hidden" style={{ background: "#EFE4D6" }}><span className="block h-full rounded-full" style={{ width: `${m.w}%`, background: "#C4622D" }} /></span>
                <span className="font-bold text-right" style={{ color: m.good ? GOOD : BAD }}>{m.trend}</span>
              </div>
            ))}
            <p className="text-xs m-0" style={{ color: SEPIA }}>Mỗi loại lỗi kèm bài sửa phù hợp: IPA, nghe theo cụm, Part 3 chuyên đề…</p>
          </div>
        )}

        {tab === 2 && (
          <div key="t2" className="lp-in flex flex-wrap gap-8">
            <div className="flex-[1_1_380px] min-w-0">
              <div className="text-sm mb-2.5" style={{ color: SEPIA }}>26 tuần học</div>
              <div className="grid gap-[3px] overflow-x-auto" style={{ gridTemplateRows: "repeat(7, 12px)", gridAutoFlow: "column", gridAutoColumns: "12px" }} role="img" aria-label="Lịch học 26 tuần, đều dần lên">
                {HEAT.map((lv, k) => <span key={k} className="rounded-[3px]" style={{ background: HEAT_COLOR[lv] }} />)}
              </div>
            </div>
            <div className="flex-[1_1_300px] min-w-0">
              <div className="text-sm mb-2.5" style={{ color: SEPIA }}>Điểm ước tính theo tuần</div>
              <svg viewBox="0 0 340 150" className="w-full h-auto" role="img" aria-label="Điểm ước tính tăng từ 480 lên 640 trong 12 tuần">
                <line x1="0" y1="40" x2="340" y2="40" stroke="#C4622D" strokeDasharray="4 4" />
                <text x="336" y="34" textAnchor="end" fontSize="11" fill="#8A3F17">mục tiêu 750</text>
                <polyline points={PTS} fill="none" stroke={INK} strokeWidth="3" strokeLinejoin="round" strokeLinecap="round" />
              </svg>
            </div>
          </div>
        )}

        {tab === 3 && (
          <div key="t3" className="lp-in grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(110px, 1fr))" }}>
            {BADGES.map(([icon, label, on]) => (
              <div key={label} className="text-center rounded-2xl py-3.5 px-2" style={{ background: on ? "#FAE8DB" : "#F2ECE4", opacity: on ? 1 : 0.45 }}>
                <div className="text-[28px]" aria-hidden="true">{icon}</div>
                <div className="text-[13px] font-semibold mt-1">{label}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
