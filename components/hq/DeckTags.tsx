"use client";

/**
 * Phân loại một bộ trong trang soạn: phần tự nhận từ tên (chỉ xem) và ô nhãn
 * gắn tay. Nhãn lưu ngay khi đổi, riêng với bảng từ.
 */

import { useState } from "react";
import { cleanTags, facetsFromTitle } from "@/lib/vocab/deck-facets";

const MUTED = "#5b6b63";

export function DeckTags({
  deckId,
  title,
  part,
  tags: tags0,
  allTags,
  onSaved,
}: {
  deckId: string;
  title: string;
  part: number | null;
  tags: string[];
  allTags: string[];
  /** updatedAt mới của bộ, để lần tự lưu sau không báo xung đột */
  onSaved: (updatedAt: string) => void;
}) {
  const [tags, setTags] = useState(tags0);
  const [go, setGo] = useState("");
  const [err, setErr] = useState("");
  const f = facetsFromTitle(title, part);
  const tu = [f.src !== "Khác" ? f.src : null, f.test ? `Test ${f.test}` : null, f.skill].filter(Boolean) as string[];

  async function luu(moi: string[]) {
    const truoc = tags;
    const sach = cleanTags(moi);
    setTags(sach);
    setErr("");
    try {
      const r = await fetch(`/api/hq/vocab/${deckId}/tags`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tags: sach }),
      });
      const j = (await r.json().catch(() => ({}))) as { updatedAt?: string; error?: string };
      if (!r.ok) throw new Error(j.error ?? "Chưa lưu được nhãn");
      if (j.updatedAt) onSaved(j.updatedAt);
    } catch (e) {
      setTags(truoc);
      setErr(e instanceof Error ? e.message : "Chưa lưu được nhãn");
    }
  }

  const them = (t: string) => {
    if (t.trim()) void luu([...tags, t]);
    setGo("");
  };
  const goiY = allTags.filter((t) => !tags.some((x) => x.toLowerCase() === t.toLowerCase()));

  return (
    <div className="md:col-span-2 grid gap-3 pt-3" style={{ borderTop: "1px solid #eef2f0" }}>
      <div>
        <span className="hq-lb">Tự nhận từ tên bộ</span>
        <div className="flex gap-1.5 flex-wrap mt-1.5">
          {tu.length ? (
            tu.map((t) => (
              <span key={t} className="text-xs font-semibold px-2.5 py-1 rounded-full" style={{ background: "#eef2f0", color: "#3d4642" }}>
                {t}
              </span>
            ))
          ) : (
            <span className="text-xs" style={{ color: MUTED }}>
              Tên không theo mẫu “TEST n - ETS năm (LC/RC)” → nguồn “Khác”. Dùng nhãn để phân loại.
            </span>
          )}
        </div>
      </div>
      <div>
        <label htmlFor="deck-tag-in" className="hq-lb">
          Nhãn <span className="font-normal" style={{ color: MUTED }}>(chỉ web admin thấy, để lọc bộ)</span>
        </label>
        <div className="flex gap-1.5 flex-wrap items-center mt-1.5 px-2 py-1.5 rounded-[10px]" style={{ minHeight: 44, border: "1px solid #cfd8d4", background: "#fff" }}>
          {tags.map((t) => (
            <span key={t} className="inline-flex items-center gap-1 text-[13px] font-semibold pl-2.5 pr-1 py-1 rounded-full" style={{ background: "#e3f3ea", color: "#0b4f33" }}>
              {t}
              <button
                onClick={() => void luu(tags.filter((x) => x !== t))}
                aria-label={`Bỏ nhãn ${t}`}
                className="w-5 h-5 rounded-full leading-none"
                style={{ color: "#0b4f33" }}
              >
                ×
              </button>
            </span>
          ))}
          <input
            id="deck-tag-in"
            value={go}
            onChange={(e) => setGo(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === ",") {
                e.preventDefault();
                them(go);
              } else if (e.key === "Backspace" && !go && tags.length) void luu(tags.slice(0, -1));
            }}
            onBlur={() => go.trim() && them(go)}
            placeholder={tags.length ? "" : "Gõ nhãn rồi Enter…"}
            maxLength={30}
            className="flex-1 min-w-[140px] outline-none text-sm bg-transparent"
          />
        </div>
        {goiY.length > 0 && (
          <div className="flex gap-1.5 flex-wrap items-center mt-2">
            <span className="text-xs" style={{ color: MUTED }}>Đã dùng ở bộ khác:</span>
            {goiY.slice(0, 12).map((t) => (
              <button key={t} onClick={() => them(t)} className="text-[13px] px-2.5 rounded-full" style={{ height: 30, border: "1px dashed #b9c6c0", color: "#3d4642" }}>
                + {t}
              </button>
            ))}
          </div>
        )}
        {err && <p className="text-xs mt-1.5" style={{ color: "#a3261c" }}>{err}</p>}
      </div>
    </div>
  );
}

