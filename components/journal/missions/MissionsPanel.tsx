"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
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
import { EXAM_LABEL, goalDeadline, goalExamType, goalTotal } from "@/lib/exam-goal";
import { RoadmapTodayBlock } from "@/components/roadmap/TodayBlock";
import { SavedReviewMission } from "@/components/vocab/home/SavedReviewMission";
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

function packChip(st: PackStatus[string] | undefined, modes: string[]): string {
  if (!st || (!st.started && st.flipped === 0)) return "Chưa bắt đầu";
  if (!st.started) return st.learnDone ? `Học ✓ · ${PRACTICE_NAME} 0/${modes.length}` : `Học ${st.flipped} thẻ`;
  const n = modes.filter((m) => st.doneModes.includes(m)).length;
  return `Học ✓ · ${PRACTICE_NAME} ${n}/${modes.length}`;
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

// ─── Progress ring ────────────────────────────────────────────────────────────

function ProgressRing({
  pct, done, color,
}: { pct: number; done: boolean; color: string }) {
  // Animate from 0 on first mount; then follow live changes immediately
  const [displayed, setDisplayed] = useState(0);
  const isFirst = useRef(true);

  useEffect(() => {
    if (isFirst.current) {
      isFirst.current = false;
      const id = setTimeout(() => setDisplayed(done ? 100 : pct), 60);
      return () => clearTimeout(id);
    }
    setDisplayed(done ? 100 : pct);
  }, [pct, done]);

  const r = 18, circ = 2 * Math.PI * r;
  return (
    <div style={{ flexShrink: 0, position: "relative", width: 44, height: 44 }}>
      <svg width="44" height="44" style={{ position: "absolute", top: 0, left: 0, transform: "rotate(-90deg)" }}>
        <circle cx="22" cy="22" r={r} fill="none" stroke="rgba(0,0,0,0.08)" strokeWidth="3" />
        <circle
          cx="22" cy="22" r={r} fill="none"
          stroke={color} strokeWidth="3"
          strokeDasharray={circ}
          strokeDashoffset={circ - (circ * displayed) / 100}
          style={{ transition: "stroke-dashoffset 0.65s ease" }}
        />
      </svg>
      <div style={{
        position: "absolute", inset: 0,
        display: "flex", alignItems: "center", justifyContent: "center",
        fontSize: done ? "1rem" : ".68rem",
        fontWeight: 700,
        color,
      }}>
        {done ? "✓" : `${Math.round(displayed)}%`}
      </div>
    </div>
  );
}

// ─── Homework card ────────────────────────────────────────────────────────────

// ─── G11: Congrats Popup ─────────────────────────────────────────────────────

function CongratsPopup({ onClose }: { onClose: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      style={{
        position: "fixed", inset: 0, zIndex: 200,
        background: "rgba(44,30,15,.6)",
        display: "flex", alignItems: "center", justifyContent: "center",
      }}
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.82, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.82, opacity: 0 }}
        transition={{ type: "spring", stiffness: 320, damping: 26 }}
        style={{
          background: "#FBF7F2",
          width: "calc(100vw - 3rem)",
          maxWidth: 340,
          padding: "2rem 1.5rem",
          textAlign: "center",
          boxShadow: "0 12px 40px rgba(44,30,15,.2)",
        }}
        onClick={e => e.stopPropagation()}
      >
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 400, damping: 18, delay: 0.1 }}
          style={{ fontSize: "2.8rem", marginBottom: ".5rem" }}
        >
          🎉
        </motion.div>
        <div style={{ fontSize: "1.3rem", fontWeight: 700, color: "#2C1E0F", marginBottom: ".4rem" }}>
          Hoàn thành!
        </div>
        <p style={{ fontSize: ".85rem", color: "#9A8672", marginBottom: "1.25rem" }}>
          Bạn đã hoàn thành 100% nhiệm vụ ngày hôm nay. Tuyệt vời! 💪
        </p>
        <button
          onClick={onClose}
          style={{
            background: "#C4622D", color: "#fff",
            border: "none", padding: ".65rem 2rem",
            fontWeight: 700, fontSize: ".9rem",
            cursor: "pointer",
          }}
        >
          Đóng
        </button>
      </motion.div>
    </motion.div>
  );
}

// ─── Homework card ────────────────────────────────────────────────────────────

function HwCard({
  hw, isCurrent, studentCode, submitted, submittedUrl, dayLinkUrl, onDone, allSubmissions, hwFilesForHw, hwViewedForHw, packs,
}: {
  packs: PackStatus;
  hw: Homework; isCurrent: boolean; studentCode: string;
  submitted: boolean; submittedUrl?: string; dayLinkUrl?: string;
  onDone?: () => void;
  allSubmissions: Record<string, { ticked?: boolean; auto?: boolean }>;
  hwFilesForHw: HwFilesForHw;
  hwViewedForHw?: HwViewed;
}) {
  const [open, setOpen] = useState(isCurrent);
  const [showDescMap, setShowDescMap] = useState<Record<string, boolean>>({});
  const [uploading, setUploading] = useState<number | null>(null);
  const [batch, setBatch] = useState<{ index: number; total: number } | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [lightbox, setLightbox] = useState<{ id: string; url: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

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
      onDone?.();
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

  // Status class → colors
  const statusColors = isDone
    ? { header: "linear-gradient(135deg,#f2f9f5,#e8f5ee)", calDay: "#4A7C59", calSub: "#4A7C59", label: "#4A7C59", ring: "#4A7C59", divider: "rgba(74,124,89,.3)", border: "rgba(74,124,89,.35)" }
    : isOverdue
    ? { header: "linear-gradient(135deg,#fdf2f0,#fae8e5)", calDay: "#B03A2A", calSub: "#B03A2A", label: "#B03A2A", ring: "#B03A2A", divider: "rgba(176,58,42,.25)", border: "rgba(176,58,42,.35)" }
    : isCurrent
    ? { header: "linear-gradient(135deg,#2C1E0F,#3D2A10)", calDay: "#E8885C", calSub: "rgba(255,255,255,.45)", label: "#fff", ring: "#C4622D", divider: "rgba(196,98,45,.3)", border: "rgba(196,98,45,.3)" }
    : isFuture
    ? { header: "#faf7f2", calDay: "#2C1E0F", calSub: "#9A8672", label: "#2C1E0F", ring: "#9A8672", divider: "var(--border,#DDD0BC)", border: "var(--border,#DDD0BC)" }
    : { header: "var(--bg-elevated,#FBF7F2)", calDay: "#2C1E0F", calSub: "#9A8672", label: "#2C1E0F", ring: "#9A8672", divider: "var(--border,#DDD0BC)", border: "var(--border,#DDD0BC)" };

  const dateLabel = startDate.toLocaleDateString("vi-VN", { day: "numeric", month: "long" });
  const endLabel  = endDate ? endDate.toLocaleDateString("vi-VN", { day: "numeric", month: "numeric" }) : null;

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
      saveSubmission(studentCode, fbKey, { ticked: true, updatedAt: new Date().toISOString() });
    } else {
      removeSubmission(studentCode, fbKey);
    }
  }

  return (
    <div style={{
      background: "var(--bg-elevated,#FBF7F2)",
      border: `1px solid ${statusColors.border}`,
      borderRadius: 20,
      marginBottom: ".7rem",
      overflow: "hidden",
    }}>
      {/* ── Header ── */}
      <div
        onClick={() => setOpen(v => !v)}
        style={{
          display: "flex", alignItems: "center", gap: ".9rem",
          padding: ".85rem 1.1rem",
          cursor: "pointer", userSelect: "none",
          background: statusColors.header,
          borderBottom: open ? `1px solid ${statusColors.divider}` : "1px solid transparent",
          transition: "background .15s",
        }}
      >
        {/* Calendar widget */}
        <div style={{ flexShrink: 0, width: 52, textAlign: "center", padding: ".3rem .2rem" }}>
          <div style={{
            fontFamily: "'Lora', Georgia, serif",
            fontSize: "1.9rem", fontWeight: 700, lineHeight: 1,
            color: statusColors.calDay,
          }}>
            {startDate.getDate()}
          </div>
          <div style={{
            fontSize: ".6rem", textTransform: "uppercase", letterSpacing: ".08em",
            color: statusColors.calSub, marginTop: ".05rem",
          }}>
            Tháng {startDate.getMonth() + 1}
          </div>
          <div style={{
            fontSize: ".62rem", fontWeight: 600, marginTop: ".08rem",
            color: statusColors.calSub,
          }}>
            {startDate.toLocaleDateString("vi-VN", { weekday: "short" })}
          </div>
        </div>

        {/* Divider */}
        <div style={{ width: 1, height: 44, background: statusColors.divider, flexShrink: 0 }} />

        {/* Content */}
        <div style={{ flex: 1, minWidth: 0 }}>
          {hw.title && (
            <div style={{
              fontSize: ".92rem", fontWeight: 700,
              color: statusColors.label,
              whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
              marginBottom: ".1rem",
            }}>
              {hw.title}
            </div>
          )}
          <div style={{
            fontSize: hw.title ? ".76rem" : ".92rem",
            fontWeight: hw.title ? 400 : 600,
            color: hw.title
              ? (isCurrent && !isDone ? "rgba(255,255,255,.55)" : "#9A8672")
              : statusColors.label,
            whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
            marginBottom: ".2rem",
          }}>
            {dateLabel}{endLabel ? ` → ${endLabel}` : ""}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: ".5rem", flexWrap: "wrap" }}>
            {isDone && (
              <span style={{
                fontSize: ".6rem", fontWeight: 700, padding: ".18rem .5rem",
                background: "rgba(74,124,89,.15)", color: "#4A7C59",
              }}>
                ✓ Hoàn thành
              </span>
            )}
            {isOverdue && !isDone && (
              <span style={{
                fontSize: ".6rem", fontWeight: 700, padding: ".18rem .5rem",
                background: "rgba(176,58,42,.15)", color: "#B03A2A",
              }}>
                Quá hạn
              </span>
            )}
            {isCurrent && !isDone && (
              <span style={{
                fontSize: ".6rem", fontWeight: 700, padding: ".18rem .5rem",
                background: "#C4622D", color: "#fff",
              }}>
                HIỆN TẠI
              </span>
            )}
            {noteCount > 0 ? (
              <span style={{
                fontSize: ".6rem", fontWeight: 700, padding: ".18rem .5rem",
                background: "#C4622D", color: "#fff",
              }}>
                💬 GV nhận xét{noteCount > 1 ? ` (${noteCount})` : ""}
              </span>
            ) : teacherViewed && (
              <span style={{
                fontSize: ".6rem", fontWeight: 700, padding: ".18rem .5rem",
                background: "rgba(74,124,89,.15)", color: "#4A7C59",
              }}>
                👁 GV đã xem
              </span>
            )}
            <span style={{ fontSize: ".7rem", color: isCurrent ? "rgba(255,255,255,.45)" : "#9A8672" }}>
              {totalItems} nhiệm vụ
            </span>
          </div>
        </div>

        {/* Progress ring */}
        <ProgressRing pct={isDone ? 100 : ringPct} done={isDone} color={statusColors.ring} />

        {/* Toggle */}
        <span style={{
          fontSize: ".7rem", color: isCurrent ? "rgba(255,255,255,.3)" : "#9A8672",
          transition: "transform .2s",
          transform: open ? "rotate(180deg)" : "none",
          flexShrink: 0,
        }}>▼</span>
      </div>

      {/* ── Body ── */}
      <AnimatePresence initial={false}>
      {open && (
        <motion.div
          key="body"
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: 0 }}
          transition={{ duration: 0.25, ease: [0.4, 0, 0.2, 1] }}
          style={{ overflow: "hidden" }}
        >
        <div style={{ padding: ".9rem 1.1rem 1.1rem" }}>

          {/* ── File gallery + upload ── */}
          <div style={{ marginBottom: ".9rem", border: "1px solid var(--border,#DDD0BC)", background: "var(--bg-primary,#F5EFE6)" }}>
            <div style={{ padding: ".4rem .75rem", borderBottom: "1px solid var(--border,#DDD0BC)", fontSize: ".6rem", fontWeight: 700, letterSpacing: ".1em", textTransform: "uppercase", color: "#9A8672", display: "flex", alignItems: "center", gap: ".4rem" }}>
              📎 BẰNG CHỨNG <span style={{ fontWeight: 400, opacity: .6 }}>(khuyến khích)</span>
            </div>
            <div style={{ padding: ".5rem .75rem", display: "flex", flexDirection: "column", gap: ".5rem" }}>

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
                  <div style={{ border: "1px solid rgba(196,98,45,.35)", background: "rgba(196,98,45,.06)" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: ".4rem", flexWrap: "wrap", padding: ".4rem .6rem", borderBottom: items.length || generalNote ? "1px solid rgba(196,98,45,.25)" : "none" }}>
                      <span style={{ fontSize: ".6rem", fontWeight: 700, letterSpacing: ".08em", color: "#C4622D" }}>
                        💬 NHẬN XÉT CỦA GIÁO VIÊN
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

              {/* Upload button OR progress */}
              {uploading !== null ? (
                <div>
                  <div style={{ fontSize: ".68rem", color: "#9A8672", marginBottom: ".2rem" }}>
                    {batch && batch.total > 1 ? `Đang tải ${batch.index}/${batch.total} · ${uploading}%…` : `Đang tải lên ${uploading}%…`}
                  </div>
                  <div style={{ height: 3, background: "rgba(0,0,0,.08)", overflow: "hidden" }}>
                    <div style={{ height: "100%", background: "#C4622D", width: `${uploading}%`, transition: "width .3s ease" }} />
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  style={{ width: "100%", padding: ".6rem .75rem", border: "1.5px dashed var(--border,#DDD0BC)", background: "transparent", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: ".45rem" }}
                >
                  <span style={{ fontSize: ".9rem" }}>📤</span>
                  <span style={{ fontSize: ".78rem", fontWeight: 600, color: "var(--text-primary,#2C1E0F)" }}>Thêm ảnh / video</span>
                  <span style={{ fontSize: ".62rem", color: "#9A8672" }}>· Chọn nhiều file · Ảnh ≤5MB · Video ≤100MB</span>
                </button>
              )}
            </div>
          </div>

          {/* ── Section groups ── */}
          {sections.length === 0 ? (
            <p style={{ fontSize: ".83rem", color: "#9A8672", fontStyle: "italic" }}>Không có bài tập.</p>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: ".85rem" }}>
              {sections.map(sec => {
                const meta = SEC_META[sec];
                const items = hw[sec] ?? [];
                const isPractice = sec === "practice";
                return (
                  <div key={sec} style={{ borderRadius: "0.75rem", overflow: "hidden", border: `1.5px solid ${meta.color}30` }}>
                    {/* Section header */}
                    <div style={{
                      display: "flex", alignItems: "center", gap: ".5rem",
                      padding: ".45rem .75rem",
                      background: `${meta.color}14`, borderBottom: `1px solid ${meta.color}25`,
                    }}>
                      <span style={{ width: "0.625rem", height: "0.625rem", borderRadius: "50%", flexShrink: 0, background: meta.color }} />
                      <span style={{ fontSize: ".63rem", fontWeight: 700, letterSpacing: ".1em", textTransform: "uppercase", color: meta.color }}>
                        {meta.label}
                      </span>
                    </div>

                    {/* Items */}
                    <div style={{ padding: ".55rem .75rem", display: "flex", flexDirection: "column", gap: ".4rem", background: "var(--bg-primary,#F5EFE6)" }}>
                      {items.map((item, i) => {
                        const key = `${sec}-${i}`;
                        const isChecked = checked[key] ?? false;
                        const descKey = `${key}-desc`;
                        const showDesc = showDescMap[descKey] ?? !isChecked;
                        const pack = isPack(item);
                        const packSt = pack ? packs[`${hw.id}:${item.deckId}`] : undefined;
                        return (
                          <div
                            key={key}
                            style={{
                              border: isChecked ? "1px solid rgba(74,124,89,.4)" : `1px solid ${meta.color}25`,
                              background: isChecked ? "rgba(74,124,89,.06)" : `${meta.color}05`,
                              transition: "all .15s",
                            }}
                          >
                            {/* Main row */}
                            <div
                              style={{
                                display: "flex", flexWrap: "wrap", alignItems: "center", gap: ".5rem .75rem",
                                padding: ".5rem .75rem",
                                cursor: pack ? "default" : "pointer",
                                opacity: isChecked ? 0.78 : 1,
                              }}
                              onClick={() => toggleItem(sec, i)}
                            >
                              {/* Checkbox */}
                              <motion.div
                                style={{
                                  flexShrink: 0, width: 16, height: 16,
                                  border: isChecked ? "none" : "1.5px solid #9A8672",
                                  background: isChecked ? "#4A7C59" : "transparent",
                                  display: "flex", alignItems: "center", justifyContent: "center",
                                }}
                                animate={isChecked ? { scale: [0.8, 1.15, 1] } : { scale: 1 }}
                                transition={{ duration: 0.2, times: [0, 0.5, 1] }}
                              >
                                {isChecked && (
                                  <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
                                    <motion.path
                                      d="M1 4L3.5 6.5L9 1"
                                      stroke="white"
                                      strokeWidth="1.5"
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      initial={{ pathLength: 0 }}
                                      animate={{ pathLength: 1 }}
                                      transition={{ duration: 0.15, ease: "easeOut" }}
                                    />
                                  </svg>
                                )}
                              </motion.div>

                              {/* Text */}
                              <span style={{
                                flex: "1 1 12rem", minWidth: 0, overflowWrap: "anywhere", fontSize: ".86rem", fontWeight: 500,
                                textDecoration: isChecked ? "line-through" : "none",
                                color: isChecked ? "#9A8672" : "var(--text-primary,#2C1E0F)",
                                transition: "all .2s",
                              }}
                                dangerouslySetInnerHTML={{ __html: item.text }}
                              />

                              {item.personal && (
                                <span
                                  title="Thầy giao riêng cho bạn, dựa trên phần bạn còn yếu"
                                  style={{
                                    flexShrink: 0, fontSize: ".66rem", fontWeight: 600,
                                    padding: ".15rem .45rem", whiteSpace: "nowrap",
                                    background: "rgba(176,122,26,.12)", color: "#9A6A12",
                                  }}
                                >
                                  🎯 Bài riêng
                                </span>
                              )}

                              {/* Bài trong web: hệ thống tự đánh dấu khi làm xong */}
                              {pack && !isChecked && (
                                <span
                                  title="Làm xong Học + Luyện nhớ là tự được đánh dấu"
                                  style={{
                                    flexShrink: 0, fontSize: ".66rem", fontWeight: 600,
                                    padding: ".15rem .45rem", whiteSpace: "nowrap",
                                    background: "rgba(59,110,168,.1)", color: "#3B6EA8",
                                  }}
                                >
                                  {packChip(packSt, item.modes ?? [])}
                                </span>
                              )}

                              {(item.catalogId || item.deckId) && (pack ? isChecked : true) && (
                                <span
                                  title="Làm xong bài trên web là tự được đánh dấu"
                                  style={{
                                    flexShrink: 0, fontSize: ".66rem", fontWeight: 600,
                                    padding: ".15rem .45rem", whiteSpace: "nowrap",
                                    background: "rgba(74,124,89,.12)", color: "#4A7C59",
                                  }}
                                >
                                  {isChecked && allSubmissions[`${hw.id}_${sec}_${i}`]?.auto ? "✓ Hệ thống ghi nhận" : "⚡ Tự chấm"}
                                </span>
                              )}

                              {/* Gói từ vựng: mở trong journal, cùng tab */}
                              {pack && (
                                <Link
                                  href={packPath(item.deckId!, hw.id)}
                                  onClick={e => e.stopPropagation()}
                                  style={{
                                    flexShrink: 0, fontSize: ".72rem", fontWeight: 600,
                                    padding: ".2rem .65rem",
                                    background: isChecked ? "transparent" : "var(--orange,#C4622D)",
                                    color: isChecked ? "#4A7C59" : "#fff",
                                    border: isChecked ? "1px solid rgba(74,124,89,.4)" : "none",
                                    textDecoration: "none", whiteSpace: "nowrap",
                                  }}
                                >
                                  {isChecked ? "Xem lại" : packSt?.started || packSt?.flipped ? "Làm tiếp →" : "Làm bài →"}
                                </Link>
                              )}

                              {/* Link button */}
                              {item.link && !pack && (
                                <a
                                  href={item.link} target="_blank" rel="noopener noreferrer"
                                  onClick={e => e.stopPropagation()}
                                  style={{
                                    flexShrink: 0, fontSize: ".72rem", fontWeight: 600,
                                    padding: ".2rem .65rem",
                                    background: "var(--orange,#C4622D)", color: "#fff",
                                    textDecoration: "none", whiteSpace: "nowrap",
                                    opacity: isChecked ? 0.4 : 1,
                                    pointerEvents: isChecked ? "none" : "auto",
                                  }}
                                >
                                  {LINK_LABEL[sec] ?? "Mở link ↗"}
                                </a>
                              )}

                              {/* Desc toggle button */}
                              {item.desc && (
                                <button
                                  type="button"
                                  onClick={e => { e.stopPropagation(); setShowDescMap(prev => ({ ...prev, [descKey]: !prev[descKey] })); }}
                                  style={{
                                    flexShrink: 0, fontSize: ".68rem", fontWeight: 600,
                                    padding: ".2rem .55rem",
                                    border: `1px solid ${showDesc ? meta.color : "var(--border,#DDD0BC)"}`,
                                    background: showDesc ? `${meta.color}14` : "transparent",
                                    color: showDesc ? meta.color : "#9A8672",
                                    cursor: "pointer", whiteSpace: "nowrap",
                                  }}
                                >
                                  {showDesc ? "Ẩn hướng dẫn" : "Xem hướng dẫn"}
                                </button>
                              )}
                            </div>

                            {/* Desc expanded */}
                            <AnimatePresence initial={false}>
                              {item.desc && showDesc && (
                                <motion.div
                                  key="desc"
                                  initial={{ height: 0, opacity: 0 }}
                                  animate={{ height: "auto", opacity: 1 }}
                                  exit={{ height: 0, opacity: 0 }}
                                  transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
                                  style={{ overflow: "hidden" }}
                                >
                                  <div
                                    style={{
                                      padding: ".5rem .75rem .6rem 2.5rem",
                                      borderTop: `1px solid ${meta.color}20`,
                                      fontSize: ".78rem", color: "var(--text-secondary,#6B4C30)", lineHeight: 1.6,
                                      background: `${meta.color}08`,
                                    }}
                                    dangerouslySetInnerHTML={{ __html: item.desc }}
                                  />
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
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
const COLLAPSE_KEY = "journal-missions-collapsed";

export function MissionsPanel({ studentCode }: { studentCode: string | null }) {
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
  const [showCongrats, setShowCongrats] = useState(false); // G11
  // Đọc lúc khởi tạo là an toàn: trang cha chỉ vẽ cột này sau khung chờ tải
  // hồ sơ, nên lần render đầu (cả trên server) chưa có nó.
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return typeof window !== "undefined" && localStorage.getItem(COLLAPSE_KEY) === "1";
    } catch {
      return false;
    }
  });
  function toggle() {
    setCollapsed((c) => {
      try {
        localStorage.setItem(COLLAPSE_KEY, c ? "0" : "1");
      } catch {}
      return !c;
    });
  }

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
  const hwRemaining = Math.max(0, hwTotal - hwDone - hwOverdue);
  const hwOpen = hwTotal - hwDone;

  return (
    <section aria-labelledby="missions-heading" className="min-w-0">
      {/* Tiêu đề cột + nút thu gọn (chỉ điện thoại) */}
      <div className="flex items-center gap-2 mb-3">
        <h2 id="missions-heading" className="text-[17px] font-bold" style={{ color: "var(--text-primary)" }}>
          Nhiệm vụ
        </h2>
        {studentCode && !loading && hwOpen > 0 && (
          <span
            className="text-xs font-bold px-2 py-0.5 rounded-full"
            style={{ background: "var(--accent-primary)", color: "#fff" }}
          >
            {hwOpen} chưa xong
          </span>
        )}
        <div className="flex-1" />
        <button
          type="button"
          onClick={toggle}
          aria-expanded={!collapsed}
          aria-controls="missions-body"
          className="lg:hidden text-sm font-semibold px-3 rounded-lg"
          style={{ minHeight: 40, color: "var(--accent-primary)", border: "1px solid var(--border)" }}
        >
          {collapsed ? "Mở ▾" : "Thu gọn ▴"}
        </button>
      </div>

      <div id="missions-body" className={collapsed ? "hidden lg:block" : undefined}>
        {/* Việc của lộ trình AI, đặt TRÊN khối BTVN: bài thầy giao có hạn nộp nên
            học viên vốn đã đi tìm, còn lộ trình là việc hằng ngày — để dưới là bị
            cuộn qua. Khối tự ẩn với ai chưa có lộ trình. Lộ trình đọc từ Postgres
            nên không chờ Firebase. */}
        <SavedReviewMission />
        <RoadmapTodayBlock />

        {!studentCode ? null : loading ? (
          <div className="space-y-3 animate-pulse">
            {[...Array(3)].map((_, i) => (
              <div key={i} style={{ height: 72, background: "var(--border)", borderRadius: 16 }} />
            ))}
          </div>
        ) : (
          <>
            {/* Dải trạng thái: mục tiêu + số bài, một dòng thay cho ba khối chồng nhau */}
            {(goalTotal(goal) !== null || hwTotal > 0) && (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: ".5rem",
                  flexWrap: "wrap",
                  padding: ".55rem .85rem",
                  background: "var(--bg-elevated,#FBF7F2)",
                  border: "1px solid var(--border,#DDD0BC)",
                  marginBottom: ".6rem",
                  fontSize: ".75rem",
                }}
              >
                {goalTotal(goal) !== null && (
                  <>
                    <span style={{ color: "#9A8672" }}>Mục tiêu {EXAM_LABEL[goalExamType(goal)]}</span>
                    <span style={{ fontWeight: 700, color: "#C4622D" }}>{goalTotal(goal)}</span>
                    {goalDeadline(goal) && (
                      <span style={{ color: "#9A8672" }}>
                        trước {new Date(goalDeadline(goal)!).toLocaleDateString("vi-VN")}
                      </span>
                    )}
                    {hwTotal > 0 && <span style={{ color: "var(--border,#DDD0BC)", userSelect: "none" }}>·</span>}
                  </>
                )}
                {hwTotal > 0 && (
                  <>
                    <span style={{ fontWeight: 700, color: "#2C1E0F" }}>{hwTotal}</span>
                    <span style={{ color: "#9A8672" }}>BTVN</span>
                    <span style={{ color: "var(--border,#DDD0BC)", userSelect: "none" }}>·</span>
                    <span style={{ fontWeight: 700, color: "#4A7C59" }}>{hwDone}</span>
                    <span style={{ color: "#9A8672" }}>hoàn thành</span>
                    {hwOverdue > 0 && (
                      <>
                        <span style={{ color: "var(--border,#DDD0BC)", userSelect: "none" }}>·</span>
                        <span style={{ fontWeight: 700, color: "#B03A2A" }}>{hwOverdue}</span>
                        <span style={{ color: "#9A8672" }}>quá hạn</span>
                      </>
                    )}
                    {hwRemaining > 0 && (
                      <>
                        <span style={{ color: "var(--border,#DDD0BC)", userSelect: "none" }}>·</span>
                        <span style={{ fontWeight: 700, color: "#9A8672" }}>{hwRemaining}</span>
                        <span style={{ color: "#9A8672" }}>còn lại</span>
                      </>
                    )}
                  </>
                )}
              </div>
            )}

            {/* Lưu ý về bằng chứng: gấp lại, học viên đọc một lần là đủ */}
            <details style={{ marginBottom: "1.25rem" }}>
              <summary
                style={{
                  cursor: "pointer",
                  fontSize: ".75rem",
                  color: "#9A8672",
                  padding: ".35rem 0",
                  listStyle: "none",
                }}
              >
                📸 Vì sao phải nộp bằng chứng? <span style={{ textDecoration: "underline" }}>Xem</span>
              </summary>
              <p
                style={{
                  fontSize: ".8rem",
                  color: "var(--text-primary,#2C1E0F)",
                  lineHeight: 1.5,
                  padding: ".7rem .9rem",
                  background: "rgba(196,98,45,.08)",
                  border: "1px solid rgba(196,98,45,.3)",
                  marginTop: ".35rem",
                }}
              >
                Với mỗi phần bài tập, hãy chụp ảnh / quay video hoặc ghi âm lại toàn bộ bài đã
                làm (vở, giáo trình, ảnh chụp màn hình…) và tải lên mục <strong>Bằng chứng</strong>{" "}
                để được ghi nhận.
              </p>
            </details>

            {/* G11: Congrats popup */}
            <AnimatePresence>
              {showCongrats && <CongratsPopup onClose={() => setShowCongrats(false)} />}
            </AnimatePresence>

            {homework.length === 0 ? (
              <div style={{
                padding: "3rem 1.5rem", textAlign: "center",
                border: "1px solid var(--border,#DDD0BC)",
                background: "var(--bg-elevated,#FBF7F2)",
              }}>
                <p style={{ fontWeight: 600, color: "var(--text-primary,#2C1E0F)" }}>Chưa có bài tập</p>
                <p style={{ fontSize: ".82rem", color: "#9A8672", marginTop: ".4rem" }}>
                  Bài tập sẽ xuất hiện khi giáo viên giao.
                </p>
              </div>
            ) : (
              <motion.div
                initial="hidden"
                animate="visible"
                variants={{ visible: { transition: { staggerChildren: 0.06 } } }}
              >
                {homework.map((hw, i) => (
                  <motion.div
                    key={`${hw.date}-${i}`}
                    variants={{
                      hidden:  { opacity: 0, y: 12 },
                      visible: { opacity: 1, y: 0, transition: { duration: 0.3, ease: [0.4, 0, 0.2, 1] } },
                    }}
                  >
                    <HwCard
                      hw={hw}
                      isCurrent={hw === currentHw}
                      studentCode={studentCode}
                      submitted={!!submissions[hw.date]?.ticked}
                      submittedUrl={submissions[hw.date]?.url}
                      dayLinkUrl={dlMap[hw.id]?.link}
                      onDone={() => setShowCongrats(true)}
                      allSubmissions={submissions}
                      hwFilesForHw={hwFiles[hw.id] ?? {}}
                      hwViewedForHw={hwViewed[hw.id]}
                      packs={packs}
                    />
                  </motion.div>
                ))}
              </motion.div>
            )}
          </>
        )}
      </div>
    </section>
  );
}
