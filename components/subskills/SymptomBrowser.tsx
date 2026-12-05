"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { FS } from "@/lib/ui/scale";
import {
  FAMILIES, SYMPTOMS, bandLabel, familyOf, subskillsBySymptom,
  type SkillFamily, type Subskill,
} from "@/lib/subskills/registry";
import { SkillTag, skillColor, skillTint } from "./SkillTag";

type Tab = "all" | SkillFamily;

/** Nhãn part gọn cho thẻ: chỉ L&R mới ghi số part (S/W đã nằm trong tên bài). */
function partDetail(s: Subskill): string | undefined {
  const lr = s.parts.filter((p) => typeof p === "number");
  return lr.length ? `Part ${lr.join(", ")}` : undefined;
}

export default function SymptomBrowser({ extra }: { extra?: Record<string, ReactNode> }) {
  const [tab, setTab] = useState<Tab>("all");

  const sections = SYMPTOMS
    .filter((sym) => tab === "all" || sym.families.includes(tab))
    .map((sym) => ({
      sym,
      cards: subskillsBySymptom(sym.id).filter((s) => tab === "all" || familyOf(s.parts) === tab),
    }))
    .filter((x) => x.cards.length);

  const tabs: { id: Tab; label: string }[] = [{ id: "all", label: "Tất cả" }, ...FAMILIES.map((f) => ({ id: f.id, label: f.labelVi }))];

  return (
    <div>
      <div
        role="tablist"
        aria-label="Lọc theo kỹ năng"
        style={{ display: "flex", gap: 4, overflowX: "auto", borderBottom: "1px solid var(--border)", marginBottom: "1.5rem" }}
      >
        {tabs.map((t) => {
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              role="tab"
              aria-selected={active}
              onClick={() => setTab(t.id)}
              style={{
                display: "inline-flex", alignItems: "center", gap: 6, padding: "0.55rem 0.9rem", background: "none",
                border: "none", borderBottom: `2px solid ${active ? "var(--text-primary)" : "transparent"}`, marginBottom: -1,
                fontSize: FS.sm, fontWeight: active ? 700 : 500, fontFamily: "inherit", cursor: "pointer", whiteSpace: "nowrap",
                color: active ? "var(--text-primary)" : "var(--text-muted)",
              }}
            >
              {t.id !== "all" && <span aria-hidden style={{ width: 8, height: 8, borderRadius: 999, background: skillColor(t.id) }} />}
              {t.label}
            </button>
          );
        })}
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
        {sections.map(({ sym, cards }) => {
          // Khối nhóm lấy màu kỹ năng chính của nhóm (hoặc kỹ năng đang lọc).
          const base: SkillFamily = tab === "all" ? sym.families[0] : tab;
          return (
          <section
            key={sym.id}
            style={{
              padding: "1rem 1rem 1.1rem", borderRadius: 14, background: skillTint(base, 7),
              border: `1px solid ${skillTint(base, 22)}`,
            }}
          >
            <h2 style={{ fontSize: FS.md, fontWeight: 700, color: "var(--text-primary)", margin: "0 0 0.15rem" }}>{sym.label}</h2>
            <p style={{ margin: "0 0 0.75rem", fontSize: FS.xs, color: "var(--text-secondary)" }}>{sym.hint}</p>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: "0.75rem" }}>
              {cards.map((sk) => {
                const fam = familyOf(sk.parts);
                return (
                  <Link
                    key={sk.id}
                    href={sk.href}
                    className="skill-card-link"
                    style={{
                      display: "flex", flexDirection: "column", gap: "0.35rem", padding: "0.9rem 1rem 0.9rem 1.1rem",
                      borderRadius: 10, border: `1px solid ${skillTint(fam, 30)}`, borderLeft: `4px solid ${skillColor(fam)}`,
                      background: skillTint(fam, 13), textDecoration: "none", transition: "transform 0.15s, box-shadow 0.15s",
                    }}
                  >
                    <SkillTag family={fam} detail={partDetail(sk)} />
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem" }}>
                      <span style={{ fontSize: FS.sm, fontWeight: 700, color: "var(--text-primary)" }}>{sk.title}</span>
                      <ArrowRight size={16} color="var(--text-muted)" aria-hidden style={{ flexShrink: 0 }} />
                    </div>
                    <span style={{ fontSize: FS.xs, color: "var(--text-secondary)", lineHeight: 1.5 }}>{sk.benefit}</span>
                    <span style={{ fontSize: FS.xs, color: "var(--text-secondary)", marginTop: "auto" }}>{bandLabel(sk)}</span>
                    {extra?.[sk.id]}
                  </Link>
                );
              })}
            </div>
          </section>
          );
        })}
      </div>
    </div>
  );
}
