"use client";

import { useState } from "react";
import { useProfile } from "@/hooks/useProfile";
import { PageHeading } from "@/components/journal/paper/PageHeading";
import { useHomework } from "@/hooks/firebase/useHomework";
import { useSubmissions } from "@/hooks/firebase/useSubmissions";
import { useDayLinks } from "@/hooks/firebase/useDayLinks";
import { useHwFiles } from "@/hooks/firebase/useHwFiles";
import { useHwViewed } from "@/hooks/firebase/useHwViewed";
import type { Homework } from "@/lib/firebase/types";
import { isPack } from "@/lib/vocab/hw-pack";
import { HwCard, SECTIONS, calcHwIsDone, today, usePackStatus } from "@/components/journal/missions/HwCard";

/**
 * Tiến độ → Bài tập: mọi bài thầy đã giao, mới nhất trước, nhóm theo tháng.
 * Dùng chung thẻ BTVN với tab Nhiệm vụ nên bài đã xong vẫn mở lại được
 * (việc, link, hướng dẫn, bằng chứng, nhận xét). Ở đây "xong là xong":
 * việc đã tick không bỏ tick được.
 */

type Filter = "all" | "todo" | "done" | "overdue";

function monthLabel(date: string) {
  const [y, m] = date.split("-");
  return `THÁNG ${Number(m)} / ${y}`;
}

export default function ProgressPage() {
  const { profile } = useProfile();
  const code = profile?.studentCode ?? undefined;
  const { homework, loading: hwLoading } = useHomework(code);
  const { submissions, loading: subLoading } = useSubmissions(code);
  const { dayLinks, loading: dlLoading } = useDayLinks(code);
  const { hwFiles } = useHwFiles(code);
  const { hwViewed } = useHwViewed(code);
  const packs = usePackStatus(!!code && homework.some((h) => SECTIONS.some((s) => (h[s] ?? []).some((it) => isPack(it)))));
  const [filter, setFilter] = useState<Filter>("all");

  const loading = hwLoading || subLoading || dlLoading;
  const td = today();
  const dlMap = dayLinks as Record<string, { link?: string }>;

  const isDone = (hw: Homework) => calcHwIsDone(hw, submissions, dlMap);
  const isOverdue = (hw: Homework) => !isDone(hw) && (hw.endDate ?? hw.date) < td;
  const isFuture = (hw: Homework) => !isDone(hw) && hw.date > td;
  const counts = {
    all: homework.length,
    done: homework.filter(isDone).length,
    todo: homework.filter((hw) => !isDone(hw)).length,
    overdue: homework.filter(isOverdue).length,
    future: homework.filter(isFuture).length,
  };
  const pct = counts.all ? Math.round((counts.done / counts.all) * 100) : 0;
  const currentHw = homework.find((hw) => hw.date <= td && (!hw.endDate || hw.endDate >= td)) ?? homework[0];

  const shown = homework.filter((hw) =>
    filter === "all" ? true : filter === "done" ? isDone(hw) : filter === "overdue" ? isOverdue(hw) : !isDone(hw)
  );
  // Nhóm theo tháng của ngày giao, giữ thứ tự mới nhất trước
  const groups: { label: string; items: Homework[] }[] = [];
  for (const hw of shown) {
    const label = monthLabel(hw.date);
    const last = groups[groups.length - 1];
    if (last && last.label === label) last.items.push(hw);
    else groups.push({ label, items: [hw] });
  }

  const FILTERS: [Filter, string, number][] = [
    ["all", "Tất cả", counts.all],
    ["todo", "Cần làm", counts.todo],
    ["done", "Đã xong", counts.done],
    ["overdue", "Quá hạn", counts.overdue],
  ];

  return (
    <div style={{ maxWidth: 680, margin: "0 auto" }}>
      <PageHeading title="Bài thầy giao" note="Mọi bài đã giao, bấm vào để mở lại nội dung" />

      {loading && (
        <div style={{ padding: "3rem", textAlign: "center", color: "#6B5744", fontSize: ".85rem" }}>Đang tải…</div>
      )}

      {!loading && homework.length === 0 && (
        <div style={{ padding: "3rem", textAlign: "center", color: "#6B5744", fontSize: ".85rem", borderRadius: 18, background: "var(--bg-elevated,#FBF7F2)", border: "1px solid var(--border,#DDD0BC)" }}>
          Chưa có bài tập nào được giao.
        </div>
      )}

      {!loading && homework.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: 12, marginTop: 8 }}>
          {/* Tổng kết */}
          <div style={{ borderRadius: 16, background: "var(--bg-elevated,#FBF7F2)", border: "1px solid var(--border,#DDD0BC)", padding: "12px 16px", display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 22, fontWeight: 800, color: "#2C1E0F", lineHeight: 1.1 }}>{pct}%</div>
                <div style={{ fontSize: 12, color: "#5E4B38" }}>đã xong · {counts.done}/{counts.all} bài</div>
              </div>
              {[
                { label: "Xong", value: counts.done, color: "#2F5A3B" },
                { label: "Quá hạn", value: counts.overdue, color: counts.overdue ? "#A3301F" : "#5E4B38" },
                { label: "Sắp tới", value: counts.future, color: "#2C1E0F" },
              ].map((s) => (
                <div key={s.label} style={{ textAlign: "center", minWidth: 52 }}>
                  <div style={{ fontSize: 17, fontWeight: 800, color: s.color }}>{s.value}</div>
                  <div style={{ fontSize: 11, color: "#5E4B38", whiteSpace: "nowrap" }}>{s.label}</div>
                </div>
              ))}
            </div>
            <div style={{ height: 6, borderRadius: 9, background: "#EDE3D5", overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${pct}%`, borderRadius: 9, background: "#4A7C59", transition: "width .6s ease" }} />
            </div>
          </div>

          {/* Bộ lọc */}
          <div role="group" aria-label="Lọc bài" style={{ display: "flex", gap: 6, overflowX: "auto", paddingBottom: 2 }}>
            {FILTERS.map(([k, label, n]) => {
              const on = filter === k;
              return (
                <button
                  key={k}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setFilter(k)}
                  style={{
                    flexShrink: 0, minHeight: 36, padding: "0 12px", borderRadius: 999, cursor: "pointer",
                    fontSize: 13, fontWeight: 600, whiteSpace: "nowrap",
                    border: `1px solid ${on ? "#2C1E0F" : "var(--border,#DDD0BC)"}`,
                    background: on ? "#2C1E0F" : "var(--bg-elevated,#FBF7F2)",
                    color: on ? "#fff" : "#4A3A2A",
                  }}
                >
                  {label} {n}
                </button>
              );
            })}
          </div>

          {groups.length === 0 && (
            <p style={{ padding: "2rem 1rem", textAlign: "center", fontSize: 14, color: "#6B5744" }}>Không có bài nào ở mục này.</p>
          )}

          {groups.map((g) => (
            <section key={g.label} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <h2 style={{ fontSize: 11, fontWeight: 800, letterSpacing: ".07em", color: "#5E4B38", marginTop: 6 }}>{g.label}</h2>
              {g.items.map((hw) => (
                <HwCard
                  key={hw.id}
                  hw={hw}
                  isCurrent={hw === currentHw}
                  studentCode={code!}
                  submitted={!!submissions[hw.date]?.ticked}
                  submittedUrl={submissions[hw.date]?.url}
                  dayLinkUrl={dlMap[hw.id]?.link}
                  allSubmissions={submissions}
                  hwFilesForHw={hwFiles[hw.id] ?? {}}
                  hwViewedForHw={hwViewed[hw.id]}
                  packs={packs}
                  lockDone
                  defaultOpen={false}
                />
              ))}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
