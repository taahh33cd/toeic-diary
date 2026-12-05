"use client";

import { useState } from "react";
import Link from "next/link";
import { Image as ImageIcon, MessageSquare, Users, Megaphone, type LucideIcon } from "lucide-react";
import { FS } from "@/lib/ui/scale";
import { PART_NAMES, stepColor, stepTint, stepsOf } from "@/lib/dictation/levels";
import type { PartBlock, TestSetCell } from "@/lib/dictation/dashboard-server";

const ICON: Record<number, LucideIcon> = { 1: ImageIcon, 2: MessageSquare, 3: Users, 4: Megaphone };

function Cell({ cell }: { cell: TestSetCell }) {
  const total = cell.steps[0]?.total ?? 0;
  const started = cell.steps.some((s) => s.done > 0);
  return (
    <Link
      href={cell.href}
      className="skill-card-link"
      style={{
        display: "flex", flexDirection: "column", gap: 8, padding: "0.75rem 0.85rem", borderRadius: 10, textDecoration: "none",
        border: "1px solid var(--border)", background: started ? "var(--bg-primary)" : "color-mix(in srgb, var(--text-muted) 6%, var(--bg-primary))",
        transition: "transform 0.15s, box-shadow 0.15s",
      }}
    >
      <span style={{ display: "flex", justifyContent: "space-between", gap: 6, alignItems: "baseline" }}>
        <span style={{ fontSize: FS.sm, fontWeight: 700, color: "var(--text-primary)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {cell.name}
        </span>
        <span style={{ fontSize: "0.7rem", color: "var(--text-muted)", whiteSpace: "nowrap" }}>{total} bài</span>
      </span>
      <span style={{ display: "flex", flexDirection: "column", gap: 4 }} aria-label={cell.steps.map((s) => `${s.step.label} ${s.done}/${s.total}`).join(", ")}>
        {cell.steps.map(({ step, done, total: t }) => (
          <span key={step.level} style={{ display: "grid", gridTemplateColumns: "1.4rem 1fr", alignItems: "center", gap: 6 }}>
            <span style={{ fontSize: "0.66rem", fontWeight: 800, color: done ? stepColor(step.kind) : "var(--text-muted)" }}>L{step.level}</span>
            <span style={{ height: 6, borderRadius: 999, background: stepTint(step.kind, 16) }}>
              <span style={{ display: "block", width: `${t ? (done / t) * 100 : 0}%`, height: "100%", borderRadius: 999, background: stepColor(step.kind) }} />
            </span>
          </span>
        ))}
      </span>
    </Link>
  );
}

export default function PartBrowser({ parts }: { parts: PartBlock[] }) {
  const [part, setPart] = useState(() => {
    // Mở sẵn Part học viên đang làm nhiều nhất.
    const best = [...parts].sort((a, b) => b.steps.reduce((s, x) => s + x.done, 0) - a.steps.reduce((s, x) => s + x.done, 0))[0];
    return best && best.steps.some((s) => s.done) ? best.part : 1;
  });
  const block = parts.find((p) => p.part === part)!;
  const [seriesId, setSeriesId] = useState<string | "all">("all");
  const series = seriesId === "all" ? block.series : block.series.filter((s) => s.id === seriesId);

  return (
    <div>
      <div role="tablist" aria-label="Chọn Part" style={{ display: "flex", gap: 6, overflowX: "auto", paddingBottom: 2 }}>
        {parts.map((p) => {
          const Icon = ICON[p.part];
          const active = p.part === part;
          return (
            <button
              key={p.part}
              role="tab"
              aria-selected={active}
              onClick={() => { setPart(p.part); setSeriesId("all"); }}
              style={{
                display: "inline-flex", alignItems: "center", gap: 8, padding: "0.55rem 0.95rem", borderRadius: 10, cursor: "pointer",
                fontFamily: "inherit", fontSize: FS.sm, fontWeight: active ? 700 : 600, whiteSpace: "nowrap",
                border: `1px solid ${active ? "var(--skill-listening)" : "var(--border)"}`,
                background: active ? "var(--skill-listening)" : "var(--bg-primary)",
                color: active ? "var(--skill-on)" : "var(--text-secondary)",
              }}
            >
              <Icon size={16} aria-hidden />
              Part {p.part}
              <span style={{ fontWeight: 500, opacity: 0.85 }}>· {PART_NAMES[p.part]}</span>
            </button>
          );
        })}
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap", margin: "1rem 0 0.8rem" }}>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {block.series.length > 1 &&
            [{ id: "all", name: "Tất cả bộ" }, ...block.series].map((s) => {
              const active = seriesId === s.id;
              return (
                <button
                  key={s.id}
                  onClick={() => setSeriesId(s.id)}
                  aria-pressed={active}
                  style={{
                    padding: "4px 12px", borderRadius: 999, cursor: "pointer", fontFamily: "inherit", fontSize: FS.xs, fontWeight: 600,
                    border: `1px solid ${active ? "var(--text-primary)" : "var(--border)"}`,
                    background: active ? "var(--text-primary)" : "transparent", color: active ? "var(--bg-primary)" : "var(--text-secondary)",
                  }}
                >
                  {s.name}
                </button>
              );
            })}
        </div>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }} aria-label="Chú thích màu level">
          {stepsOf(part).map((s) => (
            <span key={s.level} style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: FS.xs, color: "var(--text-secondary)" }}>
              <span aria-hidden style={{ width: 10, height: 10, borderRadius: 3, background: stepColor(s.kind) }} />
              L{s.level} {s.label}
            </span>
          ))}
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
        {series.map((s) => (
          <section key={s.id}>
            <h3 style={{ margin: "0 0 0.5rem", fontSize: FS.sm, fontWeight: 700, color: "var(--text-secondary)" }}>
              {s.name} <span style={{ fontWeight: 500, color: "var(--text-muted)" }}>· {s.sets.length} bộ</span>
            </h3>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))", gap: "0.6rem" }}>
              {s.sets.map((c) => <Cell key={c.id} cell={c} />)}
            </div>
          </section>
        ))}
        {series.length === 0 && (
          <p style={{ fontSize: FS.sm, color: "var(--text-secondary)" }}>Part này chưa có bài nào.</p>
        )}
      </div>
    </div>
  );
}
