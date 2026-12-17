"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useProfile } from "@/hooks/useProfile";
import { useVocabWords } from "@/hooks/useVocabWords";
import { useDecks } from "@/hooks/useDecks";
import { useVocabQueue } from "@/hooks/useVocabQueue";
import SessionRunner, { fromWordRow } from "@/components/vocab/session/SessionRunner";
import LookupBox from "@/components/vocab/home/LookupBox";
import NotebookHeader, { BookIcon, SO_TU } from "@/components/vocab/home/NotebookHeader";
import WordsTab from "@/components/vocab/home/WordsTab";
import DecksTab from "@/components/vocab/home/DecksTab";
import LibraryTab from "@/components/vocab/home/LibraryTab";
import { MissionsPanel } from "@/components/journal/missions/MissionsPanel";
import { prefetchRoadmapToday, useRoadmapTodayVisible } from "@/components/roadmap/TodayBlock";
import { getGameStats, tagWordLevels, thuTuOn, type GameStats, type WordRow } from "@/lib/vocab/client";
import { useVocabSettings } from "@/lib/vocab/useVocabSettings";
import { sharedJson } from "@/lib/shared-fetch";
import { MUC_TIEU_ON, START_REVIEW_EVENT } from "@/components/vocab/home/SavedReviewMission";

type Tab = "words" | "decks" | "library";
type Pane = "missions" | "notebook";
const CAM = "#C4622D";

const CheckIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M9 11l3 3 8-8" />
    <path d="M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9" />
  </svg>
);

/**
 * Học hôm nay — hai khu có màu riêng: Nhiệm vụ (cam) và Sổ từ (xanh).
 *   - Từ 1024px: hai cột cạnh nhau.
 *   - Dưới 1024px: hai tab lớn, mỗi lúc một khu; mặc định mở Nhiệm vụ khi còn
 *     việc, xong hết thì mở Sổ từ.
 *   - Nhiệm vụ: lộ trình AI hôm nay + ôn từ hằng ngày + BTVN thầy giao (nếu có
 *     mã học viên). HV Gói Tự luyện chưa có lộ trình thấy thẻ mời tạo lộ trình.
 *     Tài khoản miễn phí không có lộ trình: bỏ khu Nhiệm vụ, chỉ còn Sổ từ.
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
  const showMissions = !!studentCode || canUse === true || roadmapVisible === true;
  // Tab trên điện thoại/tablet: người dùng chọn thì giữ; chưa chọn thì theo số việc còn lại.
  const [missionOpen, setMissionOpen] = useState<number | null>(null);
  const [userPane, setUserPane] = useState<Pane | null>(() => {
    if (typeof window === "undefined") return null;
    const p = new URLSearchParams(window.location.search);
    return p.get("tab") ? "notebook" : p.get("pane") === "missions" ? "missions" : null;
  });
  const pane: Pane = userPane ?? (missionOpen === 0 ? "notebook" : "missions");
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

  /** Trang có khu Nhiệm vụ: hai tab dưới 1024px, hai cột từ 1024px. */
  function withMissions(right: ReactNode, soTu: number | null) {
    if (!showMissions) return null;
    const tabBtn = (id: Pane, label: string, icon: ReactNode, badge: ReactNode, mau: string) => {
      const on = pane === id;
      return (
        <button
          type="button"
          role="tab"
          id={`pane-${id}`}
          aria-selected={on}
          aria-controls={`panel-${id}`}
          onClick={() => {
            setUserPane(id);
            window.scrollTo({ top: 0 });
          }}
          className="rounded-[14px] flex items-center justify-center gap-2 text-[15px] sm:text-base"
          style={{ minHeight: 52, background: on ? mau : "transparent", color: on ? "#fff" : mau, fontWeight: on ? 800 : 700 }}
        >
          {icon}
          {label}
          {badge}
        </button>
      );
    };
    return (
      <div className="flex flex-col gap-4">
        <div role="tablist" aria-label="Khu" className="lg:hidden grid grid-cols-2 gap-1.5 p-[5px] rounded-[18px]" style={{ background: "var(--bg-secondary, #E9DFD0)" }}>
          {tabBtn(
            "missions",
            "Nhiệm vụ",
            <CheckIcon />,
            missionOpen ? (
              <span className="rounded-full px-2 text-xs font-extrabold" style={pane === "missions" ? { background: "#fff", color: CAM } : { background: CAM, color: "#fff" }}>
                {missionOpen}
              </span>
            ) : null,
            pane === "missions" ? CAM : "#A24E20"
          )}
          {tabBtn(
            "notebook",
            "Sổ từ",
            <BookIcon size={18} />,
            soTu ? <span className="text-xs font-semibold" style={{ opacity: 0.8 }}>{soTu}</span> : null,
            SO_TU
          )}
        </div>
        <div className="grid gap-8 lg:gap-6 lg:grid-cols-2 items-start">
          <div id="panel-missions" role="tabpanel" aria-labelledby="pane-missions" className={`min-w-0 ${pane === "missions" ? "" : "hidden lg:block"}`}>
            <MissionsPanel studentCode={studentCode} onOpenChange={setMissionOpen} />
          </div>
          <div id="panel-notebook" role="tabpanel" aria-labelledby="pane-notebook" className={`flex-col gap-4 min-w-0 ${pane === "notebook" ? "flex" : "hidden lg:flex"}`}>
            {right}
          </div>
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
        <NotebookHeader title="Sổ từ vựng" note="Thư viện bộ từ vựng TOEIC soạn sẵn" />
        <div className="rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row gap-3 sm:gap-4 sm:items-center" style={{ background: "#3A2A1F", color: "#FBF4EA" }}>
          <div className="flex-1">
            <p className="font-extrabold">Mở khoá sổ từ cá nhân</p>
            <p className="text-sm mt-1 leading-relaxed" style={{ color: "#E2D2BE" }}>
              Đăng ký Gói Tự luyện để lưu từ gặp khi luyện đề, thêm các bộ dưới đây vào sổ, ôn theo lịch nhắc và chơi game từ vựng.
            </p>
          </div>
          <Link
            href="/course/khoa-0"
            className="rounded-xl px-5 font-extrabold flex items-center justify-center"
            style={{ minHeight: 48, background: "#F0A36B", color: "#2B2118" }}
          >
            Xem Gói Tự luyện
          </Link>
        </div>
        <LibraryTab />
      </>
    );
    return withMissions(locked, null) ?? <div className="flex flex-col gap-4 max-w-5xl">{locked}</div>;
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
        color: tab === id ? SO_TU : "var(--text-muted)",
        borderBottom: `3px solid ${tab === id ? SO_TU : "transparent"}`,
      }}
    >
      {label}
    </button>
  );

  const note =
    words.length === 0
      ? "Chưa có từ nào — tra từ đầu tiên ở ô bên dưới."
      : `${words.length} từ · ${decks.length} bộ · ${mastered} đã thuộc`;

  const notebook = (
    <>
      <NotebookHeader
        note={note}
        stats={
          words.length > 0
            ? {
                todayXp: gstats?.todayXp ?? 0,
                goal: gstats?.goal ?? 50,
                streak: gstats?.streak ?? 0,
                size: soTuPhien,
                onStart: () => startStudy(thuTu, `Ôn ${soTuPhien} từ`),
              }
            : undefined
        }
      />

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

      <div role="tablist" aria-label="Khu vực" className="flex gap-1 overflow-x-auto" style={{ borderBottom: "1.5px solid var(--border)" }}>
        {tabBtn("words", "Từ đã lưu")}
        {tabBtn("decks", `Bộ thẻ · ${decks.length}`)}
        {tabBtn("library", "Thư viện")}
      </div>

      {tab === "words" && <WordsTab words={words} decks={decks} onStudy={(list) => startStudy(list, "Học các từ đã chọn")} />}

      {tab === "decks" && <DecksTab words={words} decks={decks} onStudy={(list, title) => startStudy(list, title)} />}

      {tab === "library" && <LibraryTab />}
    </>
  );

  return withMissions(notebook, words.length) ?? <div className="flex flex-col gap-4 max-w-5xl">{notebook}</div>;
}
