"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Timer } from "lucide-react";
import { FS } from "@/lib/ui/scale";
import { currentSetKey, type SetLevel } from "@/lib/reading/sets";

export interface SetTile {
  level: SetLevel;
  label: string;
  desc: string;
  questions: number;
  minutes: number;
  count: number;
  best: { correct: number; total: number; seconds: number } | null;
}

const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/** Khối nâu "Luyện theo set" trên dashboard. Đọc localStorage để hiện "Làm tiếp" nếu còn set dở. */
export function SetsBand({ tiles }: { tiles: SetTile[] }) {
  const [resume, setResume] = useState<Partial<Record<SetLevel, string>>>({});

  useEffect(() => {
    const out: Partial<Record<SetLevel, string>> = {};
    try {
      for (const t of tiles) {
        const href = localStorage.getItem(currentSetKey(t.level));
        if (href && href.startsWith(`/reading-practice/set/${t.level}?ids=`)) out[t.level] = href;
      }
    } catch { /* storage bị chặn */ }
    // eslint-disable-next-line react-hooks/set-state-in-effect -- localStorage chỉ đọc được sau khi mount
    setResume(out);
  }, [tiles]);

  return (
    <section
      className="rd-in"
      style={{
        animationDelay: "120ms",
        position: "relative",
        overflow: "hidden",
        borderRadius: 14,
        padding: "1.1rem 1.15rem",
        background: "var(--accent-primary)",
        color: "#FFFDF6",
        marginBottom: "1.75rem",
      }}
    >
      <div aria-hidden style={{ position: "absolute", right: -40, top: -40, width: 180, height: 180, borderRadius: "50%", background: "rgba(255,253,246,0.06)" }} />
      <h2 style={{ margin: 0, fontFamily: "var(--font-reading-display)", fontSize: FS.lg, fontWeight: 700, display: "flex", alignItems: "center", gap: 8 }}>
        <Timer size={20} aria-hidden /> Luyện theo set có bấm giờ
      </h2>
      <p style={{ margin: "0.2rem 0 0.9rem", fontSize: FS.xs, opacity: 0.78, lineHeight: 1.5 }}>
        Nhiều bài liên tiếp, một đồng hồ chung, hết giờ tự nộp như thi thật. Mỗi lần là một set mới, ưu tiên bài bạn chưa đọc.
      </p>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(min(190px, 100%), 1fr))", gap: 10, position: "relative" }}>
        {tiles.map((t) => {
          const href = resume[t.level] ?? `/reading-practice/set/${t.level}`;
          const resuming = Boolean(resume[t.level]);
          return (
            <Link
              key={t.level}
              href={href}
              className="rd-tile"
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 4,
                textDecoration: "none",
                color: "#FFFDF6",
                background: resuming ? "rgba(255,253,246,0.2)" : "rgba(255,253,246,0.1)",
                border: `1px solid ${resuming ? "rgba(255,253,246,0.55)" : "rgba(255,253,246,0.22)"}`,
                borderRadius: 12,
                padding: "0.75rem 0.9rem",
              }}
            >
              <span style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 6 }}>
                <b style={{ fontSize: FS.sm }}>{t.label}</b>
                <span style={{ display: "inline-flex", alignItems: "center", gap: 3, fontSize: "0.72rem", fontWeight: 700, opacity: 0.9 }}>
                  {resuming ? "Làm tiếp" : "Bắt đầu"} <ArrowRight size={13} aria-hidden />
                </span>
              </span>
              <span style={{ fontSize: "0.75rem", opacity: 0.78, lineHeight: 1.5 }}>
                {t.desc}
                <br />~{t.questions} câu · {t.minutes} phút
              </span>
              <span style={{ fontSize: "0.72rem", marginTop: 4, opacity: 0.92 }}>
                {t.best
                  ? `Tốt nhất: ${t.best.correct}/${t.best.total} · ${mmss(t.best.seconds)} · ${t.count} lần`
                  : "Chưa làm"}
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
