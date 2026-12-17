"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { useHomework } from "@/hooks/firebase/useHomework";
import { useAutoDoneOnMount } from "@/lib/homework/client";
import { useGoal } from "@/hooks/firebase/useGoal";
import { useSubmissions } from "@/hooks/firebase/useSubmissions";
import { useDayLinks } from "@/hooks/firebase/useDayLinks";
import { useHwFiles } from "@/hooks/firebase/useHwFiles";
import { useHwViewed } from "@/hooks/firebase/useHwViewed";
import type { Homework } from "@/lib/firebase/types";
import { EXAM_LABEL, goalExamType, goalTotal } from "@/lib/exam-goal";
import { RoadmapTodayBlock, roadmapLeft, useRoadmapToday } from "@/components/roadmap/TodayBlock";
import { SavedReviewMission, savedReviewLeft, useSavedReviewDue } from "@/components/vocab/home/SavedReviewMission";
import { IntentLink as Link } from "@/components/shared/IntentLink";
import { isPack } from "@/lib/vocab/hw-pack";
import { HwCard, SECTIONS, calcHwIsDone, today, usePackStatus } from "./HwCard";

// ─── Panel ───────────────────────────────────────────────────────────────────

/**
 * Nhiệm vụ: lộ trình AI hôm nay + BTVN thầy giao (kèm nộp bằng chứng).
 *
 * Trước nằm ở trang riêng /journal/vocab; nay là cột trái của trang Sổ từ
 * vựng (/journal/vocab chỉ còn chuyển hướng). Không có mã học viên thì chỉ
 * còn khối lộ trình — trang cha tự ẩn cả cột khi khối đó cũng không có gì.
 *
 * Trên điện thoại cột này nằm trên Sổ từ và thu gọn được (nhớ trên máy);
 * desktop luôn mở vì đã có cột riêng.
 */

export function MissionsPanel({
  studentCode,
  onOpenChange,
}: {
  studentCode: string | null;
  /** Báo số việc còn dang dở (BTVN + lộ trình + ôn từ) khi đã tải xong */
  onOpenChange?: (open: number) => void;
}) {
  const code = studentCode ?? undefined;
  const { homework, loading: hwLoading } = useHomework(code);
  const { goal, loading: goalLoading } = useGoal(code);
  const { submissions, loading: subLoading } = useSubmissions(code);
  const { dayLinks } = useDayLinks(code);
  const { hwFiles } = useHwFiles(code);
  const { hwViewed } = useHwViewed(code);
  // Đối chiếu bài làm trong web → tự đánh dấu các mục lấy từ kho bài.
  useAutoDoneOnMount(!!studentCode);
  const packs = usePackStatus(!!studentCode && homework.some((h) => SECTIONS.some((s) => (h[s] ?? []).some((it) => isPack(it)))));
  // Thẻ đang ăn mừng: giữ ở nhóm "Cần làm" thêm chút cho kịp hiệu ứng
  const [holding, setHolding] = useState<Set<string>>(new Set());
  const [showDone, setShowDone] = useState(false);
  const [justDone, setJustDone] = useState(0);
  const calm = useReducedMotion();
  const celebrate = useCallback((id: string, on: boolean) => {
    setHolding((h) => {
      const n = new Set(h);
      if (on) n.add(id);
      else n.delete(id);
      return n;
    });
    if (!on) {
      setJustDone((k) => k + 1);
    }
  }, []);
  const loading = !!studentCode && (hwLoading || goalLoading || subLoading);

  const td = today();
  const currentHw = homework.find(
    hw => hw.date <= td && (!hw.endDate || hw.endDate >= td)
  ) ?? homework[0];

  // ── Summary stats (mirrors /journal/progress logic) ───────────────────
  const dlMap = dayLinks as Record<string, { link?: string }>;
  const hwTotal    = homework.length;
  const hwDone     = homework.filter(hw => calcHwIsDone(hw, submissions, dlMap)).length;
  const hwOverdue  = homework.filter(hw => {
    const deadline = hw.endDate ?? hw.date;
    return deadline < td && !calcHwIsDone(hw, submissions, dlMap);
  }).length;
  const hwOpen = hwTotal - hwDone;

  // Tổng việc hôm nay cho thẻ tiêu đề + huy hiệu ở tab
  const roadmap = useRoadmapToday();
  const saved = useSavedReviewDue();
  const rm = roadmapLeft(roadmap);
  const svLeft = savedReviewLeft(saved);
  const hw = studentCode ? { open: hwOpen, total: hwTotal } : { open: 0, total: 0 };
  const open = hw.open + rm.left + (svLeft ?? 0);
  const total = hw.total + rm.total + (svLeft === null ? 0 : 1);
  const ready = !loading && roadmap !== undefined;
  useEffect(() => {
    if (ready) onOpenChange?.(open);
  }, [ready, open, onOpenChange]);

  return (
    <section aria-labelledby="missions-heading" className="min-w-0">
      {/* Thẻ tiêu đề màu cam: phân biệt với khu Sổ từ (xanh) */}
      <div className="rounded-[20px] px-4 py-4 sm:px-5 mb-4 flex flex-col gap-3" style={{ background: "#F6E3D6", border: "1.5px solid #E9B898" }}>
        <div className="flex items-center gap-3">
          <span className="shrink-0 flex items-center justify-center rounded-[14px]" style={{ width: 46, height: 46, background: "#C4622D" }} aria-hidden="true">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="M9 11l3 3 8-8" /><path d="M20 12v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h9" /></svg>
          </span>
          <div className="flex-1 min-w-0">
            <h2 id="missions-heading" className="text-2xl lg:text-[28px] leading-tight font-bold" style={{ fontFamily: "var(--font-hand)", color: "#8A3B12" }}>
              Nhiệm vụ hôm nay
            </h2>
            <p className="text-[13px] lg:text-sm mt-0.5" style={{ color: "#6B4A33" }}>
              {!ready
                ? "Đang tải…"
                : [
                    total === 0 ? "Chưa có việc nào" : open > 0 ? `Còn ${open} việc` : "Đã xong hết việc hôm nay",
                    hw.total > 0 ? `BTVN ${hwDone}/${hw.total} xong` : null,
                    studentCode && hwOverdue > 0 ? `${hwOverdue} quá hạn` : null,
                    goalTotal(goal) !== null ? `Mục tiêu ${EXAM_LABEL[goalExamType(goal)]} ${goalTotal(goal)}` : null,
                  ]
                    .filter(Boolean)
                    .join(" · ")}
            </p>
          </div>
        </div>
        {ready && total > 0 && (
          <div className="h-2 rounded-full overflow-hidden" style={{ background: "#EBC9B2" }} role="progressbar" aria-label="Tiến độ nhiệm vụ hôm nay" aria-valuemin={0} aria-valuemax={total} aria-valuenow={total - open}>
            <div className="h-full rounded-full" style={{ width: `${((total - open) / total) * 100}%`, background: "#C4622D", transition: "width .4s" }} />
          </div>
        )}
      </div>

      <div id="missions-body">
        {/* Việc của lộ trình AI, đặt TRÊN khối BTVN: bài thầy giao có hạn nộp nên
            học viên vốn đã đi tìm, còn lộ trình là việc hằng ngày — để dưới là bị
            cuộn qua. Khối tự ẩn với ai chưa có lộ trình. Lộ trình đọc từ Postgres
            nên không chờ Firebase. */}
        <SavedReviewMission />
        <RoadmapTodayBlock invite={!studentCode} />

        {!studentCode ? null : loading ? (
          <div className="space-y-3 animate-pulse">
            {[...Array(3)].map((_, i) => (
              <div key={i} style={{ height: 72, background: "var(--border)", borderRadius: 16 }} />
            ))}
          </div>
        ) : (
          <>
            {homework.length === 0 ? (
              <div style={{ padding: "2rem 1.5rem", textAlign: "center", borderRadius: 18, border: "1px solid var(--border,#DDD0BC)", background: "var(--bg-elevated,#FBF7F2)" }}>
                <p style={{ fontWeight: 600, color: "var(--text-primary,#2C1E0F)" }}>Chưa có bài tập</p>
                <p style={{ fontSize: ".82rem", color: "#6B5744", marginTop: ".4rem" }}>Bài tập sẽ xuất hiện khi giáo viên giao.</p>
              </div>
            ) : (() => {
              const isDoneHw = (hw: Homework) => calcHwIsDone(hw, submissions, dlMap);
              const active = homework.filter((hw) => !isDoneHw(hw) || holding.has(hw.id));
              const done = homework.filter((hw) => isDoneHw(hw) && !holding.has(hw.id));
              // Bài xong quá 30 ngày chỉ còn ở trang Tiến độ
              const cutoff = new Date(Date.parse(td) - 30 * 86_400_000).toISOString().slice(0, 10);
              const doneRecent = done.filter((hw) => (hw.endDate ?? hw.date) >= cutoff);
              const doneOld = done.length - doneRecent.length;
              const card = (hw: Homework) => (
                <HwCard
                  hw={hw}
                  isCurrent={hw === currentHw}
                  studentCode={studentCode}
                  submitted={!!submissions[hw.date]?.ticked}
                  submittedUrl={submissions[hw.date]?.url}
                  dayLinkUrl={dlMap[hw.id]?.link}
                  onCelebrate={celebrate}
                  allSubmissions={submissions}
                  hwFilesForHw={hwFiles[hw.id] ?? {}}
                  hwViewedForHw={hwViewed[hw.id]}
                  packs={packs}
                />
              );
              return (
                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                  <p style={{ fontSize: 11, fontWeight: 800, letterSpacing: ".07em", color: "#5E4B38" }}>
                    BÀI THẦY GIAO{active.length ? ` · ${active.length} CẦN LÀM` : ""}
                  </p>
                  {active.length === 0 && (
                    <div style={{ padding: "1rem", borderRadius: 18, background: "#E6EFE8", color: "#2F5A3B", fontWeight: 700, fontSize: 14, textAlign: "center" }}>
                      Đã xong hết bài thầy giao. Giỏi lắm!
                    </div>
                  )}
                  <AnimatePresence initial={false}>
                    {active.map((hw) => (
                      <motion.div
                        key={hw.id}
                        layout={!calm}
                        initial={calm ? false : { opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={calm ? { opacity: 0 } : { opacity: 0, scale: 0.94, height: 0, marginTop: -12, transition: { duration: 0.35, ease: [0.4, 0, 0.2, 1] } }}
                        transition={{ duration: 0.3, ease: [0.4, 0, 0.2, 1] }}
                      >
                        {card(hw)}
                      </motion.div>
                    ))}
                  </AnimatePresence>

                  {done.length > 0 && (
                    <motion.div layout={!calm} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                      <button
                        type="button"
                        onClick={() => setShowDone((v) => !v)}
                        aria-expanded={showDone}
                        style={{ all: "unset", boxSizing: "border-box", width: "100%", minHeight: 48, borderRadius: 14, background: "#E6EFE8", padding: "12px 14px", display: "flex", gap: 10, alignItems: "center", cursor: "pointer" }}
                      >
                        <span aria-hidden="true" style={{ width: 24, height: 24, borderRadius: "50%", background: "#4A7C59", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 800 }}>✓</span>
                        <span style={{ flex: 1, fontWeight: 700, fontSize: 14, color: "#2F5A3B" }}>Đã xong · {doneRecent.length} bài{doneOld > 0 ? " (30 ngày)" : ""}</span>
                        <AnimatePresence>
                          {justDone > 0 && !showDone && (
                            <motion.span
                              key={justDone}
                              initial={calm ? false : { scale: 0.4, opacity: 0 }}
                              animate={{ scale: [1.25, 1], opacity: 1 }}
                              exit={{ opacity: 0 }}
                              transition={{ duration: 0.4 }}
                              style={{ fontSize: 12, fontWeight: 800, color: "#fff", background: "#4A7C59", borderRadius: 99, padding: "1px 7px" }}
                            >
                              +1
                            </motion.span>
                          )}
                        </AnimatePresence>
                        <span style={{ fontSize: 13, fontWeight: 700, color: "#2F5A3B" }}>{showDone ? "Ẩn ▴" : "Xem ▾"}</span>
                      </button>
                      <AnimatePresence initial={false}>
                        {showDone && (
                          <motion.div
                            key="done-list"
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: calm ? 0 : 0.28, ease: [0.4, 0, 0.2, 1] }}
                            style={{ overflow: "hidden", display: "flex", flexDirection: "column", gap: 10 }}
                          >
                            {doneRecent.map((hw) => (
                              <div key={hw.id}>{card(hw)}</div>
                            ))}
                            <Link
                              href="/journal/progress"
                              style={{ minHeight: 48, borderRadius: 12, border: "1px solid var(--border,#DDD0BC)", background: "var(--bg-elevated,#FBF7F2)", color: "#4A3A2A", fontWeight: 700, fontSize: 14, display: "flex", alignItems: "center", justifyContent: "center", textDecoration: "none" }}
                            >
                              {doneOld > 0 ? `Xem cả ${doneOld} bài cũ hơn ở Tiến độ ›` : "Xem tất cả bài đã giao ở Tiến độ ›"}
                            </Link>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </motion.div>
                  )}
                </div>
              );
            })()}
          </>
        )}
      </div>
    </section>
  );
}
