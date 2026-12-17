"use client";

/**
 * "Đã giao" trong kho bài và khung soạn: bài này đã nằm trong BTVN của HV nào,
 * ngày nào, HV đã làm chưa.
 *
 * Nguồn: `students/{code}/homework` (gồm cả bản BTVN lớp chép xuống và bài
 * riêng) + dấu tick ở `submissions/{code}` (HV tự tick hoặc hệ thống tự chấm).
 * Nhận ra bài theo mã kho, mã bộ thẻ, hoặc link (link tên miền cũ/mới đều quy về
 * đường dẫn trong web) — nên cả bài giao trước khi có kho cũng được tính.
 */

import { useMemo, useState } from "react";

import { useAllStudents } from "@/hooks/firebase/useAllStudents";
import { useAllSubmissions } from "@/hooks/firebase/useAllSubmissions";
import type { Homework, HwItem } from "@/lib/firebase/types";
import { HW_CATS } from "@/lib/homework/library";
import { ddmm, keysOf, usedMap } from "./draft";

export type AssignTarget = { type: "student"; code: string } | { type: "class"; memberCodes: string[] };

type Rec = { date: string; hwId: string; personal: boolean; done: boolean };

export type StudentRow = { code: string; name: string; date: string; personal: boolean; done: boolean };

export type AssignInfo =
  | { mode: "student"; lastDate: string; times: number; done: boolean }
  | { mode: "class"; n: number; of: number; done: number; rows: StudentRow[] }
  | { mode: "plain"; lastDate: string };

export type AssignLookup = (it: { catalogId?: string; deckId?: string; link?: string }) => AssignInfo | null;

function asList(v: unknown): Homework[] {
  if (Array.isArray(v)) return v.filter(Boolean) as Homework[];
  if (v && typeof v === "object") return Object.values(v) as Homework[];
  return [];
}

type StudentLike = { id: string; name?: string; homework?: unknown };

/**
 * Phần tính thuần (không hook) — dựng chỉ mục "bài → HV → các lần giao" rồi
 * trả hàm tra. Tách riêng để chạy thử được không cần Firebase.
 */
export function makeAssignLookup(args: {
  mode?: AssignTarget["type"];
  codes: string[];
  students: StudentLike[];
  allSubmissions: Record<string, Record<string, { ticked?: boolean }> | undefined>;
  excludeHwId?: string;
  history?: Homework[];
}): AssignLookup {
  const { mode, codes, students, allSubmissions, excludeHwId, history } = args;

  if (!mode) {
    const plain = usedMap(history, excludeHwId);
    return (it) => {
      for (const k of keysOf(it)) {
        const d = plain.get(k);
        if (d) return { mode: "plain", lastDate: d };
      }
      return null;
    };
  }

  // khoá bài → mã HV → các lần giao
  const index = new Map<string, Map<string, Rec[]>>();
  const byCode = new Map(students.map((s) => [s.id, s]));
  for (const code of codes) {
    const st = byCode.get(code);
    if (!st) continue;
    const subs = allSubmissions[code] ?? {};
    for (const hw of asList(st.homework)) {
      if (!hw?.id || hw.id === excludeHwId) continue;
      for (const { key: sec } of HW_CATS) {
        ((hw[sec] as HwItem[] | undefined) ?? []).forEach((it, i) => {
          if (!it) return;
          const rec: Rec = {
            date: hw.date,
            hwId: hw.id,
            personal: !!it.personal,
            done: !!subs[`${hw.id}_${sec}_${i}`]?.ticked,
          };
          for (const k of keysOf(it)) {
            let m = index.get(k);
            if (!m) index.set(k, (m = new Map()));
            const arr = m.get(code) ?? [];
            arr.push(rec);
            m.set(code, arr);
          }
        });
      }
    }
  }
  const names = new Map(students.map((s) => [s.id, s.name ?? s.id]));

  return (it) => {
    // Gộp các khoá của bài (mã kho + link) về từng HV, bỏ trùng lần giao.
    const perCode = new Map<string, Map<string, Rec>>();
    for (const k of keysOf(it)) {
      for (const [code, recs] of index.get(k) ?? []) {
        const m = perCode.get(code) ?? new Map<string, Rec>();
        for (const r of recs) {
          const prev = m.get(r.hwId);
          m.set(r.hwId, prev ? { ...prev, done: prev.done || r.done } : r);
        }
        perCode.set(code, m);
      }
    }
    if (perCode.size === 0) return null;

    const rows: StudentRow[] = [...perCode.entries()].map(([code, m]) => {
      const recs = [...m.values()].sort((a, b) => b.date.localeCompare(a.date));
      return {
        code,
        name: names.get(code) ?? code,
        date: recs[0].date,
        personal: recs[0].personal,
        done: recs.some((r) => r.done),
      };
    });

    if (mode === "student") {
      const recs = [...(perCode.get(codes[0])?.values() ?? [])];
      return { mode: "student", lastDate: rows[0].date, times: recs.length, done: recs.some((r) => r.done) };
    }
    return {
      mode: "class",
      n: rows.length,
      of: codes.length,
      done: rows.filter((r) => r.done).length,
      rows: rows.sort((a, b) => Number(a.done) - Number(b.done) || a.name.localeCompare(b.name)),
    };
  };
}

/**
 * Tra "đã giao" cho đối tượng đang soạn. Không có đối tượng (soạn mẫu, buổi
 * giáo trình) thì dùng `history` như trước: chỉ biết ngày giao gần nhất.
 * `excludeHwId` = BTVN đang soạn — tự lưu có thể đã ghi nó xuống HV, không được
 * tính là "đã giao".
 */
export function useAssignLookup(opts: {
  target?: AssignTarget;
  history?: Homework[];
  excludeHwId?: string;
}): AssignLookup {
  const { target, history, excludeHwId } = opts;
  const { students } = useAllStudents();
  const { allSubmissions } = useAllSubmissions();
  // Khoá chuỗi để trang truyền object mới mỗi lần render cũng không dựng lại chỉ mục.
  const mode = target?.type;
  const tKey = !target ? "" : target.type === "student" ? target.code : target.memberCodes.join(",");
  return useMemo(
    () =>
      makeAssignLookup({
        mode,
        codes: tKey ? tKey.split(",") : [],
        students,
        allSubmissions,
        excludeHwId,
        history,
      }),
    [mode, tKey, students, allSubmissions, excludeHwId, history],
  );
}

const TONE = {
  ok: { background: "rgba(74,124,89,.12)", color: "#3F7D54" },
  warn: { background: "rgba(176,122,26,.13)", color: "#9A6A12" },
};

/** Nhãn "Đã giao …". Ở trang lớp, rê chuột / chạm vào để xem từng HV. */
export function AssignedBadge({ info }: { info: AssignInfo | null }) {
  if (!info) return null;
  const cls = "text-[10.5px] font-semibold px-1.5 py-px rounded whitespace-nowrap";

  if (info.mode === "plain") {
    return <span className={cls} style={TONE.warn}>Đã giao {ddmm(info.lastDate)}</span>;
  }
  if (info.mode === "student") {
    const when = info.times > 1 ? `Đã giao ${info.times} lần · gần nhất ${ddmm(info.lastDate)}` : `Đã giao ${ddmm(info.lastDate)}`;
    return (
      <span className={cls} style={info.done ? TONE.ok : TONE.warn}>
        {when} · {info.done ? "✓ đã làm" : "chưa làm"}
      </span>
    );
  }
  return <ClassBadge info={info} cls={cls} />;
}

/**
 * Nhãn của trang lớp. Bấm để mở danh sách HV ngay dưới dòng (không dùng khung
 * nổi: khung nổi bị cắt ở mép màn hình và không mở được trên điện thoại).
 * Nhãn nằm trong <label> của dòng kho bài → chặn lan để không tick nhầm ô chọn.
 */
function ClassBadge({ info, cls }: { info: Extract<AssignInfo, { mode: "class" }>; cls: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        className={cls}
        style={info.done === info.n ? TONE.ok : TONE.warn}
        aria-expanded={open}
        title="Bấm để xem từng HV"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen((v) => !v);
        }}
      >
        Đã giao {info.n}/{info.of} HV · {info.done} đã làm {open ? "▴" : "▾"}
      </button>
      {open && (
        <span
          className="basis-full block rounded-lg px-2.5 py-1.5 text-[11.5px] leading-relaxed"
          style={{ background: "var(--bg-primary)", border: "1px solid var(--border)", color: "var(--text-secondary)" }}
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
          }}
        >
          {info.rows.map((r) => (
            <span key={r.code} className="block">
              <b style={{ color: "var(--text-primary)" }}>{r.name}</b> — {ddmm(r.date)}
              {r.personal ? " · bài riêng" : ""} ·{" "}
              <span style={{ color: r.done ? "#3F7D54" : "#9A6A12" }}>{r.done ? "✓ đã làm" : "chưa làm"}</span>
            </span>
          ))}
        </span>
      )}
    </>
  );
}
