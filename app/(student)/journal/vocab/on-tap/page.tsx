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
import ProgressSection from "@/components/vocab/home/ProgressSection";
import { getGameStats, thuTuOn, wordIsDue, xepThuTuOn, type GameStats } from "@/lib/vocab/client";
import { useVocabSettings } from "@/lib/vocab/useVocabSettings";
import { reviewCustomised, reviewSummary } from "@/lib/vocab/settings";
import VocabSettingsSheet from "@/components/vocab/session/VocabSettingsSheet";
import { Settings2, Timer, Trophy } from "lucide-react";
import { KitStyle, SoundToggle } from "@/components/vocab/kit/ui";
import { GAME_COLORS } from "@/components/vocab/kit/game";

type View = "hub" | "session" | "quick" | "match" | "synonym" | "wordform" | "rain" | "daily";

const SOON = [{ t: "Điền vào email", d: "Part 6" }];

/** Thẻ game: nổi 3D, biểu tượng nhuộm màu riêng của game, kỷ lục ở chip nhỏ. */
function GameCard({ onClick, mau, icon, ten, chip, nhan }: { onClick: () => void; mau: string; icon: React.ReactNode; ten: string; chip?: React.ReactNode; nhan?: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="hw-3d relative p-4 flex flex-col gap-2.5 text-left"
      style={{ borderRadius: 24, background: "var(--bg-elevated)", border: "1.5px solid var(--border)", minHeight: 128, "--edge": "var(--border)" } as React.CSSProperties}
    >
      {nhan && (
        <span className="absolute top-3 right-3 text-[11px] font-extrabold px-2 py-0.5 rounded-full" style={{ background: "linear-gradient(135deg,#FDBA74,#F97316)", color: "#fff" }}>
          {nhan}
        </span>
      )}
      <span className="w-11 h-11 rounded-2xl flex items-center justify-center" style={{ background: `color-mix(in srgb, ${mau} 14%, var(--bg-elevated))`, color: mau }}>
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icon}</svg>
      </span>
      <span className="font-extrabold leading-tight">{ten}</span>
      {chip && (
        <span className="mt-auto self-start inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold" style={{ background: "var(--bg-secondary)", color: "var(--text-muted)" }}>
          {chip}
        </span>
      )}
    </button>
  );
}

const MEDAL = ["#E7B84A", "#C9CED6", "#D39B6A"];

/**
 * Trang Ôn tập: mục tiêu XP hằng ngày, phiên ôn (10 từ / nhanh 1 phút),
 * các game và bảng xếp hạng tuần toàn trung tâm.
 */
export default function OnTapPage() {
  const { profile, loading: profileLoading } = useProfile();
  const { words, loading } = useVocabWords(!!profile?.studentCode);
  const [view, setView] = useState<View>("hub");
  const [stats, setStats] = useState<GameStats | null>(null);

  const taiStats = useCallback(() => {
    getGameStats().then(setStats).catch(() => undefined);
  }, []);
  useEffect(() => {
    if (!profile?.studentCode) return;
    getGameStats().then(setStats).catch(() => undefined);
  }, [profile?.studentCode]);

  const thuTu = useMemo(() => xepThuTuOn(words), [words]);
  const caiDat = useVocabSettings();
  const [moCaiDat, setMoCaiDat] = useState(false);
  const thuTuPhien = useMemo(() => thuTuOn(words, caiDat.review.pick), [words, caiDat.review.pick]);
  const soTuPhien = caiDat.review.size === 0 ? thuTuPhien.length : Math.min(caiDat.review.size, thuTuPhien.length);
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
          title={view === "quick" ? "Ôn nhanh 1 phút" : `Phiên ôn ${soTuPhien} từ`}
          words={(view === "quick" ? thuTu : thuTuPhien).map(fromWordRow)}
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
  const dailyChip = daily?.mine ? (daily.mine.solved ? `✓ ${daily.mine.tries} lượt` : "✗ mai thử lại") : daily?.solvedCount ? `${daily.solvedCount} bạn đã đoán ra` : undefined;

  const xp = stats?.todayXp ?? 0;
  const goal = stats?.goal ?? 50;
  const C = 2 * Math.PI * 26;
  const conThieu = Math.max(0, goal - xp);
  const best = stats?.bestMatchMs;

  return (
    <div className="max-w-3xl flex flex-col gap-4" style={{ color: "var(--text-primary)" }}>
      <KitStyle />
      <div className="flex items-center gap-2">
        <Link href="/journal/vocab" className="text-sm font-semibold mr-1" style={{ color: "var(--text-muted)" }}>
          ← Sổ từ vựng
        </Link>
      </div>
      <div className="flex items-center gap-2">
        <h1 className="hand flex-1 leading-none" style={{ fontSize: "clamp(1.75rem, 1.2rem + 1.8vw, 2.35rem)" }}>Ôn tập</h1>
        {stats && stats.streak > 0 && (
          <span className="inline-flex items-center gap-1 px-3 h-10 rounded-full font-extrabold text-sm" style={{ background: "linear-gradient(135deg,#FDBA74,#F97316)", color: "#fff" }} title="Chuỗi ngày ôn">
            🔥 {stats.streak}
          </span>
        )}
        <SoundToggle />
      </div>

      <section className="p-4 sm:p-5 flex flex-col gap-4" style={{ borderRadius: 28, background: "linear-gradient(160deg, #46332A, #2E221A)", color: "#FBF4EA" }} aria-label="Mục tiêu hôm nay">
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
            <p className="text-lg font-bold">{conThieu > 0 ? `Còn ${conThieu} XP` : "Đạt mục tiêu! 🎉"}</p>
            {dueCount > 0 && <p className="text-sm" style={{ color: "#E2D2BE" }}>{dueCount} từ đến hạn</p>}
          </div>
        </div>
        <div className="grid gap-3 grid-cols-[1fr_auto_auto]">
          <button
            type="button"
            onClick={() => setView("session")}
            disabled={thuTuPhien.length === 0}
            className="hw-3d hw-big-btn disabled:opacity-50"
            style={{ background: "linear-gradient(135deg,#F6B886,#F0A36B)", color: "#2B2118", "--edge": "#B9693A" } as React.CSSProperties}
          >
            {thuTuPhien.length === 0 && caiDat.review.pick === "hard" ? "Chưa có từ hay sai" : `Ôn ${soTuPhien || 10} từ`}
          </button>
          <button
            type="button"
            onClick={() => setView("quick")}
            disabled={words.length === 0}
            className="hw-3d hw-big-btn disabled:opacity-50"
            style={{ width: "auto", background: "#3F2F25", color: "#FBF4EA", border: "2px solid #6B5442", "--edge": "#1E1610" } as React.CSSProperties}
            aria-label="Ôn nhanh 1 phút"
          >
            <Timer size={18} /> 1 phút
          </button>
          <button
            type="button"
            onClick={() => setMoCaiDat(true)}
            className="hw-3d relative flex items-center justify-center rounded-full"
            style={{ width: 52, background: "#3F2F25", color: "#FBF4EA", border: "2px solid #6B5442", "--edge": "#1E1610" } as React.CSSProperties}
            aria-label="Tuỳ chỉnh Ôn"
            title="Tuỳ chỉnh Ôn"
          >
            <Settings2 size={20} />
            {reviewCustomised(caiDat) && <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 rounded-full" style={{ background: "#F0A36B" }} />}
          </button>
        </div>
        <p className="text-xs -mt-1" style={{ color: "#E2D2BE" }}>{reviewSummary(caiDat)}</p>
        <VocabSettingsSheet open={moCaiDat} onClose={() => setMoCaiDat(false)} section="review" />
      </section>

      <p className="text-xs font-extrabold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>Thử thách</p>
      <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 pb-1">
        <GameCard
          onClick={() => setView("match")}
          mau={GAME_COLORS.match.c}
          icon={<><rect x="3" y="3" width="7" height="7" rx="2" /><rect x="14" y="14" width="7" height="7" rx="2" /><path d="M10 7h4a3 3 0 013 3v4" /></>}
          ten="Ghép cặp tốc độ"
          chip={best ? <><Trophy size={12} /> {(best / 1000).toFixed(1).replace(".", ",")}s</> : undefined}
        />
        <GameCard
          onClick={() => setView("synonym")}
          mau={GAME_COLORS.synonym.c}
          icon={<><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5M8 11h6" /></>}
          ten="Săn từ đồng nghĩa"
          chip="Part 7"
        />
        <GameCard
          onClick={() => setView("daily")}
          nhan={daily && !daily.mine ? "Mới" : undefined}
          mau={GAME_COLORS.daily.c}
          icon={<><rect x="3" y="4" width="18" height="17" rx="3" /><path d="M3 9h18M8 2v4M16 2v4M9 15h6" /></>}
          ten="Từ của ngày"
          chip={dailyChip}
        />
        <GameCard
          onClick={() => setView("wordform")}
          mau={GAME_COLORS.wordform.c}
          icon={<><path d="M4 7h10M4 12h7M4 17h10" /><path d="M17 9l3 3-3 3" /></>}
          ten="Chọn dạng từ"
          chip={stats?.bestWordform ? <><Trophy size={12} /> {stats.bestWordform}</> : "Part 5"}
        />
        <GameCard
          onClick={() => setView("rain")}
          mau={GAME_COLORS.rain.c}
          icon={<><path d="M7 3v5M12 6v7M17 3v5M7 14v3M17 12v4" /><path d="M4 21h16" /></>}
          ten="Mưa từ"
          chip={stats?.bestRain ? <><Trophy size={12} /> {stats.bestRain}</> : undefined}
        />
        {SOON.map((g) => (
          <div key={g.t} className="p-4 flex flex-col gap-1.5" style={{ borderRadius: 24, background: "var(--bg-secondary)", border: "1.5px dashed var(--border)", minHeight: 128 }}>
            <span className="self-start text-[11px] font-extrabold px-2 py-0.5 rounded-full" style={{ background: "var(--bg-elevated)", color: "var(--text-muted)" }}>Sắp có</span>
            <span className="font-bold text-sm">{g.t}</span>
            <span className="text-xs" style={{ color: "var(--text-muted)" }}>{g.d}</span>
          </div>
        ))}
      </div>

      <Link href="/journal/vocab/xep-hang" className="p-4 flex flex-col gap-2.5" style={{ borderRadius: 24, background: "var(--bg-elevated)", border: "1px solid var(--border)", color: "var(--text-primary)" }}>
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

      <ProgressSection />
    </div>
  );
}
