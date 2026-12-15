"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useProfile } from "@/hooks/useProfile";
import { useVocabWords } from "@/hooks/useVocabWords";
import { useDecks } from "@/hooks/useDecks";
import { useVocabQueue } from "@/hooks/useVocabQueue";
import { PageHeading } from "@/components/journal/paper/PageHeading";
import SessionRunner, { fromWordRow } from "@/components/vocab/session/SessionRunner";
import LookupBox from "@/components/vocab/home/LookupBox";
import TodayCard from "@/components/vocab/home/TodayCard";
import WordsTab from "@/components/vocab/home/WordsTab";
import DecksTab from "@/components/vocab/home/DecksTab";
import LibraryTab from "@/components/vocab/home/LibraryTab";
import { MissionsPanel } from "@/components/journal/missions/MissionsPanel";
import { prefetchRoadmapToday, useRoadmapTodayVisible } from "@/components/roadmap/TodayBlock";
import { getGameStats, tagWordLevels, thuTuOn, wordIsDue, type GameStats, type WordRow } from "@/lib/vocab/client";
import { useVocabSettings } from "@/lib/vocab/useVocabSettings";
import { sharedJson } from "@/lib/shared-fetch";
import { MUC_TIEU_ON, START_REVIEW_EVENT } from "@/components/vocab/home/SavedReviewMission";

type Tab = "words" | "decks" | "library";

/**
 * Nhiệm vụ & Từ vựng — desktop hai cột, điện thoại xếp chồng:
 *   - Trái: Nhiệm vụ (lộ trình AI hôm nay + BTVN thầy giao) — MissionsPanel.
 *     Chưa có mã học viên thì chỉ còn lộ trình; không có cả lộ trình thì bỏ
 *     hẳn cột này, trang về một cột như Sổ từ vựng cũ.
 *   - Phải: Sổ từ — tra từ, "Ôn 10 từ", tab Từ đã lưu / Bộ thẻ / Thư viện.
 */
export default function VocabPage() {
  const { profile, loading: profileLoading } = useProfile();
  // Lộ trình hôm nay không cần hồ sơ (server biết user): tải song song ngay.
  useEffect(() => { prefetchRoadmapToday(); }, []);
  // Khoá 0 trở lên dùng đủ sổ; tài khoản miễn phí chỉ thấy Thư viện (bị khoá).
  const [canUse, setCanUse] = useState<boolean | null>(null);
  useEffect(() => {
    sharedJson<{ canUse?: boolean }>("/api/vocab/access", { maxAgeMs: 60_000 })
      .then((j) => setCanUse(!!j.canUse))
      .catch(() => setCanUse(true));
  }, []);
  const { words: rows, loading: vocabLoading } = useVocabWords(canUse === true);
  const { decks } = useDecks();
  const { cho: choGui, day: thuGuiLai } = useVocabQueue();
  const studentCode = profile?.studentCode ?? null;
  const roadmapVisible = useRoadmapTodayVisible(!profileLoading && !studentCode);
  const showMissions = !!studentCode || roadmapVisible === true;
  // Cho phép mở thẳng một tab: /journal/vocab?tab=decks. Đọc lúc khởi tạo là
  // an toàn: lần render đầu (cả trên server) luôn là khung chờ, chưa vẽ tab.
  const [tab, setTab] = useState<Tab>(() => {
    if (typeof window === "undefined") return "words";
    const t = new URLSearchParams(window.location.search).get("tab");
    return t === "decks" || t === "library" ? t : "words";
  });
  const [study, setStudy] = useState<{ words: WordRow[]; title: string } | null>(null);
  const [levels, setLevels] = useState<Record<string, string>>({});

  const words = useMemo(
    () => rows.map((w) => (w.level || !levels[w.wordKey] ? w : { ...w, level: levels[w.wordKey] })),
    [rows, levels]
  );

  // Gắn cấp độ cho từ chưa có cấp — mỗi từ chỉ gắn một lần cho cả hệ thống.
  const daGan = useRef(new Set<string>());
  useEffect(() => {
    const thieu = rows.filter((w) => !w.level && !daGan.current.has(w.wordKey)).slice(0, 120);
    if (!thieu.length) return;
    thieu.forEach((w) => daGan.current.add(w.wordKey));
    let huy = false;
    (async () => {
      for (let i = 0; i < thieu.length && !huy; i += 40) {
        try {
          const r = await tagWordLevels(thieu.slice(i, i + 40).map((w) => w.word));
          if (!huy) setLevels((m) => ({ ...m, ...r.levels }));
          if (r.message) break; // hết lượt — để lần sau
        } catch {
          break;
        }
      }
    })();
    return () => {
      huy = true;
    };
  }, [rows]);

  const due = useMemo(
    () =>
      words
        .filter(wordIsDue)
        .sort((a, b) => (a.dueAt ? new Date(a.dueAt).getTime() : 0) - (b.dueAt ? new Date(b.dueAt).getTime() : 0)),
    [words]
  );
  const caiDat = useVocabSettings();
  const thuTu = useMemo(() => thuTuOn(words, caiDat.review.pick), [words, caiDat.review.pick]);
  const soTuPhien = caiDat.review.size === 0 ? thuTu.length : Math.min(caiDat.review.size, thuTu.length);
  // XP từ vựng hôm nay + chuỗi ngày; tải lại khi vừa ôn xong
  const [gstats, setGstats] = useState<GameStats | null>(null);
  useEffect(() => {
    if (!canUse || study) return;
    getGameStats().then(setGstats).catch(() => undefined);
  }, [canUse, study]);
  const mastered = words.filter((w) => w.mastered).length;

  function startStudy(list: WordRow[], title = "Ôn từ vựng") {
    if (list.length) setStudy({ words: list, title });
  }

  // "Bắt đầu" ở nhiệm vụ "Ôn 10 từ đã lưu hôm nay" (cột Nhiệm vụ) → mở phiên ôn
  const phienOn = useRef<() => void>(() => undefined);
  useEffect(() => {
    phienOn.current = () =>
      startStudy(thuTu.slice(0, Math.max(MUC_TIEU_ON, soTuPhien)), `Ôn ${MUC_TIEU_ON} từ đã lưu`);
  });
  useEffect(() => {
    const on = () => phienOn.current();
    window.addEventListener(START_REVIEW_EVENT, on);
    return () => window.removeEventListener(START_REVIEW_EVENT, on);
  }, []);

  /** Trang có cột Nhiệm vụ: tiêu đề chung + lưới hai cột từ 1024px. */
  function withMissions(note: string, right: ReactNode) {
    if (!showMissions) return null;
    return (
      <div className="flex flex-col gap-5">
        <PageHeading title="Nhiệm vụ & Từ vựng" note={note} />
        <div className="grid gap-8 lg:gap-6 lg:grid-cols-2 items-start">
          <MissionsPanel studentCode={studentCode} />
          <section aria-labelledby="sotu-heading" className="flex flex-col gap-5 min-w-0">
            <h2 id="sotu-heading" className="text-[17px] font-bold -mb-2" style={{ color: "var(--text-primary)" }}>
              Sổ từ
            </h2>
            {right}
          </section>
        </div>
      </div>
    );
  }

  if (profileLoading || vocabLoading || canUse === null) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-10 w-48 rounded-lg" style={{ background: "var(--border)" }} />
        <div className="h-16 rounded-2xl" style={{ background: "var(--border)" }} />
        <div className="h-24 rounded-2xl" style={{ background: "var(--border)" }} />
        <div className="h-72 rounded-2xl" style={{ background: "var(--border)" }} />
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="text-center py-12">
        <p className="font-semibold">Chưa có hồ sơ học viên</p>
      </div>
    );
  }

  if (!canUse) {
    const locked = (
      <>
        <div className="rounded-2xl p-5 flex flex-col sm:flex-row gap-4 sm:items-center" style={{ background: "var(--bg-elevated)", border: "1.5px solid var(--accent-primary)" }}>
          <div className="flex-1">
            <p className="font-bold" style={{ color: "var(--text-primary)" }}>🔒 Sổ từ vựng dành cho học viên Khoá 0 trở lên</p>
            <p className="text-sm mt-1" style={{ color: "var(--text-muted)" }}>
              Đăng ký Gói Tự luyện để thêm các bộ dưới đây vào sổ, ôn theo lịch nhắc và chơi game từ vựng.
            </p>
          </div>
          <Link
            href="/course/khoa-0"
            className="rounded-lg px-4 text-sm font-bold flex items-center justify-center"
            style={{ minHeight: 44, background: "var(--accent-primary)", color: "#fff" }}
          >
            Xem Gói Tự luyện
          </Link>
        </div>
        <LibraryTab />
      </>
    );
    return (
      withMissions("Bài thầy giao và thư viện bộ từ vựng TOEIC soạn sẵn", locked) ?? (
        <div className="flex flex-col gap-5 max-w-5xl">
          <PageHeading title="Sổ từ vựng" note="Thư viện bộ từ vựng TOEIC soạn sẵn" />
          {locked}
        </div>
      )
    );
  }

  // Phiên ôn chiếm trọn màn hình để tập trung, thoát là về đúng chỗ cũ.
  if (study) {
    return (
      <div className="py-2">
        <SessionRunner
          title={study.title}
          words={study.words.map(fromWordRow)}
          pool={words.map(fromWordRow)}
          onExit={() => setStudy(null)}
        />
      </div>
    );
  }

  const tabBtn = (id: Tab, label: string) => (
    <button
      key={id}
      type="button"
      role="tab"
      aria-selected={tab === id}
      onClick={() => setTab(id)}
      className="px-4 text-[15px] font-bold -mb-px"
      style={{
        minHeight: 48,
        color: tab === id ? "var(--accent-primary)" : "var(--text-muted)",
        borderBottom: `3px solid ${tab === id ? "var(--accent-primary)" : "transparent"}`,
      }}
    >
      {label}
    </button>
  );

  const note =
    words.length === 0
      ? "Chưa có từ nào — tra từ đầu tiên ở ô bên dưới."
      : `${words.length} từ · ${decks.length} bộ thẻ · ${mastered} đã thuộc`;

  const notebook = (
    <>
      {choGui > 0 && (
        <div className="rounded-xl px-4 py-3 flex items-center gap-3 flex-wrap" style={{ background: "rgba(196,98,45,.08)", border: "1px solid rgba(196,98,45,.25)" }}>
          <span className="text-sm flex-1" style={{ color: "var(--text-primary)" }}>
            {choGui} kết quả ôn chưa gửi được vì mạng trục trặc — đang giữ trên máy bạn.
          </span>
          <button onClick={thuGuiLai} className="px-3 py-1.5 rounded-lg text-xs font-bold" style={{ background: "var(--accent-primary)", color: "#fff" }}>
            Thử gửi lại
          </button>
        </div>
      )}

      <LookupBox words={words} decks={decks} onStudyWord={(w) => startStudy([w], w.word)} />

      {words.length > 0 && (
        <TodayCard
          dueCount={due.length}
          todayXp={gstats?.todayXp ?? 0}
          goal={gstats?.goal ?? 50}
          streak={gstats?.streak ?? 0}
          size={soTuPhien}
          onStart={() => startStudy(thuTu, `Ôn ${soTuPhien} từ`)}
        />
      )}

      <div role="tablist" aria-label="Khu vực" className="flex gap-1 overflow-x-auto" style={{ borderBottom: "1.5px solid var(--border)" }}>
        {tabBtn("words", `Từ đã lưu · ${words.length}`)}
        {tabBtn("decks", `Bộ thẻ · ${decks.length}`)}
        {tabBtn("library", "Thư viện")}
      </div>

      {tab === "words" && <WordsTab words={words} decks={decks} onStudy={(list) => startStudy(list, "Học các từ đã chọn")} />}

      {tab === "decks" && <DecksTab words={words} decks={decks} onStudy={(list, title) => startStudy(list, title)} />}

      {tab === "library" && <LibraryTab />}
    </>
  );

  return (
    withMissions(note, notebook) ?? (
      <div className="flex flex-col gap-5 max-w-5xl">
        <PageHeading title="Sổ từ vựng" note={note} />
        {notebook}
      </div>
    )
  );
}
