"use client";

import { useState, useMemo, useRef } from "react";
import { useProfile } from "@/hooks/useProfile";
import { useStudent } from "@/hooks/firebase/useStudent";
import { useGoal } from "@/hooks/firebase/useGoal";
import { useLocale } from "@/hooks/useLocale";
import { PageHeading } from "@/components/journal/paper/PageHeading";
import {
  pushStudentScore, deleteStudentScore, updateStudentScore, setGoal,
  pushStudentSwScore, deleteStudentSwScore, updateStudentSwScore,
} from "@/lib/firebase/helpers";
import type { ToeicScore, SwScore, ExamType } from "@/lib/firebase/types";
import { calcEtsScore } from "@/lib/ets-scale";
import { goalExamType, goalTotal } from "@/lib/exam-goal";
import { PartGoalHistorySection } from "@/components/journal/MonthPartGoals";
import ReviewDrawer from "@/components/journal/ReviewDrawer";
import {
  ScoreChart, KindBadge, RowShell, UnfinishedList, NextUp, LrHistory,
  estimateFromMocks, isChartMock, vnStamp,
  type ClientAttempt, type GroupMeta, type ChartPoint, type HistoryFilter,
} from "@/components/results/ResultsParts";

// ─── Scores: Part definitions ─────────────────────────────────────────────────

const PART_MAX = { p1: 6, p2: 25, p3: 39, p4: 30, p5: 30, p6: 16, p7: 54 } as const;
type PartKey = keyof typeof PART_MAX;

const L_PARTS_INFO: Array<{ key: PartKey; label: string }> = [
  { key: "p1", label: "P1 · Photos" },
  { key: "p2", label: "P2 · Q&A" },
  { key: "p3", label: "P3 · Conversations" },
  { key: "p4", label: "P4 · Talks" },
];
const R_PARTS_INFO: Array<{ key: PartKey; label: string }> = [
  { key: "p5", label: "P5 · Incomplete Sent." },
  { key: "p6", label: "P6 · Text Completion" },
  { key: "p7", label: "P7 · Reading Comp." },
];
// ─── Helpers ──────────────────────────────────────────────────────────────────

function formatDate(dateStr: string): string {
  const [year, month, day] = dateStr.split("-");
  return `${day}/${month}/${year}`;
}

function formatDeadline(deadline: string, locale: "vi" | "en"): string {
  const [year, month] = deadline.split("-");
  return locale === "en" ? `Before ${month}/${year}` : `Trước tháng ${month}/${year}`;
}

function getListening(s: ToeicScore): number | null { return s.l ?? null; }
function getReading(s: ToeicScore): number | null { return s.r ?? null; }
// ═══════════════════════════════════════════════════════════════════════════════
// SCORES COMPONENTS
// ═══════════════════════════════════════════════════════════════════════════════

function GoalEditForm({
  currentTarget, currentDeadline, studentCode, studentId, studentName, onDone,
}: {
  currentTarget: number; currentDeadline?: string;
  studentCode: string; studentId: string; studentName: string; onDone: () => void;
}) {
  const { t } = useLocale();
  const [target, setTarget] = useState(String(currentTarget));
  const [deadline, setDeadline] = useState(currentDeadline ?? "");
  const [saving, setSaving] = useState(false);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const numTarget = parseInt(target, 10);
    if (isNaN(numTarget) || numTarget < 10 || numTarget > 990) return;
    setSaving(true);
    try {
      await setGoal(studentCode, {
        examType: "lr", target: numTarget, deadline: deadline || undefined,
        studentId, studentName, setByRole: "student", setByName: undefined, updatedAt: new Date().toISOString(),
      });
      onDone();
    } finally { setSaving(false); }
  }

  const inp: React.CSSProperties = {
    padding: "0.4rem 0.6rem", border: "1px solid var(--border-focus)",
    background: "rgba(255,255,255,0.06)", color: "#fff",
    fontSize: "0.85rem", borderRadius: "8px", outline: "none",
    width: "100%", boxSizing: "border-box",
  };

  return (
    <form onSubmit={handleSave} className="flex flex-col gap-3 mt-3">
      <div>
        <label className="block text-[11px] uppercase tracking-wider mb-1" style={{ color: "#9A8672" }}>
          {t("Mục tiêu (10–990)", "Target (10–990)")}
        </label>
        <input type="number" min={10} max={990} value={target} onChange={(e) => setTarget(e.target.value)} style={inp} required />
      </div>
      <div>
        <label className="block text-[11px] uppercase tracking-wider mb-1" style={{ color: "#9A8672" }}>
          {t("Deadline (tháng/năm)", "Deadline (month/year)")}
        </label>
        <input type="month" value={deadline.slice(0, 7)}
          onChange={(e) => setDeadline(e.target.value ? e.target.value + "-01" : "")} style={inp} />
      </div>
      <div className="flex gap-2">
        <button type="submit" disabled={saving}
          className="px-4 py-2 rounded-lg text-sm font-bold text-white transition-opacity"
          style={{ background: saving ? "var(--border)" : "var(--orange)", cursor: saving ? "not-allowed" : "pointer" }}>
          {saving ? t("Đang lưu...", "Saving...") : t("Lưu", "Save")}
        </button>
        <button type="button" onClick={onDone}
          className="px-4 py-2 rounded-lg text-sm"
          style={{ background: "transparent", color: "#9A8672", border: "1px solid rgba(154,134,114,0.4)", cursor: "pointer" }}>
          {t("Huỷ", "Cancel")}
        </button>
      </div>
    </form>
  );
}

/**
 * Thẻ mục tiêu L&R. Số lớn là điểm thi thật gần nhất; điểm ước tính từ các bài
 * thi thử trong app đứng phụ bên dưới — và thay chỗ số lớn khi chưa có thi thật.
 */
function GoalCard({
  target, deadline, latestReal, estimate, locale, onEdit,
}: {
  target: number; deadline?: string;
  latestReal: { score: number; date: string } | null;
  estimate: { value: number; n: number } | null;
  locale: "vi" | "en"; onEdit: () => void;
}) {
  const { t } = useLocale();
  const current = latestReal?.score ?? estimate?.value ?? null;
  const achieved = current !== null && current >= target;
  const gap = current !== null ? target - current : null;
  const progress = current !== null ? Math.max(0, Math.min(100, Math.round((current / target) * 100))) : 0;
  const estLabel = estimate
    ? t(
        estimate.n === 1 ? "từ bài thi thử gần nhất" : `TB ${estimate.n} bài thi thử gần nhất`,
        estimate.n === 1 ? "from your latest mock test" : `avg of last ${estimate.n} mock tests`,
      )
    : "";

  return (
    <div className="flex flex-col gap-2 h-full">
      <div className="flex items-baseline justify-between gap-2 flex-wrap">
        <div className="text-[11px] font-bold uppercase tracking-widest" style={{ color: "var(--text-muted)" }}>
          {t("MỤC TIÊU", "GOAL")}{" "}
          <span style={{ color: "var(--orange)", fontSize: "0.85rem", letterSpacing: 0 }}>{target}</span>
          <span style={{ letterSpacing: 0 }}>/990</span>
        </div>
        {deadline && (
          <div className="text-xs" style={{ color: "var(--text-muted)" }}>{formatDeadline(deadline, locale)}</div>
        )}
      </div>

      {current === null ? (
        <>
          <div className="leading-none font-bold" style={{ fontFamily: "'Lora', serif", fontSize: "3.5rem", color: "var(--orange)" }}>
            {target}
          </div>
          <p className="text-sm m-0" style={{ color: "var(--text-muted)" }}>
            {t("Chưa có điểm nào. Thêm điểm thi thật hoặc làm một bài thi thử trọn đề để thấy khoảng cách tới mục tiêu.",
               "No scores yet. Add a real test score or take a full mock test to see how far you are from your goal.")}
          </p>
        </>
      ) : (
        <>
          <div className="leading-none font-bold tabular-nums" style={{ fontFamily: "'Lora', serif", fontSize: "3.5rem", color: "var(--orange)" }}>
            {latestReal ? latestReal.score : `~${estimate!.value}`}
          </div>
          <div className="text-xs" style={{ color: "var(--text-muted)" }}>
            {latestReal
              ? `${t("Thi thật gần nhất", "Latest real test")} · ${formatDate(latestReal.date)}`
              : `${t("Ước tính", "Estimate")} · ${estLabel}`}
          </div>
          {latestReal && estimate && (
            <div className="text-xs" style={{ color: "var(--text-muted)" }}>
              {t("Ước tính", "Estimate")}{" "}
              <strong style={{ color: "var(--orange2)" }}>~{estimate.value}</strong> · {estLabel}
            </div>
          )}
          <div className="rounded-full overflow-hidden mt-1" style={{ height: 6, background: "rgba(154,134,114,0.3)" }}
            role="progressbar" aria-valuemin={0} aria-valuemax={target} aria-valuenow={current}>
            <div className="h-full rounded-full" style={{ width: `${progress}%`, background: "var(--orange)" }} />
          </div>
          <div className="text-sm">
            {achieved
              ? <span className="font-semibold" style={{ color: "var(--sage)" }}>✓ {t("Đã đạt mục tiêu!", "Goal achieved!")}</span>
              : <span style={{ color: "var(--text-muted)" }}>
                  {t("Còn thiếu", "Still need")}{" "}
                  <span className="font-bold" style={{ color: "var(--orange2)" }}>{gap}</span>{" "}
                  {t("điểm", "pts")}
                </span>
            }
          </div>
        </>
      )}
      <button onClick={onEdit}
        className="mt-2 self-start px-4 py-1.5 rounded-lg text-sm font-medium transition-colors"
        style={{ background: "transparent", border: "1px solid var(--border-focus)", color: "var(--orange2)", cursor: "pointer" }}>
        {t("Chỉnh mục tiêu", "Edit Goal")}
      </button>
    </div>
  );
}

function SwGoalEditForm({
  currentS, currentW, currentDeadline, studentCode, studentId, studentName, onDone,
}: {
  currentS: number; currentW: number; currentDeadline?: string;
  studentCode: string; studentId: string; studentName: string; onDone: () => void;
}) {
  const { t } = useLocale();
  const [targetS, setTargetS] = useState(String(currentS));
  const [targetW, setTargetW] = useState(String(currentW));
  const [deadline, setDeadline] = useState(currentDeadline ?? "");
  const [saving, setSaving] = useState(false);

  const numS = parseInt(targetS, 10);
  const numW = parseInt(targetW, 10);
  const preview = isNaN(numS) || isNaN(numW) ? null : numS + numW;

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (isNaN(numS) || numS < 0 || numS > 200) return;
    if (isNaN(numW) || numW < 0 || numW > 200) return;
    setSaving(true);
    try {
      await setGoal(studentCode, {
        examType: "sw", swTargetS: numS, swTargetW: numW,
        swDeadline: deadline || undefined,
        studentId, studentName, setByRole: "student", setByName: undefined, updatedAt: new Date().toISOString(),
      });
      onDone();
    } finally { setSaving(false); }
  }

  const inp: React.CSSProperties = {
    padding: "0.4rem 0.6rem", border: "1px solid var(--border-focus)",
    background: "rgba(255,255,255,0.06)", color: "#fff",
    fontSize: "0.85rem", borderRadius: "8px", outline: "none",
    width: "100%", boxSizing: "border-box",
  };

  return (
    <form onSubmit={handleSave} className="flex flex-col gap-3 mt-3">
      <div className="grid grid-cols-2 gap-2">
        <div>
          <label className="block text-[11px] uppercase tracking-wider mb-1" style={{ color: "#9A8672" }}>
            {t("Speaking (0–200)", "Speaking (0–200)")}
          </label>
          <input type="number" min={0} max={200} step={10} value={targetS}
            onChange={(e) => setTargetS(e.target.value)} style={inp} required />
        </div>
        <div>
          <label className="block text-[11px] uppercase tracking-wider mb-1" style={{ color: "#9A8672" }}>
            {t("Writing (0–200)", "Writing (0–200)")}
          </label>
          <input type="number" min={0} max={200} step={10} value={targetW}
            onChange={(e) => setTargetW(e.target.value)} style={inp} required />
        </div>
      </div>
      {preview !== null && (
        <p className="text-xs" style={{ color: "#9A8672" }}>
          {t("Tổng mục tiêu", "Target total")}: <strong style={{ color: "var(--orange2)" }}>{preview}</strong>/400
        </p>
      )}
      <div>
        <label className="block text-[11px] uppercase tracking-wider mb-1" style={{ color: "#9A8672" }}>
          {t("Deadline (tháng/năm)", "Deadline (month/year)")}
        </label>
        <input type="month" value={deadline.slice(0, 7)}
          onChange={(e) => setDeadline(e.target.value ? e.target.value + "-01" : "")} style={inp} />
      </div>
      <div className="flex gap-2">
        <button type="submit" disabled={saving}
          className="px-4 py-2 rounded-lg text-sm font-bold text-white transition-opacity"
          style={{ background: saving ? "var(--border)" : "var(--orange)", cursor: saving ? "not-allowed" : "pointer" }}>
          {saving ? t("Đang lưu...", "Saving...") : t("Lưu", "Save")}
        </button>
        <button type="button" onClick={onDone}
          className="px-4 py-2 rounded-lg text-sm"
          style={{ background: "transparent", color: "#9A8672", border: "1px solid rgba(154,134,114,0.4)", cursor: "pointer" }}>
          {t("Huỷ", "Cancel")}
        </button>
      </div>
    </form>
  );
}

function SwGoalCard({
  targetS, targetW, deadline, latestTotal, locale, onEdit,
}: {
  targetS: number; targetW: number; deadline?: string;
  latestTotal: number | null; locale: "vi" | "en"; onEdit: () => void;
}) {
  const { t } = useLocale();
  const total = targetS + targetW;
  const achieved = latestTotal !== null && latestTotal >= total;
  const gap = latestTotal !== null ? total - latestTotal : null;

  return (
    <div className="flex flex-col gap-2 h-full">
      <div className="text-[11px] font-bold uppercase tracking-widest" style={{ color: "var(--text-muted)" }}>
        {t("MỤC TIÊU S&W", "S&W GOAL")}
      </div>
      <div className="flex items-baseline gap-1.5">
        <span className="leading-none font-bold" style={{ fontFamily: "'Lora', serif", fontSize: "3.5rem", color: "var(--orange)" }}>
          {total}
        </span>
        <span className="text-sm" style={{ color: "var(--text-muted)" }}>/400 {t("điểm S&W", "S&W")}</span>
      </div>
      <div className="text-sm" style={{ color: "var(--text-muted)" }}>
        Speaking <strong style={{ color: "var(--orange2)" }}>{targetS}</strong>
        {" · "}Writing <strong style={{ color: "var(--orange2)" }}>{targetW}</strong>
      </div>
      {deadline && (
        <div className="text-sm" style={{ color: "var(--text-muted)" }}>{formatDeadline(deadline, locale)}</div>
      )}
      {latestTotal !== null && (
        <div className="text-sm mt-1">
          {achieved
            ? <span className="font-semibold" style={{ color: "var(--sage)" }}>✓ {t("Đã đạt mục tiêu!", "Goal achieved!")}</span>
            : <span style={{ color: "var(--text-muted)" }}>
                {t("Còn thiếu", "Still need")}{" "}
                <span className="font-bold" style={{ color: "var(--orange2)" }}>{gap}</span>{" "}
                {t("điểm", "pts")}
              </span>
          }
        </div>
      )}
      <button onClick={onEdit}
        className="mt-3 self-start px-4 py-1.5 rounded-lg text-sm font-medium transition-colors"
        style={{ background: "transparent", border: "1px solid var(--border-focus)", color: "var(--orange2)", cursor: "pointer" }}>
        {t("Chỉnh mục tiêu", "Edit Goal")}
      </button>
    </div>
  );
}

function ScoreEntryForm({
  initial, onSubmit, onCancel, submitLabel, savingLabel,
}: {
  initial?: ToeicScore;
  onSubmit: (entry: ToeicScore) => Promise<void>;
  onCancel?: () => void;
  submitLabel: string;
  savingLabel: string;
}) {
  const { t } = useLocale();
  const [saving, setSaving] = useState(false);
  const initialHasParts = initial
    ? (["p1", "p2", "p3", "p4", "p5", "p6", "p7"] as PartKey[]).some((k) => (initial[k] ?? 0) > 0)
    : false;
  const [mode, setMode] = useState<"simple" | "parts">(initialHasParts ? "parts" : "simple");
  const [date, setDate] = useState(initial?.date ?? new Date().toISOString().slice(0, 10));
  const [listening, setListening] = useState(initial?.l !== undefined ? String(initial.l) : "");
  const [reading, setReading] = useState(initial?.r !== undefined ? String(initial.r) : "");
  const [parts, setParts] = useState<Record<PartKey, string>>(() => {
    const base: Record<PartKey, string> = { p1: "", p2: "", p3: "", p4: "", p5: "", p6: "", p7: "" };
    if (initial) for (const k of Object.keys(base) as PartKey[]) if (initial[k] !== undefined) base[k] = String(initial[k]);
    return base;
  });
  const [testname, setTestname] = useState(initial?.testname ?? "");

  function setPart(key: PartKey, val: string) {
    setParts((prev) => ({ ...prev, [key]: val }));
  }

  const lCorrect = (["p1", "p2", "p3", "p4"] as PartKey[]).reduce((s, k) => s + (parseInt(parts[k], 10) || 0), 0);
  const rCorrect = (["p5", "p6", "p7"] as PartKey[]).reduce((s, k) => s + (parseInt(parts[k], 10) || 0), 0);
  const etsAuto = calcEtsScore(
    parseInt(parts.p1, 10) || 0, parseInt(parts.p2, 10) || 0, parseInt(parts.p3, 10) || 0, parseInt(parts.p4, 10) || 0,
    parseInt(parts.p5, 10) || 0, parseInt(parts.p6, 10) || 0, parseInt(parts.p7, 10) || 0,
  );
  const autoLScore = etsAuto.ls;
  const autoRScore = etsAuto.rd;
  const simpleTotal = listening && reading ? (parseInt(listening, 10) || 0) + (parseInt(reading, 10) || 0) : null;

  const [manualOverride, setManualOverride] = useState(
    () => initialHasParts && (initial?.l !== autoLScore || initial?.r !== autoRScore)
  );
  const [manualL, setManualL] = useState(String(initial?.l ?? autoLScore));
  const [manualR, setManualR] = useState(String(initial?.r ?? autoRScore));

  const lScore = manualOverride ? (parseInt(manualL, 10) || 0) : autoLScore;
  const rScore = manualOverride ? (parseInt(manualR, 10) || 0) : autoRScore;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      let entry: ToeicScore;
      if (mode === "simple") {
        const lParsed = parseInt(listening, 10), rParsed = parseInt(reading, 10);
        const l = isNaN(lParsed) ? 0 : lParsed, r = isNaN(rParsed) ? 0 : rParsed;
        if (l < 0 || r < 0 || l > 495 || r > 495) return;
        entry = { score: l + r, date, l, r };
      } else {
        const parsed = (Object.keys(PART_MAX) as PartKey[]).map((k) => ({ key: k, n: parseInt(parts[k], 10) || 0 }));
        if (parsed.some(({ key, n }) => n < 0 || n > PART_MAX[key])) return;
        const l = lScore, r = rScore;
        if (l < 0 || r < 0 || l > 495 || r > 495) return;
        const filledParts = Object.fromEntries(parsed.filter(({ n }) => n > 0).map(({ key, n }) => [key, n])) as Partial<Record<PartKey, number>>;
        entry = { score: l + r, date, l, r, ...filledParts };
      }
      if (testname.trim()) entry.testname = testname.trim();
      await onSubmit(entry);
    } finally { setSaving(false); }
  }

  const inp = "w-full px-3 py-2.5 rounded-lg text-sm outline-none transition-colors";
  const inpStyle: React.CSSProperties = { border: "1px solid var(--border)", background: "var(--bg-primary)", color: "var(--text-primary)" };

  return (
    <form onSubmit={handleSubmit} className="px-5 pb-5 flex flex-col gap-4">
      {/* Mode toggle */}
      <div className="flex gap-1 p-1 rounded-lg self-start" style={{ background: "var(--bg-primary)", border: "1px solid var(--border)" }}>
        {(["simple", "parts"] as const).map((m) => (
          <button key={m} type="button" onClick={() => setMode(m)}
            className="px-3 py-1.5 rounded-md text-xs font-semibold transition-all"
            style={{ background: mode === m ? "var(--orange)" : "transparent", color: mode === m ? "white" : "var(--text-muted)", border: "none", cursor: "pointer" }}>
            {m === "simple" ? t("Tổng điểm", "Total score") : t("Theo từng Part", "By Part")}
          </button>
        ))}
      </div>

      {/* Date + Testname */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-[11px] uppercase tracking-wider mb-1.5" style={{ color: "var(--text-muted)" }}>
            {t("Ngày thi", "Test Date")}
          </label>
          <input type="date" className={inp} style={inpStyle} value={date} onChange={(e) => setDate(e.target.value)} required />
        </div>
        <div>
          <label className="block text-[11px] uppercase tracking-wider mb-1.5" style={{ color: "var(--text-muted)" }}>
            {t("Tên bài test", "Test name")}
          </label>
          <input className={inp} style={inpStyle} value={testname} onChange={(e) => setTestname(e.target.value)} placeholder="EST 2024 Test 1" required />
        </div>
      </div>

      {mode === "simple" ? (
        <>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] uppercase tracking-wider mb-1.5" style={{ color: "var(--text-muted)" }}>
                {t("Điểm Nghe", "Listening")} <span style={{ fontWeight: 400 }}>(0–495)</span>
              </label>
              <input type="number" min={0} max={495} className={inp} style={inpStyle}
                value={listening} onChange={(e) => setListening(e.target.value)} placeholder="300" />
            </div>
            <div>
              <label className="block text-[11px] uppercase tracking-wider mb-1.5" style={{ color: "var(--text-muted)" }}>
                {t("Điểm Đọc", "Reading")} <span style={{ fontWeight: 400 }}>(0–495)</span>
              </label>
              <input type="number" min={0} max={495} className={inp} style={inpStyle}
                value={reading} onChange={(e) => setReading(e.target.value)} placeholder="280" />
            </div>
          </div>
          {simpleTotal !== null && (
            <p className="text-sm" style={{ color: "var(--text-muted)" }}>
              {t("Tổng điểm", "Total")}: <span className="font-bold" style={{ color: "var(--orange)" }}>{simpleTotal}</span>/990
            </p>
          )}
        </>
      ) : (
        <div className="flex flex-col gap-3">
          <div className="rounded-xl p-4" style={{ background: "var(--bg-primary)", border: "1px solid var(--border)" }}>
            <div className="text-[11px] font-bold uppercase tracking-wider mb-3" style={{ color: "var(--orange)" }}>Listening</div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {L_PARTS_INFO.map(({ key, label }) => (
                <div key={key}>
                  <label className="block text-[10px] mb-1" style={{ color: "var(--text-muted)" }}>
                    {label} <span style={{ opacity: 0.6 }}>/{PART_MAX[key]}</span>
                  </label>
                  <input type="number" min={0} max={PART_MAX[key]} className={inp} style={inpStyle}
                    value={parts[key]} onChange={(e) => setPart(key, e.target.value)} placeholder="0" />
                </div>
              ))}
            </div>
            <p className="text-xs mt-2" style={{ color: "var(--text-muted)" }}>
              {t("Tổng đúng", "Correct")}: <strong style={{ color: "var(--orange)" }}>{lCorrect}/100</strong>
              {" → "}{t("Điểm L (tự động)", "Score L (auto)")}: <strong style={{ color: "var(--orange)" }}>~{autoLScore}</strong>
            </p>
          </div>
          <div className="rounded-xl p-4" style={{ background: "var(--bg-primary)", border: "1px solid var(--border)" }}>
            <div className="text-[11px] font-bold uppercase tracking-wider mb-3" style={{ color: "#1E6FA8" }}>Reading</div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {R_PARTS_INFO.map(({ key, label }) => (
                <div key={key}>
                  <label className="block text-[10px] mb-1" style={{ color: "var(--text-muted)" }}>
                    {label} <span style={{ opacity: 0.6 }}>/{PART_MAX[key]}</span>
                  </label>
                  <input type="number" min={0} max={PART_MAX[key]} className={inp} style={inpStyle}
                    value={parts[key]} onChange={(e) => setPart(key, e.target.value)} placeholder="0" />
                </div>
              ))}
            </div>
            <p className="text-xs mt-2" style={{ color: "var(--text-muted)" }}>
              {t("Tổng đúng", "Correct")}: <strong style={{ color: "#1E6FA8" }}>{rCorrect}/100</strong>
              {" → "}{t("Điểm R (tự động)", "Score R (auto)")}: <strong style={{ color: "#1E6FA8" }}>~{autoRScore}</strong>
            </p>
          </div>

          <div className="rounded-xl p-4" style={{ background: "var(--bg-primary)", border: "1px solid var(--border)" }}>
            <label className="flex items-center gap-2 text-xs font-medium" style={{ color: "var(--text-secondary)" }}>
              <input type="checkbox" checked={manualOverride} onChange={(e) => setManualOverride(e.target.checked)} />
              {t("Ghi đè điểm ước tính thủ công", "Manually override estimated score")}
            </label>
            {manualOverride ? (
              <div className="grid grid-cols-2 gap-3 mt-3">
                <div>
                  <label className="block text-[11px] uppercase tracking-wider mb-1.5" style={{ color: "var(--text-muted)" }}>
                    {t("Điểm L (thủ công)", "L score (manual)")}
                  </label>
                  <input type="number" min={0} max={495} className={inp} style={inpStyle}
                    value={manualL} onChange={(e) => setManualL(e.target.value)} />
                </div>
                <div>
                  <label className="block text-[11px] uppercase tracking-wider mb-1.5" style={{ color: "var(--text-muted)" }}>
                    {t("Điểm R (thủ công)", "R score (manual)")}
                  </label>
                  <input type="number" min={0} max={495} className={inp} style={inpStyle}
                    value={manualR} onChange={(e) => setManualR(e.target.value)} />
                </div>
              </div>
            ) : null}
            <p className="text-sm font-semibold mt-3" style={{ color: "var(--text-muted)" }}>
              {t("Điểm ước tính", "Estimated total")}:{" "}
              <span style={{ color: "var(--orange)", fontFamily: "'Lora', serif", fontSize: "1.1rem" }}>{lScore + rScore}</span>/990
            </p>
          </div>
        </div>
      )}

      <div className="flex gap-2">
        <button type="submit" disabled={saving} className="self-start px-5 py-2.5 rounded-lg text-sm font-bold text-white"
          style={{ background: saving ? "var(--border)" : "var(--orange)", cursor: saving ? "not-allowed" : "pointer", border: "none" }}>
          {saving ? savingLabel : submitLabel}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel}
            className="self-start px-5 py-2.5 rounded-lg text-sm"
            style={{ background: "transparent", border: "1px solid var(--border)", color: "var(--text-muted)", cursor: "pointer" }}>
            {t("Huỷ", "Cancel")}
          </button>
        )}
      </div>
    </form>
  );
}

/** Một điểm thi thật trong lịch sử chung — mở chi tiết Part, sửa, xoá, chữa bài. */
function RealScoreRow({ score, highlight, onDelete, onEdit, onReview }: {
  score: ToeicScore; highlight: boolean; onDelete: () => void;
  onEdit: (entry: ToeicScore) => Promise<void>;
  onReview: () => void;
}) {
  const { t } = useLocale();
  const [expanded, setExpanded] = useState(false);
  const [editing, setEditing] = useState(false);
  const l = getListening(score), r = getReading(score);
  const hasPartScores = (["p1","p2","p3","p4","p5","p6","p7"] as const).some((k) => (score[k] ?? 0) > 0);

  return (
    <>
      <RowShell
        day={formatDate(score.date)}
        badge={<KindBadge kind="real" />}
        title={score.testname || t("Kỳ thi TOEIC", "TOEIC test")}
        sub={`Listening ${l ?? "–"} · Reading ${r ?? "–"}`}
        score={score.score}
        scoreColor={highlight ? "var(--orange)" : undefined}
        highlight={highlight}
        right={
          <span className="w-full sm:w-auto flex items-center sm:justify-end gap-2 flex-wrap">
            {hasPartScores && (
              <button type="button" onClick={onReview}
                className="text-[11px] px-2 py-1 rounded font-semibold transition-opacity hover:opacity-80"
                style={{ color: "#3b5bdb", border: "1px solid rgba(59,91,219,0.3)", background: "rgba(59,91,219,0.06)", cursor: "pointer" }}>
                📋 {t("Chữa bài", "Review")}
              </button>
            )}
            <button type="button" onClick={() => { setExpanded((o) => !o); setEditing(false); }}
              aria-expanded={expanded && !editing}
              className="text-[11px] px-2 py-1 rounded font-semibold transition-opacity hover:opacity-80"
              style={{ color: "var(--orange)", background: "none", border: "none", cursor: "pointer" }}>
              {t("Chi tiết", "Details")} {expanded && !editing ? "▲" : "▼"}
            </button>
            <button type="button" onClick={() => { setEditing(true); setExpanded(true); }}
              className="text-[11px] px-2 py-1 rounded font-semibold transition-opacity hover:opacity-80"
              style={{ color: "var(--orange)", border: "1px solid var(--border-focus)", background: "none", cursor: "pointer" }}>
              {t("Sửa", "Edit")}
            </button>
            <button type="button" onClick={onDelete}
              className="text-[11px] px-2 py-1 rounded transition-colors"
              style={{ color: "#c62828", border: "1px solid rgba(198,40,40,0.3)", background: "none", cursor: "pointer" }}>
              {t("Xoá", "Del")}
            </button>
          </span>
        }
      />
      {expanded && editing && (
        <div style={{ background: "rgba(196,98,45,0.03)", borderTop: "1px solid var(--border)" }} className="pt-4">
          <ScoreEntryForm
            initial={score}
            submitLabel={t("Lưu thay đổi", "Save changes")}
            savingLabel={t("Đang lưu...", "Saving...")}
            onSubmit={async (entry) => { await onEdit(entry); setEditing(false); }}
            onCancel={() => { setEditing(false); setExpanded(false); }}
          />
        </div>
      )}
      {expanded && !editing && (
        <div className="px-4 py-3" style={{ background: "rgba(196,98,45,0.03)", borderTop: "1px solid var(--border)" }}>
          <div className="flex flex-wrap gap-2 text-[11px]">
            {(["p1", "p2", "p3", "p4", "p5", "p6", "p7"] as const).map((k) => {
              const v = score[k];
              if (v === undefined) return null;
              const isL = ["p1", "p2", "p3", "p4"].includes(k);
              return (
                <span key={k} className="px-2 py-0.5 rounded font-bold"
                  style={{
                    background: isL ? "var(--accent-faint)" : "rgba(30,111,168,0.1)",
                    color: isL ? "var(--accent-primary)" : "#1E6FA8",
                    border: isL ? "1px solid var(--border-focus)" : "1px solid rgba(30,111,168,0.22)",
                  }}>
                  P{k[1]}: {v}/{PART_MAX[k]}
                </span>
              );
            })}
            {!hasPartScores && (
              <span style={{ color: "var(--text-muted)" }}>{t("Chưa nhập điểm từng Part.", "No per-part scores entered.")}</span>
            )}
            {score.note && <span className="ml-2 italic" style={{ color: "var(--text-muted)" }}>{score.note}</span>}
          </div>
        </div>
      )}
    </>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// SW SCORE COMPONENTS
// ═══════════════════════════════════════════════════════════════════════════════

function SwScoreEntryForm({
  initial, onSubmit, onCancel, submitLabel, savingLabel,
}: {
  initial?: SwScore;
  onSubmit: (entry: SwScore) => Promise<void>;
  onCancel?: () => void;
  submitLabel: string;
  savingLabel: string;
}) {
  const { t } = useLocale();
  const [saving, setSaving] = useState(false);
  const [date, setDate] = useState(initial?.date ?? new Date().toISOString().slice(0, 10));
  const [speaking, setSpeaking] = useState(initial?.s !== undefined ? String(initial.s) : "");
  const [writing, setWriting] = useState(initial?.w !== undefined ? String(initial.w) : "");
  const [testname, setTestname] = useState(initial?.testname ?? "");

  const numS = parseInt(speaking, 10);
  const numW = parseInt(writing, 10);
  const total = isNaN(numS) || isNaN(numW) ? null : numS + numW;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const s = isNaN(numS) ? 0 : numS;
    const w = isNaN(numW) ? 0 : numW;
    if (s < 0 || s > 200 || w < 0 || w > 200) return;
    setSaving(true);
    try {
      const entry: SwScore = { total: s + w, date, s, w };
      if (testname.trim()) entry.testname = testname.trim();
      await onSubmit(entry);
    } finally { setSaving(false); }
  }

  const inp = "w-full px-3 py-2.5 rounded-lg text-sm outline-none transition-colors";
  const inpStyle: React.CSSProperties = { border: "1px solid var(--border)", background: "var(--bg-primary)", color: "var(--text-primary)" };

  return (
    <form onSubmit={handleSubmit} className="px-5 pb-5 flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-[11px] uppercase tracking-wider mb-1.5" style={{ color: "var(--text-muted)" }}>
            {t("Ngày thi", "Test Date")}
          </label>
          <input type="date" className={inp} style={inpStyle} value={date} onChange={(e) => setDate(e.target.value)} required />
        </div>
        <div>
          <label className="block text-[11px] uppercase tracking-wider mb-1.5" style={{ color: "var(--text-muted)" }}>
            {t("Tên bài test", "Test name")}
          </label>
          <input className={inp} style={inpStyle} value={testname} onChange={(e) => setTestname(e.target.value)} placeholder="ETS S&W Test 1" required />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-[11px] uppercase tracking-wider mb-1.5" style={{ color: "var(--text-muted)" }}>
            Speaking <span style={{ fontWeight: 400 }}>(0–200)</span>
          </label>
          <input type="number" min={0} max={200} step={10} className={inp} style={inpStyle}
            value={speaking} onChange={(e) => setSpeaking(e.target.value)} placeholder="130" />
        </div>
        <div>
          <label className="block text-[11px] uppercase tracking-wider mb-1.5" style={{ color: "var(--text-muted)" }}>
            Writing <span style={{ fontWeight: 400 }}>(0–200)</span>
          </label>
          <input type="number" min={0} max={200} step={10} className={inp} style={inpStyle}
            value={writing} onChange={(e) => setWriting(e.target.value)} placeholder="140" />
        </div>
      </div>

      {total !== null && (
        <p className="text-sm" style={{ color: "var(--text-muted)" }}>
          {t("Tổng điểm", "Total")}: <span className="font-bold" style={{ color: "var(--orange)" }}>{total}</span>/400
        </p>
      )}

      <div className="flex gap-2">
        <button type="submit" disabled={saving} className="self-start px-5 py-2.5 rounded-lg text-sm font-bold text-white"
          style={{ background: saving ? "var(--border)" : "var(--orange)", cursor: saving ? "not-allowed" : "pointer", border: "none" }}>
          {saving ? savingLabel : submitLabel}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel}
            className="self-start px-5 py-2.5 rounded-lg text-sm"
            style={{ background: "transparent", border: "1px solid var(--border)", color: "var(--text-muted)", cursor: "pointer" }}>
            {t("Huỷ", "Cancel")}
          </button>
        )}
      </div>
    </form>
  );
}

function SwScoreRow({ score, isNewest, onDelete, onEdit }: {
  score: SwScore; isNewest: boolean; onDelete: () => void;
  onEdit: (entry: SwScore) => Promise<void>;
}) {
  const { t } = useLocale();
  const [editing, setEditing] = useState(false);

  return (
    <>
      <tr className="border-b transition-colors"
        style={{ borderColor: "var(--border)", background: isNewest ? "var(--accent-faint)" : "transparent" }}>
        <td className="py-3.5 px-4 text-sm" style={{ color: "var(--text-secondary)" }}>
          {formatDate(score.date)}
          {score.testname && (
            <div className="text-[11px] mt-0.5 truncate max-w-[160px]" style={{ color: "var(--text-muted)" }}>{score.testname}</div>
          )}
        </td>
        <td className="py-3.5 px-4 text-sm font-bold"
          style={{ fontFamily: "'Lora', serif", color: isNewest ? "var(--orange)" : "var(--text-primary)" }}>
          {score.total}
        </td>
        <td className="py-3.5 px-4 text-sm" style={{ color: "var(--text-secondary)" }}>{score.s}</td>
        <td className="py-3.5 px-4 text-sm" style={{ color: "var(--text-secondary)" }}>{score.w}</td>
        <td className="py-3.5 px-4 text-right">
          <div className="flex items-center justify-end gap-2 flex-wrap">
            <button onClick={() => setEditing(true)}
              className="text-[11px] px-2 py-1 rounded font-semibold transition-opacity hover:opacity-80"
              style={{ color: "var(--orange)", border: "1px solid var(--border-focus)", background: "none", cursor: "pointer" }}>
              {t("Sửa", "Edit")}
            </button>
            <button onClick={onDelete}
              className="text-[11px] px-2 py-1 rounded transition-colors"
              style={{ color: "#c62828", border: "1px solid rgba(198,40,40,0.3)", background: "none", cursor: "pointer" }}>
              {t("Xoá", "Del")}
            </button>
          </div>
        </td>
      </tr>
      {editing && (
        <tr style={{ background: "rgba(196,98,45,0.03)", borderBottom: `1px solid var(--border)` }}>
          <td colSpan={5} className="p-0">
            <SwScoreEntryForm
              initial={score}
              submitLabel={t("Lưu thay đổi", "Save changes")}
              savingLabel={t("Đang lưu...", "Saving...")}
              onSubmit={async (entry) => { await onEdit(entry); setEditing(false); }}
              onCancel={() => setEditing(false)}
            />
          </td>
        </tr>
      )}
    </>
  );
}

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN PAGE
// ═══════════════════════════════════════════════════════════════════════════════

export function ScoresClient({ attempts: attemptsProp, groupMeta, attemptsError }: {
  /** Lượt làm bài ở khu Luyện đề; null khi đang ở mục khác (không cần nạp) */
  attempts: ClientAttempt[] | null;
  groupMeta: GroupMeta[];
  attemptsError: boolean;
}) {
  const { t, locale } = useLocale();
  const { profile, loading: profileLoading } = useProfile();
  const studentCode = profile?.studentCode ?? null;
  const { student, loading: studentLoading } = useStudent(studentCode);
  const { goal, loading: goalLoading } = useGoal(studentCode);

  const [editingGoal, setEditingGoal] = useState(false);
  const [deleteKey, setDeleteKey] = useState<number | null>(null);
  const [reviewScore, setReviewScore] = useState<ToeicScore | null>(null);
  // null ⇒ dùng kỳ thi đã lưu trong goal; khác null ⇒ HV vừa bấm toggle
  const [examOverride, setExamOverride] = useState<ExamType | null>(null);
  const examType: ExamType = examOverride ?? goalExamType(goal);
  const [adding, setAdding] = useState(false);
  const [historyFilter, setHistoryFilter] = useState<HistoryFilter>({ kind: "all", group: null });
  const historyRef = useRef<HTMLDivElement>(null);
  const attempts = useMemo(() => attemptsProp ?? [], [attemptsProp]);

  const loading = profileLoading || studentLoading || goalLoading;

  const sortedScores = useMemo<ToeicScore[]>(
    () => (student?.scores ? [...student.scores].sort((a, b) => b.date.localeCompare(a.date)) : []),
    [student?.scores],
  );
  const latestReal = sortedScores[0] ? { score: sortedScores[0].score, date: sortedScores[0].date } : null;
  const estimate = useMemo(() => estimateFromMocks(attempts), [attempts]);

  // Biểu đồ L&R: thi thật + bài thi thử trọn đề trong app (đủ 7 part, chế độ thi thử).
  const lrChartPoints = useMemo<ChartPoint[]>(() => [
    ...(student?.scores ?? []).map((s) => ({ score: s.score, date: s.date, kind: "real" as const, label: s.testname })),
    ...attempts.filter(isChartMock).map((a) => ({
      score: a.total!, date: vnStamp(a.atISO), kind: "mock" as const, label: `${a.groupLabel} · ${a.testTitle}`,
    })),
  ], [student?.scores, attempts]);

  const sortedSwScores: SwScore[] = student?.swScores
    ? [...student.swScores].sort((a, b) => b.date.localeCompare(a.date))
    : [];
  const latestSwTotal = sortedSwScores[0]?.total ?? null;

  async function handleDelete(displayIndex: number) {
    if (!studentCode) return;
    const scoreToDelete = sortedScores[displayIndex];
    if (!window.confirm(`${t("Xoá điểm", "Delete score")} ${scoreToDelete.score} (${formatDate(scoreToDelete.date)})?`)) return;
    const originalScores: ToeicScore[] = student?.scores ? [...student.scores] : [];
    const originalIndex = originalScores.findIndex(
      (s) => s.date === scoreToDelete.date && s.score === scoreToDelete.score
    );
    if (originalIndex === -1) return;
    setDeleteKey(displayIndex);
    try { await deleteStudentScore(studentCode, originalIndex); }
    finally { setDeleteKey(null); }
  }

  async function handleEdit(displayIndex: number, updated: ToeicScore) {
    if (!studentCode) return;
    const scoreToEdit = sortedScores[displayIndex];
    const originalScores: ToeicScore[] = student?.scores ? [...student.scores] : [];
    const originalIndex = originalScores.findIndex(
      (s) => s.date === scoreToEdit.date && s.score === scoreToEdit.score
    );
    if (originalIndex === -1) return;
    await updateStudentScore(studentCode, originalIndex, updated);
  }

  /** Đổi kỳ thi đang xem; ghi lại vào goal để dashboard/missions bám theo. */
  async function switchExam(next: ExamType) {
    if (next === examType) return;
    setExamOverride(next);
    setEditingGoal(false);
    setAdding(false);
    if (studentCode && goal) await setGoal(studentCode, { examType: next });
  }

  async function handleDeleteSw(displayIndex: number) {
    if (!studentCode) return;
    const target = sortedSwScores[displayIndex];
    if (!window.confirm(`${t("Xoá điểm", "Delete score")} ${target.total} (${formatDate(target.date)})?`)) return;
    const original: SwScore[] = student?.swScores ? [...student.swScores] : [];
    const originalIndex = original.findIndex((s) => s.date === target.date && s.total === target.total);
    if (originalIndex === -1) return;
    setDeleteKey(displayIndex);
    try { await deleteStudentSwScore(studentCode, originalIndex); }
    finally { setDeleteKey(null); }
  }

  async function handleEditSw(displayIndex: number, updated: SwScore) {
    if (!studentCode) return;
    const target = sortedSwScores[displayIndex];
    const original: SwScore[] = student?.swScores ? [...student.swScores] : [];
    const originalIndex = original.findIndex((s) => s.date === target.date && s.total === target.total);
    if (originalIndex === -1) return;
    await updateStudentSwScore(studentCode, originalIndex, updated);
  }

  /** Bấm một dạng bài ở "Nên luyện gì tiếp" → lọc lịch sử theo dạng đó rồi cuộn xuống. */
  function pickGroup(groupKey: string) {
    setHistoryFilter({ kind: groupKey.startsWith("full-") ? "mock" : "part", group: groupKey });
    historyRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  if (loading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-8 w-48 rounded-xl" style={{ background: "var(--border)" }} />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="h-52 rounded-2xl" style={{ background: "var(--border)" }} />
          <div className="h-52 rounded-2xl" style={{ background: "var(--border)" }} />
        </div>
        <div className="h-16 rounded-2xl" style={{ background: "var(--border)" }} />
        <div className="h-40 rounded-2xl" style={{ background: "var(--border)" }} />
      </div>
    );
  }

  if (!studentCode) {
    return (
      <div className="space-y-3">
        <PageHeading title={t("Kết quả", "Results")} />
        <p className="text-sm" style={{ color: "var(--text-muted)" }}>
          {t("Chưa có mã học viên. Liên hệ giáo viên để được thêm vào hệ thống.", "No student code. Contact your teacher to be added to the system.")}
        </p>
      </div>
    );
  }

  const hasGoal = goalTotal(goal) !== null;

  return (
    <div className="space-y-4">
      {/* ── Kết quả — điểm thi thật + kết quả luyện đề trong app ── */}
        <div className="space-y-4">
          <PageHeading
            title={t("Kết quả", "Results")}
            actions={
              <button type="button" onClick={() => setAdding((v) => !v)} aria-expanded={adding}
                className="px-3.5 py-2 rounded-lg text-sm font-bold text-white"
                style={{ background: adding ? "var(--text-muted)" : "var(--orange)", border: "none", cursor: "pointer" }}>
                {adding ? t("Đóng", "Close") : `+ ${t("Thêm điểm", "Add score")}`}
              </button>
            }
          />

          {/* ── Toggle kỳ thi: L&R / S&W ── */}
          <div className="flex gap-1 p-1 rounded-lg self-start w-fit"
            style={{ background: "var(--bg-primary)", border: "1px solid var(--border)" }}>
            {([
              { key: "lr" as const, label: t("Listening & Reading", "Listening & Reading") },
              { key: "sw" as const, label: t("Speaking & Writing", "Speaking & Writing") },
            ]).map((x) => (
              <button key={x.key} type="button" onClick={() => switchExam(x.key)}
                aria-pressed={examType === x.key}
                className="px-3 py-1.5 rounded-md text-xs font-semibold transition-all"
                style={{
                  background: examType === x.key ? "var(--orange)" : "transparent",
                  color: examType === x.key ? "white" : "var(--text-muted)",
                  border: "none", cursor: "pointer",
                }}>
                {x.label}
              </button>
            ))}
          </div>

          {/* ── Nhập điểm thi thật (mở từ nút ở đầu trang) ── */}
          {adding && (
            <div className="rounded-2xl overflow-hidden" style={{ border: "1px solid var(--border-focus)", background: "var(--bg-elevated)" }}>
              <div className="px-5 pt-4 pb-3">
                <h2 className="font-semibold text-base m-0" style={{ color: "var(--text-primary)" }}>
                  {examType === "sw" ? t("Nhập điểm thi Speaking & Writing", "Add a Speaking & Writing score") : t("Nhập điểm thi thật", "Add a real test score")}
                </h2>
                {examType === "lr" && (
                  <p className="text-xs mt-1 mb-0" style={{ color: "var(--text-muted)" }}>
                    {t("Bài thi thử làm trong app tự có trong lịch sử, không cần nhập.", "Mock tests taken in the app are added automatically.")}
                  </p>
                )}
              </div>
              {examType === "sw" ? (
                <SwScoreEntryForm
                  submitLabel={t("Lưu kết quả", "Save")}
                  savingLabel={t("Đang lưu...", "Saving...")}
                  onSubmit={async (entry) => { await pushStudentSwScore(studentCode, entry); setAdding(false); }}
                  onCancel={() => setAdding(false)}
                />
              ) : (
                <ScoreEntryForm
                  submitLabel={t("Lưu kết quả", "Save")}
                  savingLabel={t("Đang lưu...", "Saving...")}
                  onSubmit={async (entry) => { await pushStudentScore(studentCode, entry); setAdding(false); }}
                  onCancel={() => setAdding(false)}
                />
              )}
            </div>
          )}

          {/* ── 1. Mình đang ở đâu: mục tiêu + biểu đồ ── */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-2xl p-6" style={{ background: "var(--ink2, var(--journal-ink))" }}>
              {editingGoal ? (
                <>
                  <div className="text-[11px] font-bold uppercase tracking-widest mb-2" style={{ color: "#9A8672" }}>
                    {t("Chỉnh mục tiêu", "Edit Goal")}
                  </div>
                  {examType === "sw" ? (
                    <SwGoalEditForm
                      currentS={goal?.swTargetS ?? 130}
                      currentW={goal?.swTargetW ?? 130}
                      currentDeadline={goal?.swDeadline}
                      studentCode={studentCode}
                      studentId={profile?.id ?? ""}
                      studentName={profile?.displayName ?? ""}
                      onDone={() => setEditingGoal(false)}
                    />
                  ) : (
                    <GoalEditForm
                      currentTarget={goal?.target ?? 500}
                      currentDeadline={goal?.deadline}
                      studentCode={studentCode}
                      studentId={profile?.id ?? ""}
                      studentName={profile?.displayName ?? ""}
                      onDone={() => setEditingGoal(false)}
                    />
                  )}
                </>
              ) : hasGoal ? (
                examType === "sw" ? (
                  <SwGoalCard
                    targetS={goal?.swTargetS ?? 0}
                    targetW={goal?.swTargetW ?? 0}
                    deadline={goal?.swDeadline}
                    latestTotal={latestSwTotal}
                    locale={locale}
                    onEdit={() => setEditingGoal(true)}
                  />
                ) : (
                  <GoalCard target={goal!.target!} deadline={goal!.deadline}
                    latestReal={latestReal} estimate={estimate}
                    locale={locale} onEdit={() => setEditingGoal(true)} />
                )
              ) : (
                <div className="flex flex-col gap-3">
                  <p className="text-sm" style={{ color: "var(--text-muted)" }}>
                    {examType === "sw"
                      ? t("Bạn chưa đặt mục tiêu TOEIC Speaking & Writing.", "You haven't set a TOEIC Speaking & Writing goal yet.")
                      : t("Bạn chưa đặt mục tiêu điểm TOEIC.", "You haven't set a TOEIC goal yet.")}
                  </p>
                  {examType === "lr" && (latestReal || estimate) && (
                    <p className="text-sm m-0" style={{ color: "var(--text-muted)" }}>
                      {latestReal
                        ? <>{t("Thi thật gần nhất", "Latest real test")}: <strong style={{ color: "var(--orange2)" }}>{latestReal.score}</strong></>
                        : <>{t("Ước tính", "Estimate")}: <strong style={{ color: "var(--orange2)" }}>~{estimate!.value}</strong></>}
                    </p>
                  )}
                  <button onClick={() => setEditingGoal(true)}
                    className="self-start px-4 py-2 rounded-lg text-sm font-bold text-white"
                    style={{ background: "var(--orange)", border: "none", cursor: "pointer" }}>
                    {t("Đặt mục tiêu ngay", "Set a Goal")}
                  </button>
                </div>
              )}
            </div>

            <div className="rounded-2xl p-5" style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)", boxShadow: "var(--shadow-sm)" }}>
              <h2 className="font-semibold text-base mb-3" style={{ color: "var(--text-primary)" }}>
                {t("Phân tích điểm số", "Score Analysis")}
              </h2>
              {examType === "sw" ? (
                <ScoreChart
                  points={sortedSwScores.map((s) => ({ score: s.total, date: s.date, kind: "real" as const, label: s.testname }))}
                  noDataLabel={t("Chưa có dữ liệu", "No data yet")}
                  maxFloor={200}
                />
              ) : (
                <ScoreChart points={lrChartPoints} noDataLabel={t("Chưa có dữ liệu", "No data yet")} />
              )}
            </div>
          </div>

          {examType === "lr" ? (
            <>
              {/* Mục tiêu part theo tháng (GV đặt) */}
              <PartGoalHistorySection />

              {/* ── 2. Đang làm dở · 3. Nên luyện gì tiếp ── */}
              <UnfinishedList attempts={attempts} />
              <NextUp attempts={attempts} groupMeta={groupMeta} onPick={pickGroup} />

              {/* ── 4. Lịch sử chung ── */}
              <div ref={historyRef} style={{ scrollMarginTop: 96 }}>
                <LrHistory
                  scores={sortedScores}
                  attempts={attempts}
                  attemptsError={attemptsError}
                  filter={historyFilter}
                  onFilter={setHistoryFilter}
                  onAddScore={() => { setAdding(true); window.scrollTo({ top: 0, behavior: "smooth" }); }}
                  renderReal={(s, i, highlight) => (
                    <RealScoreRow score={s} highlight={highlight}
                      onDelete={() => { if (deleteKey === null) void handleDelete(i); }}
                      onEdit={(entry) => handleEdit(i, entry)}
                      onReview={() => setReviewScore(s)} />
                  )}
                />
              </div>
            </>
          ) : (
            <div className="rounded-2xl overflow-hidden" style={{ border: "1px solid var(--border)", background: "var(--bg-elevated)", boxShadow: "var(--shadow-sm)" }}>
              <div className="px-5 py-4" style={{ borderBottom: "1px solid var(--border)" }}>
                <h2 className="font-semibold text-base" style={{ color: "var(--text-primary)" }}>
                  {t("Lịch sử điểm", "Score History")}
                </h2>
              </div>
              {sortedSwScores.length === 0 ? (
                <div className="text-center py-10">
                  <p className="text-sm font-semibold" style={{ color: "var(--text-primary)" }}>
                    {t("Chưa có điểm thi nào", "No test scores yet")}
                  </p>
                  <p className="text-xs mt-1" style={{ color: "var(--text-muted)" }}>
                    {t("Bấm “+ Thêm điểm” ở đầu trang để nhập kết quả.", "Use “+ Add score” at the top to add your first score.")}
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr style={{ borderBottom: "1px solid var(--border)", background: "var(--bg-primary)" }}>
                        {[t("Ngày thi", "Date"), t("Điểm Tổng", "Total"), "Speaking", "Writing", ""].map((h, i) => (
                          <th key={i} className={`px-4 py-3 text-left text-[11px] font-bold uppercase tracking-wider ${i === 4 ? "text-right" : ""}`}
                            style={{ color: "var(--text-muted)" }}>
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {sortedSwScores.map((s, i) => (
                        <SwScoreRow key={`${s.date}-${s.total}-${i}`} score={s} isNewest={i === 0}
                          onDelete={() => deleteKey === null && handleDeleteSw(i)}
                          onEdit={(entry) => handleEditSw(i, entry)} />
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>

      {/* ── Review Drawer ── */}
      <ReviewDrawer
        score={reviewScore}
        studentCode={studentCode ?? ""}
        onClose={() => setReviewScore(null)}
      />
    </div>
  );
}
