"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { classifyMistake, MISTAKE_CATEGORIES, normWord } from "@/lib/dictation/mistakes";
import { DEMO } from "./content";

const INK = "#3D2B1F", SEPIA = "#6B4C2A", TERRA = "#B4531F", BORDER = "#D9C9B8";
const GOOD = "#2F7A55", BAD = "#B5483A";
const BARS = [10, 18, 26, 14, 28, 22, 12, 26, 20, 28, 16, 24, 28, 12, 22, 26, 18, 28, 14, 24, 20, 10];

/** Phân loại lỗi như chép chính tả thật; "have been" là 2 từ nên chấm từng từ. */
function check(expected: string, given: string): string | null {
  const e = expected.split(" "), g = given.trim().split(/\s+/).filter(Boolean);
  for (let i = 0; i < e.length; i++) {
    if (normWord(g[i] ?? "") !== normWord(e[i])) {
      const id = classifyMistake(e[i], g[i] ?? "");
      return MISTAKE_CATEGORIES.find((c) => c.id === id)!.label.toLowerCase();
    }
  }
  return g.length > e.length ? "thừa từ" : null;
}

/**
 * Trang nhật ký ở hero: khách nghe một câu Part 1 thật, gõ chỗ trống, bấm chấm
 * thì lỗi và từ mới tự "viết tay" vào trang.
 */
export function DiaryDemo({ isLoggedIn, dayLabel }: { isLoggedIn: boolean; dayLabel: string }) {
  const [vals, setVals] = useState(["", "", ""]);
  const [checked, setChecked] = useState(false);
  const [playing, setPlaying] = useState(false);
  const audio = useRef<HTMLAudioElement | null>(null);

  useEffect(() => () => audio.current?.pause(), []);

  function play() {
    if (!audio.current) {
      const a = new Audio(DEMO.audio);
      a.preload = "auto";
      a.addEventListener("timeupdate", () => { if (a.currentTime >= DEMO.end) { a.pause(); setPlaying(false); } });
      a.addEventListener("pause", () => setPlaying(false));
      audio.current = a;
    }
    const a = audio.current;
    a.currentTime = DEMO.start;
    a.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
  }

  const results = DEMO.blanks.map((b, i) => check(b, vals[i]));
  const score = results.filter((r) => r === null).length;
  const cta = isLoggedIn ? "/dictation" : "/auth/register";

  return (
    <div>
      <div
        className="relative rounded-[6px_18px_18px_6px] p-[22px_24px_24px_34px]"
        style={{
          background: "repeating-linear-gradient(#FFFDF6 0 31px, #EFE4D6 31px 32px)",
          border: `1px solid ${BORDER}`,
          boxShadow: `-10px 0 0 ${INK}, 0 26px 60px rgba(61,43,31,.18)`,
        }}
      >
        <div className="flex justify-between items-baseline gap-3 mb-3">
          <span style={{ fontFamily: "var(--font-hand-face), 'Playpen Sans', cursive", fontSize: 22, fontWeight: 600, color: INK }}>{dayLabel}</span>
          <span className="text-xs" style={{ color: SEPIA }}>Nhật ký mẫu</span>
        </div>

        <div className="rounded-2xl p-4 bg-white" style={{ border: "1px solid #E4D6C5" }}>
          <div className="flex items-center gap-3 mb-3">
            <button type="button" onClick={play} aria-label="Nghe câu" className="w-[46px] h-[46px] rounded-full flex items-center justify-center shrink-0" style={{ background: TERRA }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="#fff" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
            </button>
            <div className="flex-1 flex items-end gap-[3px] h-7" aria-hidden="true">
              {BARS.map((h, k) => (
                <span key={k} className={`flex-1 rounded-sm ${playing ? "lp-wave" : ""}`} style={{ height: h, background: playing ? "#C4622D" : "#E2D3C2", animationDelay: `${(k % 6) * 0.1}s` }} />
              ))}
            </div>
            <span className="text-xs" style={{ color: SEPIA }}>Part 1 · ETS</span>
          </div>
          <div className="text-lg leading-[2.2]" style={{ color: INK }}>
            {DEMO.before}{" "}
            {[0, 1].map((i) => (
              <span key={i}>
                <input aria-label={`Chỗ trống ${i + 1}`} value={vals[i]} placeholder="…" autoComplete="off" autoCapitalize="off" spellCheck={false}
                  onChange={(e) => { const v = [...vals]; v[i] = e.target.value; setVals(v); setChecked(false); }}
                  className="w-[104px] px-1.5 py-0.5 rounded-t-md text-base outline-offset-2"
                  style={{ border: 0, borderBottom: `2.5px solid ${!checked ? "#C4622D" : results[i] ? BAD : GOOD}`, background: !checked ? "#FBF4EC" : results[i] ? "#FBE5E1" : "#E3F1E8", color: INK }} />{" "}
              </span>
            ))}
            {DEMO.middle}{" "}
            <input aria-label="Chỗ trống 3" value={vals[2]} placeholder="…" autoComplete="off" autoCapitalize="off" spellCheck={false}
              onChange={(e) => { const v = [...vals]; v[2] = e.target.value; setVals(v); setChecked(false); }}
              className="w-[104px] px-1.5 py-0.5 rounded-t-md text-base outline-offset-2"
              style={{ border: 0, borderBottom: `2.5px solid ${!checked ? "#C4622D" : results[2] ? BAD : GOOD}`, background: !checked ? "#FBF4EC" : results[2] ? "#FBE5E1" : "#E3F1E8", color: INK }} />.
          </div>
          <div className="flex flex-wrap gap-2.5 mt-2.5">
            {!checked ? (
              <button type="button" onClick={() => setChecked(true)} className="rounded-xl px-4 font-bold text-sm" style={{ background: INK, color: "#FFFDF6", minHeight: 44 }}>
                Chấm &amp; ghi vào nhật ký
              </button>
            ) : (
              <>
                <Link href={cta} className="lp-pop rounded-xl px-4 font-bold text-sm text-white no-underline flex items-center" style={{ background: TERRA, minHeight: 44 }}>
                  {isLoggedIn ? "Luyện tiếp trong nhật ký →" : "Mở nhật ký của bạn →"}
                </Link>
                <button type="button" onClick={() => { setVals(["", "", ""]); setChecked(false); }} className="rounded-xl px-4 text-sm" style={{ border: `1.5px solid ${BORDER}`, color: INK, minHeight: 44 }}>
                  Làm lại
                </button>
              </>
            )}
          </div>
        </div>

        <div className="mt-3 min-h-[96px]" style={{ fontFamily: "var(--font-hand-face), 'Playpen Sans', cursive", fontSize: 18, lineHeight: "32px", color: INK }} aria-live="polite">
          {!checked ? (
            <div style={{ color: "#9A8672" }}>✎ Chép thử 1 câu, nhật ký sẽ tự ghi…</div>
          ) : (
            <>
              <div className="lp-write">✓ Part 1: đúng {score}/3 chỗ trống</div>
              {results.map((r, i) => r && (
                <div key={i} className="lp-write lp-write-2" style={{ color: BAD }}>✎ Lỗi: {r} <span className="text-sm" style={{ color: SEPIA }}>({DEMO.blanks[i]})</span></div>
              ))}
              <div className="lp-write lp-write-3" style={{ color: GOOD }}>+ Từ mới vào sổ: {DEMO.word} · +{score * 5 + 5} XP</div>
            </>
          )}
        </div>
      </div>
      <p className="text-center text-xs mt-3.5" style={{ color: SEPIA }}>{checked ? "Nhật ký thật tự ghi mọi bài bạn làm như thế này" : "Thử ngay, không cần đăng ký"}</p>
    </div>
  );
}
