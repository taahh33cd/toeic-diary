"use client";

/**
 * Cuộc đua trên lớp, phía học viên (lib/vocab/review-run.ts): gửi điểm từng
 * câu, giữ hạng mới nhất, phòng chờ khi vào bằng mã, đếm ngược lúc xuất phát.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import type { MyRank } from "@/lib/vocab/review-run";

type Body =
  | { kind: "hello"; live: boolean }
  | { kind: "q"; wordKey: string; ok: boolean; first: boolean; ms: number | null; progress: number }
  | { kind: "game"; game: string; seconds?: number; cleared?: number; progress: number }
  | { kind: "done" };

export function useRace(runId: string | null, live: boolean) {
  const [rank, setRank] = useState<MyRank | null>(null);
  /** Vừa chuyển từ phòng chờ sang đua → hiện đếm ngược */
  const [xuatPhat, setXuatPhat] = useState(0);
  const truoc = useRef<{ rank: number | null; status: string | null }>({ rank: null, status: null });

  const gui = useCallback(
    async (body: Body) => {
      if (!runId) return;
      try {
        const r = await fetch(`/api/vocab/review-runs/${encodeURIComponent(runId)}/play`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        if (!r.ok) return;
        const d = (await r.json()) as MyRank | null;
        if (!d) return;
        const t = truoc.current;
        const delta = t.rank ? t.rank - d.rank : 0;
        if (t.status === "lobby" && d.status === "racing") setXuatPhat((n) => n + 1);
        truoc.current = { rank: d.rank, status: d.status };
        setRank({ ...d, delta });
      } catch {
        /* mất mạng: lượt sau gửi lại hạng mới */
      }
    },
    [runId],
  );

  // Vào phòng, rồi hỏi lại vài giây một lần để thấy hạng đổi khi bạn khác vượt
  useEffect(() => {
    if (!runId) return;
    const dau = setTimeout(() => void gui({ kind: "hello", live }), 0);
    const id = setInterval(() => void gui({ kind: "hello", live }), live ? 2500 : 5000);
    return () => {
      clearTimeout(dau);
      clearInterval(id);
    };
  }, [runId, live, gui]);

  return { rank, gui, xuatPhat };
}

const fmt = (n: number) => n.toLocaleString("vi-VN");

/** Thanh hạng trên đầu màn làm bài. */
export function RankBar({ rank }: { rank: MyRank }) {
  return (
    <div className="mb-3 flex items-center gap-3 px-3.5 py-2.5" style={{ borderRadius: 18, background: "#2E221A", color: "#FBF4EA" }}>
      <motion.span
        key={rank.rank}
        initial={{ scale: 0.6 }}
        animate={{ scale: 1 }}
        className="w-10 h-10 shrink-0 rounded-xl flex items-center justify-center text-lg font-extrabold"
        style={{ background: "linear-gradient(135deg,#FACC15,#F97316)", color: "#2B2118" }}
      >
        {rank.rank}
      </motion.span>
      <div className="flex-1 min-w-0">
        <p className="text-[15px] font-extrabold leading-tight">
          Hạng {rank.rank}/{rank.total} · {fmt(rank.score)} điểm
          {rank.delta > 0 && <span style={{ color: "#4ADE80" }}> ↑{rank.delta}</span>}
          {rank.delta < 0 && <span style={{ color: "#FCA5A5" }}> ↓{-rank.delta}</span>}
        </p>
        <p className="text-xs truncate" style={{ color: "#E2D2BE" }}>
          {rank.status === "ended"
            ? "Cuộc đua đã kết thúc — làm tiếp vẫn được tính điểm"
            : rank.gap === null
              ? "Đang dẫn đầu! Giữ vững nhé"
              : `Cách ${rank.aboveName ?? "người trên"}: ${fmt(rank.gap)} điểm`}
        </p>
      </div>
      {rank.streak >= 2 && (
        <span className="px-2.5 py-1 rounded-full text-sm font-extrabold" style={{ background: "rgba(249,115,22,.25)", color: "#FDBA74" }}>
          🔥 {rank.streak}
        </span>
      )}
      <AnimatePresence>
        {rank.gained > 0 && (
          <motion.span
            key={`${rank.score}`}
            initial={{ y: 6, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ opacity: 0 }}
            className="text-sm font-extrabold"
            style={{ color: "#4ADE80" }}
          >
            +{rank.gained}
          </motion.span>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Phòng chờ: đã vào bằng mã, chờ giáo viên bấm Bắt đầu. */
export function WaitingRoom({ rank, title }: { rank: MyRank | null; title: string }) {
  return (
    <div className="hw-focus journal-paper flex items-center justify-center" style={{ background: "#241A13" }}>
      <div className="text-center px-6" style={{ color: "#FBF4EA", maxWidth: 420 }}>
        <motion.div
          animate={{ scale: [1, 1.08, 1] }}
          transition={{ duration: 1.6, repeat: Infinity }}
          className="mx-auto mb-6 w-24 h-24 rounded-full flex items-center justify-center text-5xl"
          style={{ background: "linear-gradient(135deg,#34C38F,#22A06B)" }}
          aria-hidden="true"
        >
          ✓
        </motion.div>
        <p className="text-sm font-bold uppercase tracking-wider" style={{ color: "#F0A36B" }}>
          Đã vào phòng
        </p>
        <h1 className="text-2xl font-extrabold mt-1">{title}</h1>
        <p className="mt-3 text-base" style={{ color: "#E2D2BE" }}>
          {rank ? `${rank.total} bạn đã vào · ` : ""}Chờ thầy bấm Bắt đầu…
        </p>
        <p className="mt-6 text-xs" style={{ color: "#C9B49C" }}>
          Đúng ngay lần đầu và trả lời nhanh để được nhiều điểm. Giữ chuỗi đúng để có thưởng 🔥
        </p>
      </div>
    </div>
  );
}

/** 3-2-1 lúc cả lớp xuất phát. */
export function Countdown({ n }: { n: number }) {
  const [con, setCon] = useState(n > 0 ? 3 : 0);
  useEffect(() => {
    if (con <= 0) return;
    const t = setTimeout(() => setCon((c) => c - 1), 800);
    return () => clearTimeout(t);
  }, [con]);
  return (
    <AnimatePresence>
      {con > 0 && (
        <motion.div
          key={con}
          className="fixed inset-0 z-[90] flex items-center justify-center pointer-events-none"
          style={{ background: "rgba(36,26,19,.55)" }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <motion.span
            initial={{ scale: 2.2, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 300, damping: 18 }}
            className="text-[9rem] font-extrabold"
            style={{ color: "#FACC15", textShadow: "0 8px 30px rgba(0,0,0,.4)" }}
          >
            {con}
          </motion.span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
