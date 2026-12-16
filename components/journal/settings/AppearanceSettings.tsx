"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useJournalTheme } from "@/components/journal/ThemeProvider";
import {
  BOOK_NAME_MAX, DEFAULT_PREFS, contrastRatio, parsePrefs, themeVars,
  type HeadingFont, type JournalPrefs, type PaperStyle,
} from "@/lib/journal/prefs";
import { PRESETS, PRESET_GROUPS, type PresetMeta } from "@/lib/journal/theme-presets";

const PAPER_OPTS: Array<{ id: PaperStyle; label: string; bg: string }> = [
  { id: "lines", label: "Kẻ dòng", bg: "repeating-linear-gradient(to bottom, transparent 0 7px, var(--paper-rule) 7px 8px)" },
  { id: "grid",  label: "Ô ly",    bg: "linear-gradient(var(--paper-rule) 1px, transparent 1px) 0 0/8px 8px, linear-gradient(90deg, var(--paper-rule) 1px, transparent 1px) 0 0/8px 8px" },
  { id: "dots",  label: "Chấm bi", bg: "radial-gradient(var(--paper-edge) 1px, transparent 1.2px) 0 0/8px 8px" },
  { id: "plain", label: "Trơn",    bg: "none" },
];

const FONT_OPTS: Array<{ id: HeadingFont; label: string; family: string }> = [
  { id: "hand",  label: "Viết tay", family: `var(--font-hand-face), "Playpen Sans", cursive` },
  { id: "serif", label: "Cổ điển",  family: `var(--font-lora), "Lora", serif` },
  { id: "sans",  label: "Hiện đại", family: `var(--font-be-vietnam), "Be Vietnam Pro", sans-serif` },
];

const PAPER_SWATCHES = ["#F5EFE6", "#FFFDF6", "#FFFFFF", "#F2F2EF", "#EEF3F8", "#FDF3F5", "#141010", "#0F1428"];

// So theo dạng chuẩn (parsePrefs) để thứ tự khoá / khoảng trắng thừa không tính là "đã sửa"
const same = (a: JournalPrefs, b: JournalPrefs) => JSON.stringify(parsePrefs(a)) === JSON.stringify(parsePrefs(b));

function Lock({ show }: { show: boolean }) {
  return show ? <span aria-label="Cần Gói Tự luyện" title="Cần Gói Tự luyện">🔒</span> : null;
}

function SectionTitle({ children, locked }: { children: React.ReactNode; locked: boolean }) {
  return (
    <h3 className="text-sm font-semibold flex items-center gap-1.5 m-0 mb-2" style={{ color: "var(--text-secondary)" }}>
      {children} <Lock show={locked} />
    </h3>
  );
}

function PresetCard({ t, active, onClick }: { t: PresetMeta; active: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      title={t.label}
      className="flex flex-col overflow-hidden relative"
      style={{
        borderRadius: 9, padding: 0, cursor: "pointer", background: "none",
        border: `2px solid ${active ? t.accent : "rgba(0,0,0,0.09)"}`,
        outline: active ? `3px solid ${t.accent}` : "none", outlineOffset: 1,
      }}
    >
      {t.isNew && (
        <span style={{ position: "absolute", top: 2, right: 2, fontSize: 7, fontWeight: 800, background: "#FFD23F", color: "#5A3A00", padding: "1px 3px", borderRadius: 3 }}>
          MỚI
        </span>
      )}
      <div style={{ height: 18, background: t.header }} />
      <div style={{ height: 16, background: t.paper, padding: 4 }}>
        <div style={{ height: 3, width: "60%", borderRadius: 9, background: t.accent }} />
      </div>
      <div style={{ background: t.paper, color: t.text, fontSize: 10, fontWeight: 600, padding: "2px 3px 3px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
        {active ? "✓ " : ""}{t.label}
      </div>
    </button>
  );
}

/** Phần "Giao diện" trong Cài đặt: tên cuốn sổ, màu, kiểu giấy, chữ tiêu đề. */
export function AppearanceSettings({ studentName, expired }: { studentName: string; expired: boolean }) {
  const { saved, preview, canCustomize, setPreview, save, discard } = useJournalTheme();
  const [tab, setTab] = useState<"preset" | "custom">(saved.color.kind);
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const locked = !canCustomize;
  const dirty = !same(preview, saved);

  // Rời trang khi chưa lưu → cuốn sổ về bản đã lưu
  useEffect(() => discard, [discard]);

  function update(patch: Partial<JournalPrefs>) {
    const next = { ...preview, ...patch };
    for (const k of ["bookName", "paper", "font"] as const) if (next[k] === undefined) delete next[k];
    setPreview(next);
    setStatus("idle");
  }

  const { vars } = themeVars(preview);
  const cur = { header: vars["--journal-header-bg"], accent: vars["--accent-primary"], paper: vars["--bg-primary"] };
  function setCustom(key: keyof typeof cur, value: string) {
    update({ color: { kind: "custom", ...cur, [key]: value.toUpperCase() } });
  }
  const lowContrast = contrastRatio(cur.accent, cur.paper) < 2.2;

  async function onSave() {
    setStatus("saving");
    setStatus((await save()) ? "saved" : "error");
  }

  const first = studentName.trim().split(/\s+/).slice(-2).join(" ");
  const suggestions = [`Sổ tay TOEIC của ${first}`, "Hành trình TOEIC", `${first} học mỗi ngày ✨`]
    .filter((s) => Array.from(s).length <= BOOK_NAME_MAX);

  const tabBtn = (id: "preset" | "custom", label: string) => (
    <button
      type="button"
      onClick={() => setTab(id)}
      className="flex-1 text-[13px] font-semibold py-1.5 rounded-lg"
      style={{
        border: "none", cursor: "pointer",
        background: tab === id ? "var(--bg-card)" : "transparent",
        color: tab === id ? "var(--accent-primary)" : "var(--text-secondary)",
        boxShadow: tab === id ? "var(--shadow-sm)" : "none",
      }}
    >
      {label}
    </button>
  );

  return (
    <section className="space-y-6">
      <div>
        <h2 className="text-base font-semibold m-0" style={{ color: "var(--text-primary)" }}>Giao diện nhật ký</h2>
        <p className="text-sm m-0 mt-1" style={{ color: "var(--text-secondary)" }}>
          {locked
            ? "Bấm thử để xem trước trên cuốn sổ. Lưu lại cần Gói Tự luyện."
            : "Chỉnh đến đâu cuốn sổ đổi đến đó. Nhớ bấm Lưu."}
        </p>
        {locked && expired && (
          <p className="text-sm m-0 mt-2 px-3 py-2 rounded-lg" style={{ background: "var(--accent-faint)", color: "var(--accent-primary)" }}>
            Gói của bạn đã hết hạn. Gia hạn để dùng lại giao diện của bạn.
          </p>
        )}
      </div>

      {/* ── Tên cuốn sổ ── */}
      <div>
        <SectionTitle locked={locked}>Tên cuốn sổ</SectionTitle>
        <div className="flex gap-2">
          <input
            type="text"
            value={preview.bookName ?? ""}
            maxLength={BOOK_NAME_MAX}
            placeholder={`Nhật ký · ${studentName}`}
            onChange={(e) => update({ bookName: e.target.value || undefined })}
            aria-label="Tên cuốn sổ"
            className="flex-1 min-w-0 text-sm px-3 py-2 rounded-lg outline-none"
            style={{ background: "var(--bg-card)", color: "var(--text-primary)", border: "1px solid var(--border)" }}
          />
          {preview.bookName && (
            <button type="button" onClick={() => update({ bookName: undefined })} title="Về tên mặc định"
              className="px-3 rounded-lg text-sm"
              style={{ background: "var(--bg-secondary)", color: "var(--text-secondary)", border: "1px solid var(--border)", cursor: "pointer" }}>
              ↺
            </button>
          )}
        </div>
        <div className="flex justify-between text-xs mt-1.5" style={{ color: "var(--text-muted)" }}>
          <span>Chỉ bạn thấy. Thầy cô vẫn thấy tên thật.</span>
          <span>{Array.from(preview.bookName ?? "").length}/{BOOK_NAME_MAX}</span>
        </div>
        <div className="flex flex-wrap gap-1.5 mt-2">
          {suggestions.map((s) => (
            <button key={s} type="button" onClick={() => update({ bookName: s })}
              className="text-xs px-2.5 py-1 rounded-full"
              style={{ border: "1px dashed var(--border)", background: "transparent", color: "var(--text-secondary)", cursor: "pointer" }}>
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* ── Màu sắc ── */}
      <div>
        <SectionTitle locked={locked}>Màu sắc</SectionTitle>
        <div className="flex p-[3px] rounded-[10px] mb-3" style={{ background: "var(--bg-secondary)" }}>
          {tabBtn("preset", "Bộ màu có sẵn")}
          {tabBtn("custom", "Tự phối màu")}
        </div>

        {tab === "preset" ? (
          <div className="space-y-3">
            {PRESET_GROUPS.map((g) => (
              <div key={g}>
                <p className="text-[10px] uppercase tracking-widest font-bold m-0 mb-1.5" style={{ color: "var(--text-muted)" }}>{g}</p>
                <div className="grid grid-cols-4 sm:grid-cols-5 gap-1.5">
                  {PRESETS.filter((t) => t.group === g).map((t) => (
                    <PresetCard key={t.id} t={t}
                      active={preview.color.kind === "preset" && preview.color.id === t.id}
                      onClick={() => update({ color: { kind: "preset", id: t.id } })} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-1.5">
            {([
              ["header", "Màu bìa", "Thanh trên cùng"],
              ["accent", "Màu nhấn", "Nút, tab đang chọn, thanh tiến độ"],
              ["paper", "Màu giấy", "Nền trang"],
            ] as const).map(([key, label, note]) => (
              <label key={key} className="flex items-center gap-2 px-3 py-2 rounded-[10px] cursor-pointer"
                style={{ background: "var(--bg-card)", border: "1px solid var(--border)" }}>
                <span className="flex-1 text-sm font-medium" style={{ color: "var(--text-primary)" }}>
                  {label}
                  <span className="block text-[11px] font-normal" style={{ color: "var(--text-muted)" }}>{note}</span>
                </span>
                <input type="color" value={cur[key].toLowerCase()} onChange={(e) => setCustom(key, e.target.value)}
                  aria-label={label}
                  style={{ width: 44, height: 32, padding: 2, borderRadius: 8, border: "1px solid var(--border)", background: "var(--bg-card)", cursor: "pointer" }} />
              </label>
            ))}
            <div className="flex items-center gap-1.5 pt-1.5 flex-wrap">
              <span className="text-[11px] mr-1" style={{ color: "var(--text-muted)" }}>Giấy gợi ý:</span>
              {PAPER_SWATCHES.map((c) => (
                <button key={c} type="button" onClick={() => setCustom("paper", c)} aria-label={`Giấy ${c}`}
                  style={{ width: 20, height: 20, borderRadius: "50%", background: c, border: "2px solid #fff", boxShadow: "0 0 0 1px rgba(0,0,0,.18)", cursor: "pointer", padding: 0 }} />
              ))}
            </div>
            {lowContrast && (
              <p className="text-xs m-0 mt-1.5 px-3 py-2 rounded-lg" style={{ background: "#FDE8E6", color: "#9A2A1A" }}>
                ⚠ Màu nhấn và màu giấy quá giống nhau, nút sẽ khó đọc. Thử màu đậm hơn.
              </p>
            )}
            <p className="text-xs m-0 pt-1" style={{ color: "var(--text-muted)" }}>
              Chữ, viền, nền thẻ tự tính từ 3 màu này.
            </p>
          </div>
        )}
      </div>

      {/* ── Kiểu giấy ── */}
      <div>
        <SectionTitle locked={locked}>Kiểu giấy</SectionTitle>
        <div className="grid grid-cols-4 gap-1.5">
          {PAPER_OPTS.map((o) => {
            const on = (preview.paper ?? "lines") === o.id;
            return (
              <button key={o.id} type="button" aria-pressed={on}
                onClick={() => update({ paper: o.id === "lines" ? undefined : o.id })}
                className="text-[11px] font-semibold overflow-hidden rounded-[9px] pb-1.5"
                style={{ border: `2px solid ${on ? "var(--accent-primary)" : "var(--border)"}`, background: "var(--bg-card)", color: on ? "var(--accent-primary)" : "var(--text-secondary)", cursor: "pointer", padding: "0 0 6px" }}>
                <div style={{ height: 32, marginBottom: 4, background: `${o.bg}, var(--bg-primary)` }} />
                {o.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Chữ tiêu đề ── */}
      <div>
        <SectionTitle locked={locked}>Chữ tiêu đề</SectionTitle>
        <div className="grid grid-cols-3 gap-1.5">
          {FONT_OPTS.map((o) => {
            const on = (preview.font ?? "hand") === o.id;
            return (
              <button key={o.id} type="button" aria-pressed={on}
                onClick={() => update({ font: o.id === "hand" ? undefined : o.id })}
                className="text-[11px] font-semibold rounded-[9px]"
                style={{ border: `2px solid ${on ? "var(--accent-primary)" : "var(--border)"}`, background: "var(--bg-card)", color: on ? "var(--accent-primary)" : "var(--text-secondary)", cursor: "pointer", padding: "6px 0" }}>
                <div style={{ fontFamily: o.family, fontSize: 20, fontWeight: 700, color: "var(--text-primary)" }}>Aa</div>
                {o.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Lưu ── */}
      <div className="space-y-1.5">
        {locked ? (
          <Link href="/course/khoa-0" className="block w-full text-center py-2.5 rounded-xl text-sm font-semibold"
            style={{ background: "var(--accent-primary)", color: "#fff", textDecoration: "none" }}>
            🔒 {expired ? "Gia hạn Gói Tự luyện để dùng" : "Mở Gói Tự luyện để dùng"}
          </Link>
        ) : (
          <button type="button" onClick={onSave} disabled={!dirty || status === "saving"}
            className="w-full py-2.5 rounded-xl text-sm font-semibold"
            style={{ background: "var(--accent-primary)", color: "#fff", border: "none", cursor: dirty ? "pointer" : "default", opacity: dirty || status === "saved" ? 1 : 0.55 }}>
            {status === "saving" ? "Đang lưu…" : status === "saved" && !dirty ? "Đã lưu ✓" : "Lưu"}
          </button>
        )}
        {status === "error" && (
          <p className="text-xs m-0 text-center" style={{ color: "var(--accent-red, #B94040)" }}>Chưa lưu được, thử lại nhé.</p>
        )}
        <div className="flex justify-center gap-4 text-xs">
          {dirty && (
            <button type="button" onClick={() => { discard(); setStatus("idle"); }}
              style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer", textDecoration: "underline" }}>
              Bỏ thay đổi
            </button>
          )}
          {!same(preview, DEFAULT_PREFS) && (
            <button type="button" onClick={() => update({ color: DEFAULT_PREFS.color, bookName: undefined, paper: undefined, font: undefined })}
              style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer", textDecoration: "underline" }}>
              Khôi phục mặc định
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
