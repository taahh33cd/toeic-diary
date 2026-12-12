"use client";

/**
 * Tiến độ các gói "Học + Luyện nhớ" trong một BTVN, cho trang lớp: từng HV
 * (lật bao nhiêu thẻ, từng hoạt động xong chưa + % đúng ngay lần đầu) và các
 * từ cả lớp sai nhiều nhất để chữa trên lớp.
 */

import { useEffect, useState } from "react";
import type { Homework, HwItem } from "@/lib/firebase/types";
import { HW_SECTION_KEYS } from "@/lib/homework/content";
import { PRACTICE_NAME, isPack, orderModes } from "@/lib/vocab/hw-pack";
import { MODE_LABEL } from "./VocabPackPicker";

interface Report {
  total: number;
  students: Record<
    string,
    { flipped: number; learnDone: boolean; done: boolean; modes: Record<string, { done: boolean; pct: number | null }> }
  >;
  topMissed: { word: string; meaning: string | null; n: number; students: number }[];
}

export default function VocabPackReport({
  hw,
  members,
}: {
  hw: Homework;
  members: { id: string; name?: string }[];
}) {
  const packs: HwItem[] = HW_SECTION_KEYS.flatMap((k) => ((hw[k] as HwItem[] | undefined) ?? []).filter((it) => isPack(it)));
  if (packs.length === 0 || members.length === 0) return null;
  return (
    <>
      {packs.map((p) => (
        <OnePack key={p.deckId} hwId={hw.id} item={p} members={members} />
      ))}
    </>
  );
}

function OnePack({ hwId, item, members }: { hwId: string; item: HwItem; members: { id: string; name?: string }[] }) {
  const [data, setData] = useState<Report | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const modes = orderModes(item.modes ?? []);
  const codes = members.map((m) => m.id).join(",");

  useEffect(() => {
    let huy = false;
    const qs = new URLSearchParams({ hw: hwId, deck: item.deckId!, codes });
    fetch(`/api/admin/vocab-hw/report?${qs}`, { cache: "no-store" })
      .then(async (r) => {
        const d = (await r.json().catch(() => ({}))) as Report & { error?: string };
        if (!r.ok) throw new Error(d.error ?? "Không tải được tiến độ");
        return d;
      })
      .then((d) => !huy && setData(d))
      .catch((e: Error) => !huy && setErr(e.message));
    return () => {
      huy = true;
    };
  }, [hwId, item.deckId, codes]);

  const title = item.text.replace(/<[^>]+>/g, "");
  const doneCount = data ? members.filter((m) => data.students[m.id]?.done).length : 0;

  return (
    <div className="rounded-xl overflow-hidden" style={{ border: "1px solid var(--border)" }}>
      <div className="px-3 py-2 flex flex-wrap items-center justify-between gap-2" style={{ background: "var(--bg-primary)", borderBottom: "1px solid var(--border)" }}>
        <span className="text-xs font-bold" style={{ color: "var(--text-secondary)" }}>
          📖 {title}
        </span>
        {data && (
          <span className="text-[11px] font-semibold" style={{ color: "rgb(5,150,105)" }}>
            {doneCount}/{members.length} xong
          </span>
        )}
      </div>
      {err && <p className="text-xs px-3 py-2" style={{ color: "rgb(220,38,38)" }}>{err}</p>}
      {!data && !err && <p className="text-xs px-3 py-2" style={{ color: "var(--text-muted)" }}>Đang tải…</p>}
      {data && (
        <div className="overflow-x-auto" style={{ background: "var(--bg-elevated)" }}>
          <table className="w-full text-[11px]" style={{ color: "var(--text-primary)" }}>
            <thead>
              <tr style={{ color: "var(--text-muted)" }}>
                <th className="text-left font-semibold px-3 py-1.5">Học viên</th>
                <th className="font-semibold px-2 py-1.5 whitespace-nowrap">Học</th>
                {modes.map((m, i) => (
                  <th key={m} className="font-semibold px-1.5 py-1.5 whitespace-nowrap" title={MODE_LABEL[m]}>
                    {i + 1}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {members.map((s) => {
                const r = data.students[s.id];
                return (
                  <tr key={s.id} style={{ borderTop: "1px solid var(--border)" }}>
                    <td className="px-3 py-1.5 truncate max-w-[140px]">{s.name ?? s.id}</td>
                    <td className="px-2 py-1.5 text-center tabular-nums whitespace-nowrap" style={{ color: r?.learnDone ? "rgb(5,150,105)" : "var(--text-muted)" }}>
                      {r?.learnDone ? "✓" : `${r?.flipped ?? 0}/${data.total}`}
                    </td>
                    {modes.map((m) => {
                      const x = r?.modes[m];
                      return (
                        <td
                          key={m}
                          className="px-1.5 py-1.5 text-center tabular-nums"
                          style={{
                            color: x?.done ? (x.pct !== null && x.pct < 70 ? "#9A6A12" : "rgb(5,150,105)") : "var(--text-muted)",
                          }}
                          title={`${MODE_LABEL[m]}${x?.pct != null ? ` · đúng ngay lần đầu ${x.pct}%` : ""}`}
                        >
                          {x?.done ? `${x.pct ?? "✓"}${x.pct != null ? "%" : ""}` : x ? "…" : "—"}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="text-[10px] px-3 py-1.5" style={{ color: "var(--text-muted)" }}>
            {PRACTICE_NAME}: {modes.map((m, i) => `${i + 1}. ${MODE_LABEL[m]}`).join(" · ")} — % = đúng ngay lần đầu, … = đang làm
          </p>
          {data.topMissed.length > 0 && (
            <div className="px-3 pb-2.5">
              <p className="text-[10px] font-bold uppercase tracking-widest pt-1 pb-1" style={{ color: "var(--text-secondary)" }}>
                Từ cả lớp sai nhiều nhất
              </p>
              <div className="flex flex-wrap gap-1">
                {data.topMissed.map((w) => (
                  <span
                    key={w.word}
                    className="text-[11px] px-1.5 py-0.5 rounded"
                    style={{ background: "rgba(185,64,64,.1)", color: "#B94040" }}
                    title={`${w.meaning ?? ""} · sai ${w.n} lần · ${w.students} HV`}
                  >
                    {w.word} ×{w.n}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
