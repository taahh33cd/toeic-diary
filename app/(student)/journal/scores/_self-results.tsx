"use client";

import { useMemo, useRef, useState } from "react";
import { PageHeading } from "@/components/journal/paper/PageHeading";
import {
  ScoreChart, UnfinishedList, NextUp, LrHistory, isChartMock, vnStamp,
  type ClientAttempt, type GroupMeta, type ChartPoint, type HistoryFilter,
} from "@/components/results/ResultsParts";

/**
 * Trang Kết quả của nhật ký tự học: chỉ dữ liệu làm bài trong app (Postgres).
 * Không có điểm thi thật nhập tay, mục tiêu Part do giáo viên đặt (Firebase).
 */
export function SelfResults({ attempts, groupMeta, attemptsError }: { attempts: ClientAttempt[]; groupMeta: GroupMeta[]; attemptsError: boolean }) {
  const [filter, setFilter] = useState<HistoryFilter>({ kind: "all", group: null });
  const historyRef = useRef<HTMLDivElement>(null);

  const points = useMemo<ChartPoint[]>(
    () => attempts.filter(isChartMock).map((a) => ({
      score: a.total!, date: vnStamp(a.atISO), kind: "mock" as const, label: `${a.groupLabel} · ${a.testTitle}`,
    })),
    [attempts],
  );

  function pickGroup(group: string) {
    setFilter({ kind: "all", group });
    historyRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <div className="space-y-5">
      <PageHeading title="Kết quả" note="Mọi lượt luyện đề và thi thử trong app" />
      <div className="rounded-2xl p-5" style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)", boxShadow: "var(--shadow-sm)" }}>
        <h2 className="font-semibold text-base mb-3" style={{ color: "var(--text-primary)" }}>Điểm thi thử</h2>
        <ScoreChart points={points} noDataLabel="Làm một đề full ở chế độ thi thử để có điểm quy đổi" />
      </div>
      <UnfinishedList attempts={attempts} />
      <NextUp attempts={attempts} groupMeta={groupMeta} onPick={pickGroup} />
      <div ref={historyRef} style={{ scrollMarginTop: 96 }}>
        <LrHistory
          scores={[]}
          attempts={attempts}
          attemptsError={attemptsError}
          filter={filter}
          onFilter={setFilter}
          renderReal={() => null}
        />
      </div>
    </div>
  );
}
