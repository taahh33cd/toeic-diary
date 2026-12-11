"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useProfile } from "@/hooks/useProfile";
import { useVocabWords } from "@/hooks/useVocabWords";
import SessionRunner, { fromWordRow } from "@/components/vocab/session/SessionRunner";
import MatchGame from "@/components/vocab/games/MatchGame";
import SynonymGame from "@/components/vocab/games/SynonymGame";
import WordformGame from "@/components/vocab/games/WordformGame";
import RainGame from "@/components/vocab/games/RainGame";
import DailyWordGame from "@/components/vocab/games/DailyWordGame";
import { getGameStats, wordIsDue, type GameStats, type WordRow } from "@/lib/vocab/client";
import { setSoundOn, useSoundOn } from "@/lib/vocab/sfx";

type View = "hub" | "session" | "quick" | "match" | "synonym" | "wordform" | "rain" | "daily";

const SOON = [{ t: "Điền vào email", d: "AI viết · Part 6" }];

function The({ onClick, mau, icon, ten, phu, nhan }: { onClick: () => void; mau: [string, string]; icon: React.ReactNode; ten: string; phu: string; nhan?: string }) {
  return (
    <button type="button" onClick={onClick} className="relative rounded-2xl p-4 flex flex-col gap-1.5 text-left" style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)", minHeight: 120 }}>
      {nhan && (
        <span className="absolute top-3 right-3 text-[11px] font-extrabold px-2 py-0.5 rounded-full" style={{ background: "#F0A36B", color: "#2B2118" }}>
          {nhan}
        </span>
      )}
      <span className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: mau[0], color: mau[1] }}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icon}</svg>
      </span>
      <span className="font-extrabold">{ten}</span>
      <span className="text-xs" style={{ color: "var(--text-muted)" }}>{phu}</span>
    </button>
  );
}

const MEDAL = ["#E7B84A", "#C9CED6", "#D39B6A"];

/** Thứ tự ôn: đến hạn (lâu nhất trước) → sắp đến hạn → đã thuộc. */
function xepThuTu(words: WordRow[]): WordRow[] {
  const t = (w: WordRow) => (w.dueAt ? new Date(w.dueAt).getTime() : 0);
  const due = words.filter(wordIsDue).sort((a, b) => t(a) - t(b));
  const learning = words.filter((w) => !w.mastered && !wordIsDue(w)).sort((a, b) => t(a) - t(b));
  const mastered = words.filter((w) => w.mastered);
  return [...due, ...learning, ...mastered];
}

/**
 * Trang Ôn tập: mục tiêu XP hằng ngày, phiên ôn (10 từ / nhanh 1 phút),
 * các game và bảng xếp hạng tuần toàn trung tâm.
 */
export default function OnTapPage() {
  const { profile, loading: profileLoading } = useProfile();
  const { words, loading } = useVocabWords(!!profile?.studentCode);
  const [view, setView] = useState<View>("hub");
  const [stats, setStats] = useState<GameStats | null>(null);
  const soundOn = useSoundOn();

  const taiStats = useCallback(() => {
    getGameStats().then(setStats).catch(() => undefined);
  }, []);
  useEffect(() => {
    if (!profile?.studentCode) return;
    getGameStats().then(setStats).catch(() => undefined);
  }, [profile?.studentCode]);

  const thuTu = useMemo(() => xepThuTu(words), [words]);
  const pool = useMemo(() => words.map(fromWordRow), [words]);
  const dueCount = useMemo(() => words.filter(wordIsDue).length, [words]);

  const ve = () => {
    setView("hub");
    taiStats();
  };

  if (profileLoading || loading) {
    return (
      <div className="max-w-3xl space-y-4 animate-pulse">
        <div className="h-10 w-40 rounded-lg" style={{ background: "var(--border)" }} />
        <div className="h-48 rounded-2xl" style={{ background: "var(--border)" }} />
        <div className="h-64 rounded-2xl" style={{ background: "var(--border)" }} />
      </div>
    );
  }

  if (!profile?.studentCode) {
    return <p className="text-center py-12">Tài khoản chưa được liên kết mã học viên.</p>;
  }

  if (view === "session" || view === "quick") {
    return (
      <div className="py-2">
        <SessionRunner
          key={view}
          title={view === "quick" ? "Ôn nhanh 1 phút" : "Phiên ôn 10 từ"}
          words={thuTu.map(fromWordRow)}
          pool={pool}
          preset={view === "quick" ? "quick" : "normal"}
          exitLabel="← Về trang Ôn tập"
          onExit={ve}
        />
      </div>
    );
  }
  if (view === "match") {
    return (
      <div className="py-2">
        <MatchGame words={thuTu.map(fromWordRow)} bestMs={stats?.bestMatchMs ?? null} onExit={ve} />
      </div>
    );
  }
  if (view === "synonym") {
    return (
      <div className="py-2">
        <SynonymGame onExit={ve} />
      </div>
    );
  }
  if (view === "wordform") {
    return (
      <div className="py-2">
        <WordformGame best={stats?.bestWordform ?? null} onExit={ve} />
      </div>
    );
  }
  if (view === "rain") {
    return (
      <div className="py-2">
        <RainGame words={thuTu.map(fromWordRow)} best={stats?.bestRain ?? null} onExit={ve} />
      </div>
    );
  }
  if (view === "daily") {
    return (
      <div className="py-2">
        <DailyWordGame onExit={ve} />
      </div>
    );
  }
  const daily = stats?.daily;
  const dailyPhu = daily?.mine
    ? daily.mine.solved
      ? `Bạn đoán đúng sau ${daily.mine.tries} lượt`
      : "Hôm nay chưa đoán ra — mai thử lại"
    : daily?.solvedCount
      ? `${daily.solvedCount} bạn đã đoán đúng hôm nay`
      : "Cả trung tâm cùng đoán một từ";

  const xp = stats?.todayXp ?? 0;
  const goal = stats?.goal ?? 50;
  const C = 2 * Math.PI * 26;
  const conThieu = Math.max(0, goal - xp);
  const best = stats?.bestMatchMs;

  return (
    <div className="max-w-3xl flex flex-col gap-4" style={{ color: "var(--text-primary)" }}>
      <div className="flex items-center gap-2">
        <Link href="/journal/vocab" className="text-sm font-semibold mr-1" style={{ color: "var(--text-muted)" }}>
          ← Sổ từ vựng
        </Link>
      </div>
      <div className="flex items-center gap-2">
        <h1 className="hand flex-1 leading-none" style={{ fontSize: "clamp(1.75rem, 1.2rem + 1.8vw, 2.35rem)" }}>Ôn tập</h1>
        {stats && stats.streak > 0 && (
          <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full font-extrabold text-sm" style={{ background: "rgba(217,119,63,.16)", color: "#8E3F14" }}>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="#D9773F" aria-hidden="true"><path d="M12 2c1 4 5 5.5 5 10a5 5 0 01-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-3-1-5 1-8.5z" /></svg>
            {stats.streak} ngày
          </span>
        )}
        <button
          type="button"
          onClick={() => setSoundOn(!soundOn)}
          aria-label={soundOn ? "Tắt âm thanh" : "Bật âm thanh"}
          className="w-11 h-11 rounded-xl flex items-center justify-center"
          style={{ border: "1px solid var(--border)", background: "var(--bg-elevated)" }}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M4 10v4h4l5 4V6L8 10H4z" />
            {soundOn ? <path d="M16 9a4 4 0 010 6M19 6a8 8 0 010 12" /> : <path d="M17 9l5 6M22 9l-5 6" />}
          </svg>
        </button>
      </div>

      <section className="rounded-2xl p-4 sm:p-5 flex flex-col gap-3" style={{ background: "#3A2A1F", color: "#FBF4EA" }} aria-label="Mục tiêu hôm nay">
        <div className="flex items-center gap-4">
          <div className="relative shrink-0" style={{ width: 64, height: 64 }}>
            <svg width="64" height="64" viewBox="0 0 64 64" role="img" aria-label={`${xp} trên ${goal} XP mục tiêu hôm nay`}>
              <circle cx="32" cy="32" r="26" fill="none" stroke="#5B4636" strokeWidth="8" />
              <circle cx="32" cy="32" r="26" fill="none" stroke="#F0A36B" strokeWidth="8" strokeLinecap="round" strokeDasharray={`${(Math.min(xp, goal) / goal) * C} ${C}`} transform="rotate(-90 32 32)" />
            </svg>
            <span className="absolute inset-0 flex flex-col items-center justify-center text-sm font-extrabold leading-tight">
              {xp}
              <span className="text-[10px] font-semibold" style={{ color: "#E2D2BE" }}>/{goal} XP</span>
            </span>
          </div>
          <div className="flex-1">
            <p className="text-lg font-bold">{conThieu > 0 ? `Còn ${conThieu} XP là xong mục tiêu` : "Đã đạt mục tiêu hôm nay!"}</p>
            <p className="text-sm" style={{ color: "#E2D2BE" }}>
              {dueCount > 0 ? `${dueCount} từ đến hạn` : "Không có từ đến hạn — ôn trước cho chắc"}
              {stats && stats.streak > 0 ? ` · giữ chuỗi ${stats.streak} ngày` : ""}
            </p>
          </div>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          <button type="button" onClick={() => setView("session")} disabled={words.length === 0} className="rounded-xl font-extrabold text-base disabled:opacity-50" style={{ minHeight: 52, background: "#F0A36B", color: "#2B2118" }}>
            Ôn 10 từ · khoảng 3 phút
          </button>
          <button type="button" onClick={() => setView("quick")} disabled={words.length === 0} className="rounded-xl font-semibold disabled:opacity-50" style={{ minHeight: 52, border: "1px solid #6B5442", color: "#FBF4EA" }}>
            Ôn nhanh 1 phút
          </button>
        </div>
      </section>

      <div className="flex items-baseline">
        <p className="flex-1 text-xs font-extrabold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>Thử thách</p>
        <span className="text-xs" style={{ color: "var(--text-muted)" }}>Kết quả cũng tính vào lịch ôn</span>
      </div>
      <div className="grid gap-2.5 grid-cols-2 sm:grid-cols-3">
        <button type="button" onClick={() => setView("match")} className="rounded-2xl p-4 flex flex-col gap-1.5 text-left" style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)", minHeight: 120 }}>
          <span className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: "rgba(47,93,128,.14)", color: "#2F5D80" }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="2" /><rect x="14" y="14" width="7" height="7" rx="2" /><path d="M10 7h4a3 3 0 013 3v4" /></svg>
          </span>
          <span className="font-extrabold">Ghép cặp tốc độ</span>
          <span className="text-xs" style={{ color: "var(--text-muted)" }}>{best ? `Kỷ lục ${(best / 1000).toFixed(1).replace(".", ",")} giây` : "Chưa có kỷ lục"}</span>
        </button>
        <button type="button" onClick={() => setView("synonym")} className="rounded-2xl p-4 flex flex-col gap-1.5 text-left" style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)", minHeight: 120 }}>
          <span className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: "rgba(74,124,89,.15)", color: "var(--accent-green)" }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5M8 11h6" /></svg>
          </span>
          <span className="font-extrabold">Săn từ đồng nghĩa</span>
          <span className="text-xs" style={{ color: "var(--text-muted)" }}>Paraphrase · Part 7</span>
        </button>
        <The
          onClick={() => setView("daily")}
          nhan={daily && !daily.mine ? "Mới" : undefined}
          mau={["rgba(217,162,63,.18)", "#8A5A12"]}
          icon={<><rect x="3" y="4" width="18" height="17" rx="3" /><path d="M3 9h18M8 2v4M16 2v4M9 15h6" /></>}
          ten="Từ của ngày"
          phu={dailyPhu}
        />
        <The
          onClick={() => setView("wordform")}
          mau={["rgba(110,80,160,.14)", "#5B3F8C"]}
          icon={<><path d="M4 7h10M4 12h7M4 17h10" /><path d="M17 9l3 3-3 3" /></>}
          ten="Chọn dạng từ"
          phu={stats?.bestWordform ? `60 giây · kỷ lục ${stats.bestWordform} câu` : "60 giây · Part 5"}
        />
        <The
          onClick={() => setView("rain")}
          mau={["rgba(47,93,128,.14)", "#2F5D80"]}
          icon={<><path d="M7 3v5M12 6v7M17 3v5M7 14v3M17 12v4" /><path d="M4 21h16" /></>}
          ten="Mưa từ"
          phu={stats?.bestRain ? `Kỷ lục ${stats.bestRain} từ` : "Gõ trước khi chạm đáy"}
        />
        {SOON.map((g) => (
          <div key={g.t} className="rounded-2xl p-4 flex flex-col gap-1.5" style={{ background: "var(--bg-secondary)", border: "1px dashed var(--border)", minHeight: 104 }}>
            <span className="self-start text-[11px] font-extrabold px-2 py-0.5 rounded-full" style={{ background: "var(--bg-elevated)", color: "var(--text-muted)" }}>Sắp có</span>
            <span className="font-bold text-sm">{g.t}</span>
            <span className="text-xs" style={{ color: "var(--text-muted)" }}>{g.d}</span>
          </div>
        ))}
      </div>

      <Link href="/journal/vocab/xep-hang" className="rounded-2xl p-4 flex flex-col gap-2.5" style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)", color: "var(--text-primary)" }}>
        <div className="flex items-center">
          <span className="flex-1 font-extrabold">Xếp hạng tuần · toàn trung tâm</span>
          <span className="text-sm font-bold" style={{ color: "var(--accent-primary)" }}>Xem ›</span>
        </div>
        {stats?.top.length ? (
          stats.top.map((r, i) => (
            <div key={r.rank} className="flex items-center gap-2.5 text-sm">
              <span className="w-7 h-7 rounded-full flex items-center justify-center text-xs font-extrabold" style={{ background: MEDAL[i], color: "#2B2118" }}>{r.rank}</span>
              <span className="flex-1 font-semibold">{r.isMe ? "Bạn" : r.name}</span>
              <span className="font-extrabold">{r.xp} XP</span>
            </div>
          ))
        ) : (
          <p className="text-sm" style={{ color: "var(--text-muted)" }}>Tuần này chưa ai có XP — ôn ngay để đứng đầu!</p>
        )}
        {stats?.me && stats.me.rank > 3 && (
          <div className="flex items-center gap-2.5 text-sm rounded-xl px-2.5 py-2" style={{ background: "rgba(217,119,63,.14)" }}>
            <span className="w-7 text-center font-extrabold" style={{ color: "#8E3F14" }}>#{stats.me.rank}</span>
            <span className="flex-1 font-bold">Bạn</span>
            <span className="font-extrabold" style={{ color: "#8E3F14" }}>{stats.me.xp} XP</span>
          </div>
        )}
      </Link>
    </div>
  );
}
