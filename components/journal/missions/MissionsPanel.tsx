"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { useHomework } from "@/hooks/firebase/useHomework";
import { useAutoDoneOnMount } from "@/lib/homework/client";
import { useGoal } from "@/hooks/firebase/useGoal";
import { useSubmissions } from "@/hooks/firebase/useSubmissions";
import { useDayLinks } from "@/hooks/firebase/useDayLinks";
import { saveSubmission, removeSubmission, saveProgress, uploadHomeworkFile, addHwFile, deleteHwFile, deleteOldDayLink } from "@/lib/firebase/helpers";
import { uploadToCloudinary } from "@/lib/cloudinary/upload";
import { useHwFiles } from "@/hooks/firebase/useHwFiles";
import { useHwViewed } from "@/hooks/firebase/useHwViewed";
import type { HwFilesForHw, HwViewed } from "@/lib/firebase/types";
import { awardXp } from "@/lib/xp-client";
import type { Homework } from "@/lib/firebase/types";
import { EXAM_LABEL, goalExamType, goalTotal } from "@/lib/exam-goal";
import { RoadmapTodayBlock, roadmapLeft, useRoadmapToday } from "@/components/roadmap/TodayBlock";
import { SavedReviewMission, savedReviewLeft, useSavedReviewDue } from "@/components/vocab/home/SavedReviewMission";
import { IntentLink as Link } from "@/components/shared/IntentLink";
import { PRACTICE_NAME, isPack, packPath } from "@/lib/vocab/hw-pack";

/** Tiến độ gói Học + Luyện nhớ, khoá `${hwId}:${deckId}` (GET /api/vocab/hw/status). */
type PackStatus = Record<string, { learnDone: boolean; started: boolean; flipped: number; doneModes: string[]; done: boolean }>;

function usePackStatus(enabled: boolean): PackStatus {
  const [packs, setPacks] = useState<PackStatus>({});
  useEffect(() => {
    if (!enabled) return;
    let huy = false;
    fetch("/api/vocab/hw/status", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { packs: {} }))
      .then((d: { packs?: PackStatus }) => !huy && setPacks(d.packs ?? {}))
      .catch(() => {});
    return () => {
      huy = true;
    };
  }, [enabled]);
  return packs;
}

/** "Học ✓ · Luyện nhớ ▬▬ 1/2" — tiến độ gói từ vựng thầy giao */
function PackProgress({ st, modes }: { st: PackStatus[string] | undefined; modes: string[] }) {
  if (!st || (!st.started && st.flipped === 0)) {
    return <span style={{ fontSize: 12, color: "#6B5744" }}>Chưa bắt đầu</span>;
  }
  const n = modes.filter((m) => st.doneModes.includes(m)).length;
  return (
    <span style={{ display: "inline-flex", alignItems: "center", flexWrap: "wrap", gap: 4, fontSize: 12, color: "#6B5744" }}>
      <b style={{ whiteSpace: "nowrap", color: st.learnDone ? "#2F5A3B" : "#6B5744" }}>{st.learnDone ? "Học ✓" : `Học ${st.flipped} thẻ`}</b>
      {(st.learnDone || st.started) && modes.length > 0 && (
        <>
          <span style={{ whiteSpace: "nowrap" }}>· {PRACTICE_NAME}</span>
          {modes.map((m) => (
            <span key={m} aria-hidden="true" style={{ width: 14, height: 6, borderRadius: 9, background: st.doneModes.includes(m) ? "#2F5D80" : "#D9CFC0" }} />
          ))}
          <span>{n}/{modes.length}</span>
        </>
      )}
    </span>
  );
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function today() { return new Date().toISOString().slice(0, 10); }

/** Same logic as calcProgress on /journal/progress page */
function calcHwIsDone(
  hw: import("@/lib/firebase/types").Homework,
  submissions: Record<string, { ticked?: boolean; url?: string }>,
  dayLinks: Record<string, { link?: string }>
): boolean {
  let total = 0;
  for (const sec of (["vocab", "listening", "reading", "practice", "other"] as const)) {
    total += hw[sec]?.length ?? 0;
  }
  if (total === 0) return false;
  let done = 0;
  for (const sec of (["vocab", "listening", "reading", "practice", "other"] as const)) {
    const items = hw[sec] ?? [];
    for (let i = 0; i < items.length; i++) {
      const sub = submissions[`${hw.id}_${sec}_${i}`];
      if (sub?.ticked) done++;
    }
  }
  return done === total;
}

// ─── Section config ───────────────────────────────────────────────────────────

const SECTIONS = ["vocab", "listening", "reading", "practice", "other"] as const;

const LINK_LABEL: Record<string, string> = {
  listening: "Nghe ngay ↗",
  practice:  "Mở đề ↗",
  reading:   "Đọc ngay ↗",
  vocab:     "Xem ngay ↗",
  other:     "Mở link ↗",
};

const SEC_META: Record<string, { label: string; bg: string; color: string; emoji: string }> = {
  vocab:     { label: "Từ vựng",      bg: "rgba(196,98,45,.1)",  color: "#C4622D", emoji: "📖" },
  listening: { label: "Nghe",         bg: "rgba(40,96,168,.1)",  color: "#2860A8", emoji: "🎧" },
  reading:   { label: "Đọc",          bg: "rgba(62,122,82,.1)",  color: "#3E7A52", emoji: "📄" },
  practice:  { label: "Đề luyện thi", bg: "rgba(26,62,128,.08)", color: "#1A3E80", emoji: "✏️" },
  other:     { label: "Khác",         bg: "rgba(160,112,64,.1)", color: "#A07040", emoji: "⭐" },
};

// ─── Homework card ────────────────────────────────────────────────────────────

// ─── Homework card ────────────────────────────────────────────────────────────

function HwCard({
  hw, isCurrent, studentCode, submitted, submittedUrl, dayLinkUrl, onCelebrate, allSubmissions, hwFilesForHw, hwViewedForHw, packs,
}: {
  packs: PackStatus;
  hw: Homework; isCurrent: boolean; studentCode: string;
  submitted: boolean; submittedUrl?: string; dayLinkUrl?: string;
  /** Tick xong việc cuối: true khi bắt đầu ăn mừng, false khi xong (để danh sách giữ thẻ lại tới lúc đó) */
  onCelebrate?: (hwId: string, on: boolean) => void;
  allSubmissions: Record<string, { ticked?: boolean; auto?: boolean }>;
  hwFilesForHw: HwFilesForHw;
  hwViewedForHw?: HwViewed;
}) {
  // Bài đang làm mở sẵn; bài đã xong thì đóng
  const [open, setOpen] = useState(() => isCurrent && !calcHwIsDone(hw, allSubmissions, {}));
  const [showDescMap, setShowDescMap] = useState<Record<string, boolean>>({});
  const [uploading, setUploading] = useState<number | null>(null);
  const [batch, setBatch] = useState<{ index: number; total: number } | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState<{ id: string; url: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [party, setParty] = useState(false);
  const [whyOpen, setWhyOpen] = useState(false);
  const [descFull, setDescFull] = useState<Record<string, boolean>>({});
  const calm = useReducedMotion();
  const partyTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (partyTimer.current) clearTimeout(partyTimer.current);
  }, []);

  // ── Nhận xét của giáo viên (hwViewed/{code}/{hwId}) ──
  const fileNotes = hwViewedForHw?.fileNotes ?? {};
  const generalNote = hwViewedForHw?.note?.trim() ?? "";
  const noteCount = Object.values(fileNotes).filter(n => n?.text?.trim()).length + (generalNote ? 1 : 0);
  const teacherViewed = !!hwViewedForHw?.viewedAt;

  // Per-item check state — initialized from Firebase, persisted on toggle
  const [checked, setChecked] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    for (const sec of SECTIONS) {
      const items = hw[sec] ?? [];
      items.forEach((_, i) => {
        if (allSubmissions[`${hw.id}_${sec}_${i}`]?.ticked) init[`${sec}-${i}`] = true;
      });
    }
    return init;
  });

  // Hệ thống tự đánh dấu (bài làm trong web) về sau khi thẻ đã mở → cập nhật theo.
  // Chỉ THÊM dấu tick, không gỡ: gỡ là việc của học viên.
  useEffect(() => {
    setChecked(prev => {
      let next: Record<string, boolean> | null = null;
      for (const sec of SECTIONS) {
        (hw[sec] ?? []).forEach((_, i) => {
          const k = `${sec}-${i}`;
          if (!prev[k] && allSubmissions[`${hw.id}_${sec}_${i}`]?.ticked) (next ??= { ...prev })[k] = true;
        });
      }
      return next ?? prev;
    });
  }, [allSubmissions, hw]);

  const startDate = new Date(hw.date + "T00:00:00");
  const endDate   = hw.endDate ? new Date(hw.endDate + "T00:00:00") : null;
  const td        = today();

  // Section items count (computed before isDone since isDone depends on checkedCount)
  const sections = SECTIONS.filter(s => (hw[s]?.length ?? 0) > 0);
  const totalItems = sections.reduce((sum, s) => sum + (hw[s]?.length ?? 0), 0);
  const checkedCount = Object.values(checked).filter(Boolean).length;

  // Card status — hoàn thành khi tick đủ tất cả items
  const allItemsChecked = totalItems > 0 && checkedCount === totalItems;
  const isDone    = allItemsChecked;

  // Congrats popup + saveProgress: chỉ fire khi user vừa tick item cuối cùng
  const isMountedRef2 = useRef(false);
  useEffect(() => {
    if (!isMountedRef2.current) { isMountedRef2.current = true; return; }
    if (allItemsChecked) {
      // Trigger Firebase Cloud Function A2 → push notification to admin
      saveProgress(studentCode, hw.date, {
        done: totalItems,
        total: totalItems,
        updatedAt: new Date().toISOString().slice(0, 10),
      }).catch(console.error);
    }
  }, [allItemsChecked]); // eslint-disable-line react-hooks/exhaustive-deps
  const isOverdue = !isDone && hw.date < td && (!hw.endDate || hw.endDate < td);
  const isFuture  = hw.date > td;
  const ringPct = totalItems > 0 ? (checkedCount / totalItems) * 100 : 0;

  const deadline = hw.endDate ?? hw.date;
  const daysLate = isOverdue ? Math.max(1, Math.round((Date.parse(td) - Date.parse(deadline)) / 86_400_000)) : 0;
  const green = isDone || party;
  const tone = green ? "done" : isFuture ? "future" : isCurrent ? "current" : "plain";

  const dateLabel = startDate.toLocaleDateString("vi-VN", { day: "numeric", month: "long" });
  const endLabel  = endDate ? endDate.toLocaleDateString("vi-VN", { day: "numeric", month: "numeric" }) : null;
  const status = green
    ? { text: party && !isDone ? "Xong bài!" : "Hoàn thành", bg: "#CFE2D4", color: "#2F5A3B" }
    : isOverdue
      ? { text: `Quá hạn ${daysLate} ngày`, bg: "#FBE3DF", color: "#A3301F" }
      : isFuture
        ? { text: "Sắp tới", bg: "#EFE7DA", color: "#5E4B38" }
        : endDate
          ? { text: `Hạn ${endDate.toLocaleDateString("vi-VN", { weekday: "short" })} ${endLabel}`, bg: "#F6E3D6", color: "#8A3B12" }
          : null;
  const tile = green
    ? { bg: "#CFE2D4", color: "#2F5A3B" }
    : tone === "current"
      ? { bg: "#F6E3D6", color: "#8A3B12" }
      : isOverdue
        ? { bg: "#FBE3DF", color: "#A3301F" }
        : { bg: "#EFE7DA", color: "#2C1E0F" };
  const cardLook: React.CSSProperties = green
    ? { background: party ? "#E6EFE8" : "#F3F8F4", border: `${party ? 2 : 1}px solid ${party ? "#4A7C59" : "rgba(74,124,89,.35)"}` }
    : tone === "current"
      ? { background: "var(--bg-elevated,#FBF7F2)", border: "2px solid #C4622D", boxShadow: "0 6px 18px rgba(196,98,45,.14)" }
      : tone === "future"
        ? { background: "transparent", border: "1.5px dashed #CDBEA8" }
        : { background: "var(--bg-elevated,#FBF7F2)", border: "1px solid var(--border,#DDD0BC)" };

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    if (fileInputRef.current) fileInputRef.current.value = "";

    let successCount = 0;
    const failed: string[] = [];

    // Upload lần lượt từng file để tiến trình rõ ràng + không nghẽn mạng
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      setBatch({ index: i + 1, total: files.length });
      setUploading(0);
      try {
        if (file.type.startsWith("video/")) {
          // Video → Cloudinary (không giới hạn dung lượng, tự compress phía server)
          const { url, publicId } = await uploadToCloudinary(file, setUploading);
          await addHwFile(studentCode, hw.id, url, file.name, publicId);
        } else {
          // Ảnh → Firebase Storage (compress trước)
          const imageCompression = (await import("browser-image-compression")).default;
          const finalFile = await imageCompression(file, { maxSizeMB: 1, maxWidthOrHeight: 1920, useWebWorker: true });
          const url = await uploadHomeworkFile(studentCode, hw.id, finalFile, setUploading);
          await addHwFile(studentCode, hw.id, url, file.name);
        }
        successCount++;
      } catch (err) {
        failed.push(`${file.name}: ${(err as Error).message ?? "lỗi"}`);
      }
    }

    setUploading(null);
    setBatch(null);

    if (successCount > 0) await awardXp("homework_submit", { hwDate: hw.date });
    if (failed.length > 0) {
      alert(`${failed.length} file tải lên thất bại:\n${failed.join("\n")}`);
    }
  }

  async function handleDeleteFile(fileId: string, fileUrl: string) {
    setDeleteConfirm(null);
    if (fileId === "__legacy__") {
      await deleteOldDayLink(studentCode, hw.id, hw.date, fileUrl);
    } else {
      const publicId = hwFilesForHw[fileId]?.publicId;
      await deleteHwFile(studentCode, hw.id, fileId, fileUrl, publicId);
    }
  }

  function toggleItem(sec: typeof SECTIONS[number], i: number) {
    // Gói Học + Luyện nhớ chỉ được hệ thống tick khi làm xong — không tick tay.
    if (isPack(hw[sec]?.[i])) return;
    const key = `${sec}-${i}`;
    const fbKey = `${hw.id}_${sec}_${i}`;
    const newVal = !checked[key];
    setChecked(prev => ({ ...prev, [key]: newVal }));
    // Bỏ override thủ công để hướng dẫn bám lại trạng thái tick (tick xong thì thu lại)
    setShowDescMap(prev => {
      const descKey = `${key}-desc`;
      if (!(descKey in prev)) return prev;
      const next = { ...prev };
      delete next[descKey];
      return next;
    });
    if (newVal) {
      try { navigator.vibrate?.(12); } catch {}
      // Tick việc cuối: giữ thẻ lại trong danh sách để kịp ăn mừng rồi mới chuyển vào "Đã xong".
      if (totalItems > 0 && checkedCount + 1 === totalItems) {
        onCelebrate?.(hw.id, true);
        setParty(true);
        partyTimer.current = setTimeout(() => {
          setParty(false);
          onCelebrate?.(hw.id, false);
        }, calm ? 700 : 1700);
      }
      saveSubmission(studentCode, fbKey, { ticked: true, updatedAt: new Date().toISOString() });
    } else {
      removeSubmission(studentCode, fbKey);
    }
  }

  const CONF = ["#C4622D", "#2F5D80", "#E0A93B", "#4A7C59", "#B03A2A"];
  const title = hw.title || `${dateLabel}${endLabel ? ` → ${endLabel}` : ""}`;

  return (
    <div style={{ ...cardLook, borderRadius: 18, overflow: "hidden", transition: "background .4s, border-color .4s, box-shadow .4s" }}>
      {/* ── Header ── */}
      <button
        type="button"
        onClick={() => setOpen(v => !v)}
        aria-expanded={open}
        style={{ all: "unset", boxSizing: "border-box", width: "100%", cursor: "pointer", padding: "14px", display: "flex", flexDirection: "column", gap: 10, position: "relative" }}
      >
        {party && !calm && CONF.concat(CONF, CONF.slice(0, 4)).map((c, k) => (
          <span
            key={k}
            aria-hidden="true"
            className="hw-confetti"
            style={{
              left: `${6 + k * 4.8}%`, top: 40, width: 8, height: 8, borderRadius: k % 3 ? 2 : 9, background: c,
              animationDelay: `${(k % 4) * 40}ms`,
              ["--dx" as string]: `${(k % 2 ? 1 : -1) * (12 + ((k * 7) % 40))}px`,
              ["--dy" as string]: `${-30 - ((k * 13) % 40)}px`,
            } as React.CSSProperties}
          />
        ))}
        <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
          {/* Ô ngày nhỏ */}
          <div style={{ width: 46, flexShrink: 0, textAlign: "center", borderRadius: 12, padding: "6px 0", background: tile.bg, color: tile.color, transition: "background .4s, color .4s" }}>
            <div style={{ fontSize: 11, fontWeight: 700 }}>{startDate.toLocaleDateString("vi-VN", { weekday: "short" })}</div>
            <div style={{ fontSize: 20, fontWeight: 800, lineHeight: 1.1 }}>{startDate.getDate()}</div>
            <div style={{ fontSize: 10 }}>thg {startDate.getMonth() + 1}</div>
          </div>
          <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 5 }}>
            <div style={{ fontWeight: 800, fontSize: 16, lineHeight: 1.3, color: "var(--text-primary,#2C1E0F)", display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden", overflowWrap: "anywhere" }}>
              {title}
            </div>
            <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap", fontSize: 12, color: "#6B5744" }}>
              {status && (
                <motion.span
                  key={status.text}
                  initial={calm ? false : { scale: 0.7, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  style={{ fontSize: 11, fontWeight: 800, borderRadius: 6, padding: "2px 7px", background: status.bg, color: status.color, whiteSpace: "nowrap" }}
                >
                  {status.text}
                </motion.span>
              )}
              <span>
                {checkedCount}/{totalItems} việc
                {sections.length > 0 && ` · ${sections.map(sec => SEC_META[sec].label).join(", ")}`}
              </span>
              {noteCount > 0 ? (
                <span style={{ fontWeight: 700, color: "#A24E20" }}>· Thầy đã nhận xét</span>
              ) : teacherViewed ? (
                <span style={{ color: "#2F5A3B" }}>· Thầy đã xem</span>
              ) : null}
            </div>
          </div>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#6B5744" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true" style={{ marginTop: 4, flexShrink: 0, transition: "transform .25s", transform: open ? "rotate(180deg)" : "none" }}>
            <path d="M6 9l6 6 6-6" />
          </svg>
        </div>
        {!isFuture && totalItems > 0 && (
          <div style={{ height: 6, borderRadius: 9, background: "#EDE3D5", overflow: "hidden" }}>
            <div style={{ height: "100%", borderRadius: 9, width: `${green ? 100 : ringPct}%`, background: green ? "#4A7C59" : "#C4622D", transition: "width .5s ease, background .4s" }} />
          </div>
        )}
      </button>

      {/* ── Body ── */}
      <AnimatePresence initial={false}>
      {open && (
        <motion.div
          key="body"
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: calm ? 0 : 0.28, ease: [0.4, 0, 0.2, 1] }}
          style={{ overflow: "hidden" }}
        >
        <div style={{ borderTop: "1px solid #EAE0D1" }}>

          {/* ── Nhận xét của thầy: đọc trước tiên ── */}
          {(teacherViewed || noteCount > 0) && (
            <div style={{ padding: "12px 14px 0" }}>
              {/* ── Nhận xét của giáo viên (chỉ đọc) ── */}
              {(teacherViewed || noteCount > 0) && (() => {
                const legacyUrl = dayLinkUrl ?? submittedUrl;
                const known = [
                  ...Object.entries(hwFilesForHw).map(([id, f]) => ({ id, url: f.url })),
                  ...(legacyUrl ? [{ id: "__legacy__", url: legacyUrl }] : []),
                ];
                const knownIds = new Set(known.map(k => k.id));
                const items = [
                  ...known.map(k => ({ ...k, note: fileNotes[k.id] })),
                  // Nhận xét còn sót của file đã xoá: vẫn hiện để không mất lời thầy.
                  ...Object.entries(fileNotes)
                    .filter(([id]) => !knownIds.has(id))
                    .map(([id, note]) => ({ id, url: undefined as string | undefined, note })),
                ].filter(x => x.note?.text?.trim());

                return (
                  <div style={{ border: "1px solid rgba(196,98,45,.35)", background: "rgba(196,98,45,.06)", borderRadius: 12, overflow: "hidden" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: ".4rem", flexWrap: "wrap", padding: ".4rem .6rem", borderBottom: items.length || generalNote ? "1px solid rgba(196,98,45,.25)" : "none" }}>
                      <span style={{ fontSize: ".6rem", fontWeight: 700, letterSpacing: ".08em", color: "#C4622D" }}>
                        NHẬN XÉT CỦA THẦY
                      </span>
                      {teacherViewed && (
                        <span style={{ fontSize: ".62rem", color: "#4A7C59", fontWeight: 600 }}>
                          ✓ Thầy đã xem · {new Date(hwViewedForHw!.viewedAt).toLocaleString("vi-VN", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}
                        </span>
                      )}
                    </div>

                    {generalNote && (
                      <div style={{ padding: ".5rem .6rem", borderBottom: items.length ? "1px solid rgba(196,98,45,.18)" : "none" }}>
                        <div style={{ fontSize: ".58rem", fontWeight: 700, letterSpacing: ".06em", color: "#9A8672", marginBottom: ".2rem" }}>CHUNG CẢ BUỔI</div>
                        <div style={{ fontSize: ".82rem", color: "var(--text-primary,#2C1E0F)", whiteSpace: "pre-wrap", lineHeight: 1.5 }}>{generalNote}</div>
                      </div>
                    )}

                    {items.map(({ id, url, note }, i) => {
                      const isVid = !!url && /\.(mp4|mov|avi|webm|mkv)/i.test(url.split("?")[0]);
                      return (
                        <div key={id} style={{ display: "flex", gap: ".55rem", padding: ".5rem .6rem", borderTop: i === 0 && !generalNote ? "none" : "1px solid rgba(196,98,45,.18)" }}>
                          {url ? (
                            isVid ? (
                              <button type="button" onClick={() => setLightbox({ id, url })} style={{ width: 44, height: 44, flexShrink: 0, background: "rgba(26,62,128,.08)", border: "1px solid rgba(26,62,128,.25)", cursor: "pointer", fontSize: "1.1rem" }}>🎬</button>
                            ) : (
                              <img src={url} alt="" onClick={() => setLightbox({ id, url })} style={{ width: 44, height: 44, objectFit: "cover", flexShrink: 0, cursor: "pointer", border: "1px solid var(--border,#DDD0BC)", display: "block" }} />
                            )
                          ) : (
                            <div style={{ width: 44, height: 44, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", background: "rgba(0,0,0,.04)", border: "1px solid var(--border,#DDD0BC)", fontSize: "1rem" }}>📄</div>
                          )}
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <div style={{ fontSize: ".82rem", color: "var(--text-primary,#2C1E0F)", whiteSpace: "pre-wrap", lineHeight: 1.5 }}>{note!.text}</div>
                            {note!.ts && (
                              <div style={{ fontSize: ".6rem", color: "#9A8672", marginTop: ".15rem" }}>
                                {new Date(note!.ts).toLocaleString("vi-VN", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}

                    {!generalNote && items.length === 0 && (
                      <div style={{ padding: ".45rem .6rem", fontSize: ".75rem", color: "#9A8672", fontStyle: "italic" }}>
                        Thầy đã xem bài nộp, chưa để lại nhận xét.
                      </div>
                    )}
                  </div>
                );
              })()}

            </div>
          )}

          {/* ── Việc cần làm ── */}
          {sections.length === 0 ? (
            <p style={{ padding: "12px 14px", fontSize: ".83rem", color: "#6B5744", fontStyle: "italic" }}>Không có bài tập.</p>
          ) : (
            <div style={{ padding: "4px 14px 4px" }}>
              {sections.map(sec => {
                const meta = SEC_META[sec];
                const items = hw[sec] ?? [];
                return (
                  <div key={sec} style={{ marginTop: 10 }}>
                    <p style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, fontWeight: 800, letterSpacing: ".07em", textTransform: "uppercase", color: meta.color }}>
                      <span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: "50%", background: meta.color }} />
                      {meta.label}
                    </p>
                    {items.map((item, i) => {
                      const key = `${sec}-${i}`;
                      const isChecked = checked[key] ?? false;
                      const descKey = `${key}-desc`;
                      const showDesc = showDescMap[descKey] ?? !isChecked;
                      const pack = isPack(item);
                      const packSt = pack ? packs[`${hw.id}:${item.deckId}`] : undefined;
                      const auto = allSubmissions[`${hw.id}_${sec}_${i}`]?.auto;
                      const descLong = (item.desc ?? "").replace(/<[^>]+>/g, "").length > 160;
                      return (
                        <div key={key} style={{ borderBottom: i < items.length - 1 ? "1px solid #EAE0D1" : "none" }}>
                          <div
                            style={{ display: "flex", alignItems: "flex-start", gap: 12, padding: "10px 0", cursor: pack ? "default" : "pointer" }}
                            onClick={() => toggleItem(sec, i)}
                          >
                            {/* Ô tick 24px, vùng bấm 44px */}
                            <button
                              type="button"
                              disabled={pack}
                              aria-pressed={isChecked}
                              aria-label={pack ? "Tự đánh dấu khi làm xong bài trên web" : isChecked ? "Bỏ đánh dấu" : "Đánh dấu đã làm"}
                              onClick={e => { e.stopPropagation(); toggleItem(sec, i); }}
                              style={{ all: "unset", width: 44, height: 44, margin: "-10px -10px -10px -10px", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0, cursor: pack ? "default" : "pointer" }}
                            >
                              <motion.span
                                style={{
                                  width: 24, height: 24, borderRadius: 7, boxSizing: "border-box",
                                  border: isChecked ? "2px solid #4A7C59" : `2px solid ${pack ? "#D9CFC0" : "#B9AA95"}`,
                                  background: isChecked ? "#4A7C59" : "transparent",
                                  display: "flex", alignItems: "center", justifyContent: "center",
                                  transition: "background .2s, border-color .2s",
                                }}
                                animate={isChecked && !calm ? { scale: [0.7, 1.2, 1] } : { scale: 1 }}
                                transition={{ duration: 0.32, times: [0, 0.55, 1] }}
                              >
                                {isChecked && (
                                  <svg width="13" height="10" viewBox="0 0 10 8" fill="none" aria-hidden="true">
                                    <motion.path
                                      d="M1 4L3.5 6.5L9 1" stroke="white" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"
                                      initial={calm ? false : { pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.2, ease: "easeOut" }}
                                    />
                                  </svg>
                                )}
                              </motion.span>
                            </button>

                            <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 6 }}>
                              {/* Gạch ngang chạy từ trái sang khi tick (span nằm trong div để chỉ gạch dưới chữ) */}
                              <div><span
                                style={{
                                  fontSize: 15, fontWeight: 600, lineHeight: 1.4, overflowWrap: "anywhere",
                                  color: isChecked ? "#7A6652" : "var(--text-primary,#2C1E0F)",
                                  backgroundImage: "linear-gradient(currentColor, currentColor)",
                                  backgroundRepeat: "no-repeat", backgroundPosition: "0 58%",
                                  backgroundSize: isChecked ? "100% 1.5px" : "0% 1.5px",
                                  WebkitBoxDecorationBreak: "clone", boxDecorationBreak: "clone",
                                  transition: calm ? "none" : "background-size .35s ease, color .3s",
                                }}
                                dangerouslySetInnerHTML={{ __html: item.text }}
                              /></div>
                              {(item.personal || pack || item.catalogId || item.deckId || item.desc) && (
                                <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
                                  {item.personal && (
                                    <span title="Thầy giao riêng cho bạn, dựa trên phần bạn còn yếu" style={{ fontSize: 11, fontWeight: 700, borderRadius: 6, padding: "2px 7px", background: "rgba(176,122,26,.12)", color: "#8A5A0C" }}>
                                      Bài riêng
                                    </span>
                                  )}
                                  {pack && !isChecked && <PackProgress st={packSt} modes={item.modes ?? []} />}
                                  {(item.catalogId || item.deckId) && (pack ? isChecked : true) && (
                                    <span title="Làm xong bài trên web là tự được đánh dấu" style={{ fontSize: 11, fontWeight: 700, color: "#2F5A3B" }}>
                                      {isChecked && auto ? "✓ Hệ thống ghi nhận" : "Tự chấm"}
                                    </span>
                                  )}
                                  {item.desc && (
                                    <button
                                      type="button"
                                      onClick={e => { e.stopPropagation(); setShowDescMap(prev => ({ ...prev, [descKey]: !showDesc })); }}
                                      aria-expanded={showDesc}
                                      style={{ all: "unset", cursor: "pointer", fontSize: 12, fontWeight: 700, color: meta.color, padding: "4px 0" }}
                                    >
                                      {showDesc ? "Ẩn hướng dẫn ▴" : "Hướng dẫn ▾"}
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>

                            {pack && (
                              <Link
                                href={packPath(item.deckId!, hw.id)}
                                onClick={e => e.stopPropagation()}
                                style={{
                                  flexShrink: 0, minHeight: 40, padding: "0 12px", borderRadius: 10, display: "flex", alignItems: "center",
                                  fontSize: 13, fontWeight: 800, textDecoration: "none", whiteSpace: "nowrap",
                                  background: isChecked ? "transparent" : "#C4622D",
                                  color: isChecked ? "#2F5A3B" : "#fff",
                                  border: isChecked ? "1px solid rgba(74,124,89,.4)" : "none",
                                }}
                              >
                                {isChecked ? "Xem lại" : packSt?.started || packSt?.flipped ? "Làm tiếp" : "Làm bài"}
                              </Link>
                            )}
                            {item.link && !pack && !isChecked && (
                              <a
                                href={item.link} target="_blank" rel="noopener noreferrer"
                                onClick={e => e.stopPropagation()}
                                style={{ flexShrink: 0, minHeight: 40, padding: "0 12px", borderRadius: 10, display: "flex", alignItems: "center", fontSize: 13, fontWeight: 800, textDecoration: "none", whiteSpace: "nowrap", background: "#C4622D", color: "#fff" }}
                              >
                                {LINK_LABEL[sec] ?? "Mở link ↗"}
                              </a>
                            )}
                          </div>

                          {/* Hướng dẫn: tự mở khi chưa xong, tự thu lại khi đã tick */}
                          <AnimatePresence initial={false}>
                            {item.desc && showDesc && (
                              <motion.div
                                key="desc"
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: "auto", opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: calm ? 0 : 0.22, ease: [0.4, 0, 0.2, 1] }}
                                style={{ overflow: "hidden" }}
                              >
                                <div style={{ margin: "0 0 10px 36px", padding: "8px 10px", borderRadius: 10, background: `${meta.color}0D` }}>
                                  <div
                                    style={{
                                      fontSize: 13, color: "var(--text-secondary,#6B4C30)", lineHeight: 1.6,
                                      ...(descLong && !descFull[descKey] ? { display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical" as const, overflow: "hidden" } : {}),
                                    }}
                                    dangerouslySetInnerHTML={{ __html: item.desc }}
                                  />
                                  {descLong && (
                                    <button
                                      type="button"
                                      onClick={() => setDescFull(prev => ({ ...prev, [descKey]: !prev[descKey] }))}
                                      style={{ all: "unset", cursor: "pointer", marginTop: 4, fontSize: 12, fontWeight: 700, color: meta.color, padding: "4px 0" }}
                                    >
                                      {descFull[descKey] ? "Thu gọn" : "Xem thêm"}
                                    </button>
                                  )}
                                </div>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          )}

          {/* ── Bằng chứng: không bắt buộc, để cuối ── */}
          <div style={{ borderTop: "1px solid #EAE0D1", marginTop: 8, padding: "12px 14px 14px", display: "flex", flexDirection: "column", gap: 8 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <p style={{ flex: 1, fontSize: 11, fontWeight: 800, letterSpacing: ".07em", color: "#5E4B38" }}>BẰNG CHỨNG · KHÔNG BẮT BUỘC</p>
              <button type="button" onClick={() => setWhyOpen(v => !v)} aria-expanded={whyOpen} style={{ all: "unset", cursor: "pointer", fontSize: 12, fontWeight: 700, color: "#8A3B12", padding: "6px 0" }}>
                Vì sao?
              </button>
            </div>
            {whyOpen && (
              <p style={{ fontSize: 13, lineHeight: 1.5, color: "var(--text-primary,#2C1E0F)", padding: "8px 10px", borderRadius: 10, background: "rgba(196,98,45,.08)" }}>
                Chụp ảnh / quay video hoặc ghi âm lại bài đã làm (vở, giáo trình, ảnh màn hình…) rồi tải lên đây. Thầy xem được và nhận xét ngay trên từng ảnh.
              </p>
            )}
              {/* Gallery: new files + old Storage file from dayLinks */}
              {(() => {
                const oldStorageUrl = (dayLinkUrl ?? submittedUrl);
                const hasOld = !!oldStorageUrl?.startsWith("https://firebasestorage.googleapis.com")
                  && !Object.values(hwFilesForHw).some(f => f.url === oldStorageUrl);
                const hasNew = Object.keys(hwFilesForHw).length > 0;
                if (!hasNew && !hasOld) return null;
                return (
                  <div style={{ display: "flex", flexWrap: "wrap", gap: ".5rem" }}>
                    {/* New deletable files */}
                    {Object.entries(hwFilesForHw).map(([fileId, file]) => {
                      const isVid = /\.(mp4|mov|avi|webm|mkv)/i.test(file.url.split("?")[0]);
                      const isConfirming = deleteConfirm === fileId;
                      return (
                        <div key={fileId} style={{ position: "relative", flexShrink: 0 }}>
                          {isConfirming ? (
                            <div style={{ width: 72, height: 72, background: "rgba(176,58,42,.92)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: ".25rem" }}>
                              <span style={{ fontSize: ".6rem", color: "#fff", fontWeight: 700 }}>Xoá?</span>
                              <div style={{ display: "flex", gap: ".3rem" }}>
                                <button type="button" onClick={() => handleDeleteFile(fileId, file.url)} style={{ padding: ".2rem .45rem", background: "#fff", border: "none", color: "#B03A2A", fontSize: ".65rem", fontWeight: 700, cursor: "pointer" }}>Có</button>
                                <button type="button" onClick={() => setDeleteConfirm(null)} style={{ padding: ".2rem .4rem", background: "rgba(255,255,255,.25)", border: "none", color: "#fff", fontSize: ".65rem", cursor: "pointer" }}>Không</button>
                              </div>
                            </div>
                          ) : isVid ? (
                            <button type="button" onClick={() => setLightbox({ id: fileId, url: file.url })} style={{ width: 72, height: 72, background: "rgba(26,62,128,.08)", border: "1px solid rgba(26,62,128,.25)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: ".15rem", cursor: "pointer" }}>
                              <span style={{ fontSize: "1.3rem" }}>🎬</span>
                              <span style={{ fontSize: ".55rem", color: "#2860A8", fontWeight: 600 }}>Video</span>
                            </button>
                          ) : (
                            <img src={file.url} alt="" onClick={() => setLightbox({ id: fileId, url: file.url })} style={{ width: 72, height: 72, objectFit: "cover", cursor: "pointer", border: "1px solid var(--border,#DDD0BC)", display: "block" }} />
                          )}
                          {!!fileNotes[fileId]?.text?.trim() && (
                            <span title="Giáo viên đã nhận xét ảnh/video này" style={{ position: "absolute", bottom: 3, left: 3, width: 18, height: 18, borderRadius: "50%", background: "#C4622D", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: ".6rem", pointerEvents: "none" }}>💬</span>
                          )}
                          {/* ✕ bên TRONG thumbnail để tránh bị clip bởi overflow:hidden */}
                          {!isConfirming && (
                            <button type="button" onClick={() => setDeleteConfirm(fileId)} style={{ position: "absolute", top: 3, right: 3, width: 18, height: 18, borderRadius: "50%", background: "rgba(0,0,0,.55)", border: "1.5px solid rgba(255,255,255,.7)", color: "#fff", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", fontSize: ".55rem", fontWeight: 700, padding: 0 }}>✕</button>
                          )}
                        </div>
                      );
                    })}
                    {/* Old Storage file — có thể xoá bằng key __legacy__ */}
                    {hasOld && (() => {
                      const isVid = /\.(mp4|mov|avi|webm|mkv)/i.test(oldStorageUrl!.split("?")[0]);
                      const isConfirming = deleteConfirm === "__legacy__";
                      return (
                        <div style={{ position: "relative", flexShrink: 0 }}>
                          {isConfirming ? (
                            <div style={{ width: 72, height: 72, background: "rgba(176,58,42,.92)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: ".25rem" }}>
                              <span style={{ fontSize: ".6rem", color: "#fff", fontWeight: 700 }}>Xoá?</span>
                              <div style={{ display: "flex", gap: ".3rem" }}>
                                <button type="button" onClick={() => handleDeleteFile("__legacy__", oldStorageUrl!)} style={{ padding: ".2rem .45rem", background: "#fff", border: "none", color: "#B03A2A", fontSize: ".65rem", fontWeight: 700, cursor: "pointer" }}>Có</button>
                                <button type="button" onClick={() => setDeleteConfirm(null)} style={{ padding: ".2rem .4rem", background: "rgba(255,255,255,.25)", border: "none", color: "#fff", fontSize: ".65rem", cursor: "pointer" }}>Không</button>
                              </div>
                            </div>
                          ) : isVid ? (
                            <button type="button" onClick={() => setLightbox({ id: "__legacy__", url: oldStorageUrl! })} style={{ width: 72, height: 72, background: "rgba(26,62,128,.08)", border: "1px solid rgba(26,62,128,.25)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: ".15rem", cursor: "pointer" }}>
                              <span style={{ fontSize: "1.3rem" }}>🎬</span>
                            </button>
                          ) : (
                            <img src={oldStorageUrl!} alt="" onClick={() => setLightbox({ id: "__legacy__", url: oldStorageUrl! })} style={{ width: 72, height: 72, objectFit: "cover", cursor: "pointer", border: "1px solid var(--border,#DDD0BC)", display: "block" }} />
                          )}
                          {!!fileNotes["__legacy__"]?.text?.trim() && (
                            <span title="Giáo viên đã nhận xét ảnh/video này" style={{ position: "absolute", bottom: 3, left: 3, width: 18, height: 18, borderRadius: "50%", background: "#C4622D", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: ".6rem", pointerEvents: "none" }}>💬</span>
                          )}
                          {!isConfirming && (
                            <button type="button" onClick={() => setDeleteConfirm("__legacy__")} style={{ position: "absolute", top: 3, right: 3, width: 18, height: 18, borderRadius: "50%", background: "rgba(0,0,0,.55)", border: "1.5px solid rgba(255,255,255,.7)", color: "#fff", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", fontSize: ".55rem", fontWeight: 700, padding: 0 }}>✕</button>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                );
              })()}

              {/* Backward compat: old Drive link (non-Storage, read-only) */}
              {(dayLinkUrl || submittedUrl) && (() => {
                const fileUrl = (dayLinkUrl ?? submittedUrl)!;
                if (fileUrl.startsWith("https://firebasestorage.googleapis.com")) return null;
                return (
                  <div style={{ display: "flex", alignItems: "center", gap: ".5rem", padding: ".35rem .6rem", background: "rgba(74,124,89,.06)", border: "1px solid rgba(74,124,89,.2)" }}>
                    <span style={{ fontSize: ".6rem", fontWeight: 700, color: "#4A7C59", flexShrink: 0, letterSpacing: ".06em" }}>🔗 LINK:</span>
                    <a href={fileUrl} target="_blank" rel="noopener noreferrer" style={{ fontSize: ".75rem", color: "#4A7C59", textDecoration: "underline", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", flex: 1, minWidth: 0 }}>{fileUrl}</a>
                  </div>
                );
              })()}

              {/* Hidden file input */}
              <input ref={fileInputRef} type="file" accept="image/*,video/mp4,video/quicktime" multiple style={{ display: "none" }} onChange={handleFileSelect} />

              {uploading !== null ? (
                <div>
                  <div style={{ fontSize: 12, color: "#6B5744", marginBottom: 4 }}>
                    {batch && batch.total > 1 ? `Đang tải ${batch.index}/${batch.total} · ${uploading}%…` : `Đang tải lên ${uploading}%…`}
                  </div>
                  <div style={{ height: 4, borderRadius: 9, background: "rgba(0,0,0,.08)", overflow: "hidden" }}>
                    <div style={{ height: "100%", background: "#C4622D", width: `${uploading}%`, transition: "width .3s ease" }} />
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  style={{ width: "100%", minHeight: 52, borderRadius: 12, border: "1.5px dashed #CDBEA8", background: "transparent", cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 2, padding: "6px 10px" }}
                >
                  <span style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 14, fontWeight: 700, color: "var(--text-primary,#2C1E0F)" }}>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
                    Thêm ảnh / video
                  </span>
                  <span style={{ fontSize: 11, color: "#6B5744" }}>Chọn nhiều file · Ảnh ≤5MB · Video ≤100MB</span>
                </button>
              )}
          </div>
        </div>
        </motion.div>
      )}
      </AnimatePresence>

      {/* ── Media lightbox ── */}
      {lightbox && (() => {
        const note = fileNotes[lightbox.id]?.text?.trim();
        return (
        <div
          onClick={() => setLightbox(null)}
          style={{ position: "fixed", inset: 0, zIndex: 300, background: "rgba(0,0,0,.9)", display: "flex", alignItems: "center", justifyContent: "center", padding: "1rem" }}
        >
          <button
            type="button"
            onClick={() => setLightbox(null)}
            style={{ position: "absolute", top: "1rem", right: "1rem", background: "rgba(255,255,255,.15)", border: "none", color: "#fff", width: 36, height: 36, borderRadius: "50%", cursor: "pointer", fontSize: "1rem", display: "flex", alignItems: "center", justifyContent: "center" }}
          >
            ✕
          </button>
          <div onClick={e => e.stopPropagation()} style={{ maxWidth: "min(90vw,800px)", maxHeight: "90vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: ".75rem" }}>
            {/\.(mp4|mov|avi|webm|mkv)/i.test(lightbox.url.split("?")[0]) ? (
              <video src={lightbox.url} controls autoPlay style={{ maxWidth: "100%", maxHeight: note ? "65vh" : "85vh" }} />
            ) : (
              <img src={lightbox.url} alt="" style={{ maxWidth: "100%", maxHeight: note ? "65vh" : "85vh", objectFit: "contain" }} />
            )}
            {note && (
              <div style={{ width: "100%", maxHeight: "20vh", overflowY: "auto", background: "rgba(196,98,45,.15)", border: "1px solid rgba(196,98,45,.5)", borderRadius: 6, padding: ".6rem .75rem" }}>
                <div style={{ fontSize: ".6rem", fontWeight: 700, letterSpacing: ".08em", color: "#E8A87C", marginBottom: ".25rem" }}>
                  💬 NHẬN XÉT CỦA GIÁO VIÊN
                </div>
                <div style={{ fontSize: ".85rem", color: "#fff", whiteSpace: "pre-wrap", lineHeight: 1.5 }}>{note}</div>
              </div>
            )}
          </div>
        </div>
        );
      })()}
    </div>
  );
}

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
                        <span style={{ flex: 1, fontWeight: 700, fontSize: 14, color: "#2F5A3B" }}>Đã xong · {done.length} bài</span>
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
                            {doneOld > 0 && (
                              <Link href="/journal/progress" style={{ fontSize: 13, color: "#5E4B38", textAlign: "center", padding: "6px 0" }}>
                                {doneOld} bài cũ hơn 30 ngày · xem ở <u>Tiến độ</u>
                              </Link>
                            )}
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
