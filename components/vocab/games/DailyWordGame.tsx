"use client";

import { useEffect, useRef, useState } from "react";
import { WordLookupOff } from "@/components/shared/WordLookupProvider";
import { checkDaily, finishGame, getDaily, type DailyCheck, type DailyMark, type DailyStats, type GameFinishResult } from "@/lib/vocab/client";
import { sfx } from "@/lib/vocab/sfx";
import { Khung } from "./MatchGame";

const MAX = 6;
const KEY = (day: string) => `vocab:daily:${day}`;

const MAU: Record<DailyMark, { bg: string; fg: string; label: string }> = {
  dung: { bg: "#3F7A4F", fg: "#fff", label: "đúng chỗ" },
  co: { bg: "#D9A23F", fg: "#2B2118", label: "có trong từ, sai chỗ" },
  khong: { bg: "#8A7766", fg: "#fff", label: "không có" },
};

const ROWS = ["qwertyuiop", "asdfghjkl", "zxcvbnm"];

function docLS(k: string): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(k) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}
function ghiLS(k: string, v: string[]) {
  try {
    localStorage.setItem(k, JSON.stringify(v));
  } catch {
    /* bỏ qua */
  }
}

/**
 * Từ của ngày: cả trung tâm đoán chung một từ TOEIC, 6 lượt. Đáp án chỉ ở
 * server; lượt đoán lưu trên máy theo ngày để mở lại vẫn thấy.
 */
export default function DailyWordGame({ onExit }: { onExit: () => void }) {
  const [stats, setStats] = useState<DailyStats | null>(null);
  const [check, setCheck] = useState<DailyCheck | null>(null);
  const [guesses, setGuesses] = useState<string[]>([]);
  const [val, setVal] = useState("");
  const [busy, setBusy] = useState(false);
  const [loi, setLoi] = useState<string | null>(null);
  const [kq, setKq] = useState<GameFinishResult | null>(null);
  const [copied, setCopied] = useState(false);
  const daGui = useRef(false);

  useEffect(() => {
    getDaily()
      .then(async (s) => {
        setStats(s);
        const cu = docLS(KEY(s.day));
        if (s.mine) daGui.current = true; // đã nhận thưởng hôm nay
        if (cu.length) {
          setGuesses(cu);
          setCheck(await checkDaily(cu));
        }
      })
      .catch((e) => setLoi(e instanceof Error ? e.message : "Không tải được"));
  }, []);

  const len = stats?.length ?? 5;
  const over = !!check?.over;

  async function doan() {
    const g = val.trim().toLowerCase();
    if (!stats || busy || over) return;
    if (!/^[a-z]+$/.test(g) || g.length !== len) {
      setLoi(`Gõ đúng ${len} chữ cái tiếng Anh.`);
      sfx.wrong();
      return;
    }
    setLoi(null);
    setBusy(true);
    const ds = [...guesses, g];
    try {
      const c = await checkDaily(ds);
      setGuesses(ds);
      setCheck(c);
      setVal("");
      ghiLS(KEY(stats.day), ds);
      if (c.solved) sfx.finish();
      else if (c.rows[c.rows.length - 1].marks.some((m) => m !== "khong")) sfx.correct();
      else sfx.tap();
      if (c.over && !daGui.current) {
        daGui.current = true;
        finishGame({ kind: "daily", guesses: ds }).then(setKq).catch(() => undefined);
        getDaily().then(setStats).catch(() => undefined);
      }
    } catch (e) {
      setLoi(e instanceof Error ? e.message : "Không chấm được, thử lại");
    } finally {
      setBusy(false);
    }
  }

  // Màu từng phím theo các lượt đã đoán (đúng chỗ > có > không)
  const phim = new Map<string, DailyMark>();
  for (const r of check?.rows ?? []) {
    r.guess.split("").forEach((ch, i) => {
      const m = r.marks[i];
      const cu = phim.get(ch);
      if (cu === "dung" || (cu === "co" && m === "khong")) return;
      phim.set(ch, m);
    });
  }

  async function chiaSe() {
    if (!check || !stats) return;
    const o = { dung: "🟩", co: "🟨", khong: "⬜" } as const;
    const text = `TOEIC Diary · Từ của ngày ${stats.day} — ${check.solved ? `${check.rows.length}/${MAX}` : `X/${MAX}`}\n${check.rows.map((r) => r.marks.map((m) => o[m]).join("")).join("\n")}\n#toeicdiary`;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
    } catch {
      /* trình duyệt chặn clipboard */
    }
  }

  const hang = Array.from({ length: MAX }, (_, r) => {
    const row = check?.rows[r];
    const go = !row && r === guesses.length && !over ? val.toLowerCase().slice(0, len) : "";
    return Array.from({ length: len }, (_, c) => {
      const ch = row ? row.guess[c] : go[c] ?? "";
      const m = row?.marks[c];
      return { ch, m };
    });
  });

  return (
    <Khung onExit={onExit} title="Từ của ngày">
      <WordLookupOff />
      {!stats && !loi && <div className="h-64 rounded-2xl animate-pulse" style={{ background: "var(--border)" }} />}
      {stats && (
        <div className="flex flex-col gap-3">
          <p className="text-sm" style={{ color: "var(--text-muted)" }}>
            Từ TOEIC {len} chữ cái · {stats.solvedCount > 0 ? `${stats.solvedCount} bạn trong trung tâm đã đoán đúng hôm nay` : "chưa ai đoán đúng hôm nay — bạn là người đầu tiên?"}
            {stats.avgTries ? ` · trung bình ${stats.avgTries} lượt` : ""}
          </p>
          <div className="flex flex-col gap-1.5 items-center" role="grid" aria-label="Các lượt đoán">
            {hang.map((cells, r) => (
              <div key={r} className="flex gap-1.5" role="row">
                {cells.map((x, c) => (
                  <span
                    key={c}
                    role="gridcell"
                    aria-label={x.ch ? `${x.ch}${x.m ? `, ${MAU[x.m].label}` : ""}` : "ô trống"}
                    className="flex items-center justify-center rounded-lg text-2xl font-extrabold uppercase"
                    style={{
                      width: "min(13vw, 52px)",
                      height: "min(13vw, 52px)",
                      background: x.m ? MAU[x.m].bg : "var(--bg-elevated)",
                      color: x.m ? MAU[x.m].fg : "var(--text-primary)",
                      border: x.m ? "none" : `2px solid ${x.ch ? "var(--text-muted)" : "var(--border)"}`,
                    }}
                  >
                    {x.ch}
                  </span>
                ))}
              </div>
            ))}
          </div>

          {check?.hint && (
            <p className="text-sm text-center rounded-xl px-3 py-2" style={{ background: "rgba(217,162,63,.18)" }}>
              Gợi ý: nghĩa là “<b>{check.hint}</b>”
            </p>
          )}
          {loi && <p className="text-sm text-center" style={{ color: "var(--accent-red, #B94040)" }}>{loi}</p>}

          {!over ? (
            <>
              <div className="flex gap-2">
                <label htmlFor="daily-input" className="sr-only">Lượt đoán</label>
                <input
                  id="daily-input"
                  value={val}
                  maxLength={len}
                  onChange={(e) => setVal(e.target.value.replace(/[^a-zA-Z]/g, ""))}
                  onKeyDown={(e) => e.key === "Enter" && doan()}
                  autoComplete="off"
                  autoCapitalize="off"
                  autoCorrect="off"
                  spellCheck={false}
                  placeholder={`${len} chữ cái…`}
                  className="flex-1 min-w-0 w-0 rounded-xl px-4 text-lg uppercase tracking-widest outline-none"
                  style={{ minHeight: 52, background: "var(--bg-elevated)", border: "1.5px solid var(--border)", color: "var(--text-primary)" }}
                />
                <button type="button" onClick={doan} disabled={busy} className="shrink-0 rounded-xl px-5 font-extrabold disabled:opacity-60" style={{ minHeight: 52, background: "var(--accent-primary)", color: "#fff" }}>
                  Đoán
                </button>
              </div>
              <div className="flex flex-col gap-1.5 items-center select-none" aria-label="Bàn phím">
                {ROWS.map((row) => (
                  <div key={row} className="flex gap-1">
                    {row.split("").map((ch) => {
                      const m = phim.get(ch);
                      return (
                        <button
                          key={ch}
                          type="button"
                          onClick={() => setVal((v) => (v.length < len ? v + ch : v))}
                          className="rounded-md text-sm font-bold uppercase"
                          style={{ width: "min(calc((100vw - 68px) / 10), 38px)", height: 44, background: m ? MAU[m].bg : "var(--bg-secondary)", color: m ? MAU[m].fg : "var(--text-primary)" }}
                        >
                          {ch}
                        </button>
                      );
                    })}
                  </div>
                ))}
                <button type="button" onClick={() => setVal((v) => v.slice(0, -1))} className="rounded-md px-4 text-sm font-bold" style={{ height: 40, background: "var(--bg-secondary)" }}>
                  ← Xoá
                </button>
              </div>
            </>
          ) : (
            <div className="flex flex-col gap-3 text-center">
              <p className="hand text-3xl">{check?.solved ? "Chính xác!" : "Hết lượt rồi"}</p>
              {check?.answer && (
                <p className="text-lg">
                  <b className="text-2xl uppercase tracking-wider" style={{ fontFamily: "Lora, serif" }}>{check.answer.word}</b> — {check.answer.meaning}
                </p>
              )}
              {kq && <p className="font-extrabold" style={{ color: "var(--accent-primary)" }}>+{kq.xp} XP</p>}
              {!kq && stats.mine && <p className="text-sm" style={{ color: "var(--text-muted)" }}>Bạn đã nhận XP của từ hôm nay.</p>}
              <button type="button" onClick={chiaSe} className="rounded-xl font-bold" style={{ minHeight: 48, border: "1px solid var(--border)" }}>
                {copied ? "Đã chép kết quả — dán vào nhóm lớp nhé!" : "Chép kết quả để chia sẻ"}
              </button>
              <p className="text-sm" style={{ color: "var(--text-muted)" }}>Từ mới mỗi ngày lúc 0 giờ.</p>
              <button type="button" onClick={onExit} className="rounded-xl font-bold" style={{ minHeight: 52, background: "var(--accent-primary)", color: "#fff" }}>
                Về trang Ôn tập
              </button>
            </div>
          )}
        </div>
      )}
    </Khung>
  );
}
