"use client";

import Link from "next/link";
import { useState, type CSSProperties } from "react";
import { FS } from "@/lib/ui/scale";
import type { PassageType } from "@/lib/reading/dashboard";
import { passageHref, scoreColor, TYPE_LABEL } from "@/lib/reading/labels";

export interface BrowserItem {
  id: string;
  orderIndex: number;
  questionCount: number;
  best: number | null;
  secPerQ: number | null;
}
export interface BrowserGroup {
  category: string | null;
  label: string;
  pct: number | null;
  items: BrowserItem[];
}

type Filter = "all" | "todo" | "low";
const TYPES: PassageType[] = ["single", "double", "triple"];

const chip = (on: boolean): CSSProperties => ({
  fontSize: FS.xs,
  padding: "0.3rem 0.75rem",
  borderRadius: 999,
  border: `1px solid ${on ? "var(--text-primary)" : "var(--border)"}`,
  background: on ? "var(--text-primary)" : "transparent",
  color: on ? "var(--bg-primary)" : "var(--text-secondary)",
  cursor: "pointer",
  fontWeight: 600,
});

export function PassageBrowser({ initialTab, groups }: { initialTab: PassageType; groups: Record<PassageType, BrowserGroup[]> }) {
  const [tab, setTab] = useState<PassageType>(initialTab);
  const [filter, setFilter] = useState<Filter>("all");

  const all = (t: PassageType) => groups[t].flatMap((g) => g.items);
  const hasLow = all(tab).some((p) => p.best !== null && p.best < 50);
  const activeFilter: Filter = filter === "low" && !hasLow ? "all" : filter;
  const keep = (p: BrowserItem) => (activeFilter === "todo" ? p.best === null : activeFilter === "low" ? p.best !== null && p.best < 50 : true);

  const pickTab = (t: PassageType) => {
    setTab(t);
    const url = new URL(window.location.href);
    url.searchParams.set("tab", t);
    window.history.replaceState(window.history.state, "", url);
  };

  const shown = groups[tab].map((g) => ({ ...g, items: g.items.filter(keep) })).filter((g) => g.items.length > 0);

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: 12, flexWrap: "wrap", marginBottom: "0.75rem" }}>
        <h2 style={{ margin: 0, fontFamily: "var(--font-reading-display)", fontSize: FS.lg, fontWeight: 700, color: "var(--text-primary)" }}>Chọn bài</h2>
        <div role="group" aria-label="Lọc bài" style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {(
            [
              ["all", "Tất cả"],
              ["todo", "Chưa làm"],
              ...(hasLow ? [["low", "Dưới 50%"]] : []),
            ] as [Filter, string][]
          ).map(([f, label]) => (
            <button key={f} type="button" onClick={() => setFilter(f)} aria-pressed={activeFilter === f} style={chip(activeFilter === f)}>
              {label}
            </button>
          ))}
        </div>
      </div>

      <div role="tablist" style={{ display: "flex", gap: 4, borderBottom: "1px solid var(--border)", marginBottom: "1rem", overflowX: "auto" }}>
        {TYPES.map((t) => {
          const items = all(t);
          const done = items.filter((p) => p.best !== null).length;
          const on = t === tab;
          return (
            <button
              key={t}
              role="tab"
              type="button"
              aria-selected={on}
              onClick={() => pickTab(t)}
              style={{
                padding: "0.6rem 0.9rem",
                fontSize: FS.sm,
                fontWeight: 600,
                color: on ? "var(--text-primary)" : "var(--text-muted)",
                background: "none",
                border: "none",
                borderBottom: `2px solid ${on ? "var(--accent-primary)" : "transparent"}`,
                marginBottom: -1,
                cursor: "pointer",
                whiteSpace: "nowrap",
                transition: "color .15s ease, border-color .15s ease",
              }}
            >
              {TYPE_LABEL[t]}{" "}
              <small style={{ fontWeight: 500, color: "var(--text-muted)" }}>
                {done}/{items.length}
              </small>
            </button>
          );
        })}
      </div>

      {/* key = tab + lọc để ô bài chạy lại hiệu ứng hiện dần khi đổi */}
      <div key={`${tab}-${activeFilter}`} style={{ display: "flex", flexDirection: "column", gap: "1.4rem" }}>
        {shown.length === 0 && (
          <p style={{ fontSize: FS.sm, color: "var(--text-muted)", padding: "1.5rem 0", textAlign: "center" }}>
            {activeFilter === "todo" ? "Bạn đã đọc hết bài ở mục này 🎉" : "Không có bài nào."}
          </p>
        )}
        {shown.map((g, gi) => {
          const total = groups[tab].find((x) => x.category === g.category)!.items;
          const done = total.filter((p) => p.best !== null).length;
          return (
            <div key={g.category ?? "all"}>
              {g.category && (
                <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
                  <span style={{ fontSize: "0.7rem", fontWeight: 800, letterSpacing: "0.1em", textTransform: "uppercase", color: "var(--accent-primary)" }}>
                    {g.label}
                  </span>
                  {g.pct !== null && (
                    <span
                      title="Tỉ lệ câu đúng lần đầu làm ở nhóm này"
                      style={{
                        fontSize: "0.68rem",
                        fontWeight: 700,
                        padding: "1px 8px",
                        borderRadius: 999,
                        color: scoreColor(g.pct),
                        background: `color-mix(in srgb, ${scoreColor(g.pct)} 13%, transparent)`,
                      }}
                    >
                      {g.pct}%
                    </span>
                  )}
                  <span style={{ flex: 1, height: 1, background: "var(--border)" }} />
                  <span style={{ fontSize: "0.7rem", color: "var(--text-muted)" }}>
                    {done}/{total.length}
                  </span>
                </div>
              )}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(min(120px, 100%), 1fr))", gap: 8 }}>
                {g.items.map((p, k) => {
                  const done = p.best !== null;
                  const c = done ? scoreColor(p.best!) : null;
                  return (
                    <Link
                      key={p.id}
                      href={passageHref({ type: tab, passageId: p.id, category: g.category })}
                      className="rd-tile rd-in"
                      style={{
                        animationDelay: `${Math.min(gi * 60 + k * 18, 600)}ms`,
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        gap: 6,
                        padding: "0.55rem 0.7rem",
                        borderRadius: 9,
                        textDecoration: "none",
                        background: done ? "var(--bg-secondary)" : "var(--bg-primary)",
                        border: `1px solid ${c ? `color-mix(in srgb, ${c} 45%, var(--border))` : "var(--border)"}`,
                      }}
                    >
                      <span>
                        <span style={{ display: "block", fontSize: FS.xs, fontWeight: 700, color: "var(--text-primary)" }}>Bài {p.orderIndex}</span>
                        <span style={{ fontSize: "0.68rem", color: "var(--text-muted)" }}>{p.questionCount} câu</span>
                      </span>
                      {done ? (
                        <span style={{ textAlign: "right" }}>
                          <span style={{ display: "block", fontSize: FS.xs, fontWeight: 800, color: c! }}>{p.best}%</span>
                          {p.secPerQ !== null && <span style={{ fontSize: "0.62rem", color: "var(--text-muted)" }}>{p.secPerQ}s/câu</span>}
                        </span>
                      ) : (
                        <span aria-hidden style={{ color: "var(--border)" }}>→</span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
