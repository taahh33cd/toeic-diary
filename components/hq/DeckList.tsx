"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { HqDeckRow, HqDeckStatus } from "@/app/api/hq/vocab/route";

type Tab = HqDeckStatus | "review";

const TABS: { id: Tab; label: string }[] = [
  { id: "review", label: "Chờ duyệt" },
  { id: "draft", label: "Nháp" },
  { id: "scheduled", label: "Lên lịch" },
  { id: "published", label: "Đã đăng" },
  { id: "archived", label: "Đã gỡ" },
];

const fmt = (iso: string) =>
  new Date(iso).toLocaleString("vi-VN", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

const inTab = (d: HqDeckRow, t: Tab) => (t === "review" ? d.review === "pending" : d.status === t);

export function DeckList() {
  const router = useRouter();
  const [decks, setDecks] = useState<HqDeckRow[] | null>(null);
  const [tab, setTab] = useState<Tab>("draft");
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    fetch("/api/hq/vocab")
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error ?? "Không tải được");
        const ds: HqDeckRow[] = j.decks;
        setDecks(ds);
        // Có bộ chờ duyệt thì mở tab đó; không thì Nháp, Nháp trống thì tab đầu có bộ
        if (ds.some((d) => d.review === "pending")) setTab("review");
        else if (!ds.some((d) => d.status === "draft") && ds.length) setTab(ds[0].status);
      })
      .catch((e) => setError(e.message));
  }, []);

  async function create() {
    setCreating(true);
    const r = await fetch("/api/hq/vocab", { method: "POST" });
    const j = await r.json().catch(() => ({}));
    if (r.ok) router.push(`/hq/vocab/${j.id}`);
    else {
      setError(j.error ?? "Không tạo được bộ");
      setCreating(false);
    }
  }

  const list = (decks ?? []).filter((d) => inTab(d, tab));
  const when = (d: HqDeckRow) =>
    tab === "scheduled" && d.publishAt ? fmt(d.publishAt) : fmt(d.updatedAt);

  return (
    <div className="p-5 md:p-8 max-w-[1100px] mx-auto">
      <div className="flex items-start gap-4 flex-wrap mb-6">
        <div>
          <h1 className="text-2xl font-bold">Xưởng soạn bộ</h1>
          <p className="text-sm mt-1" style={{ color: "#5b6b63" }}>
            Soạn bộ từ vựng cho thư viện học viên Khoá 0 trở lên.
          </p>
        </div>
        <button
          onClick={create}
          disabled={creating}
          className="ml-auto px-4 py-2.5 rounded-lg text-sm font-semibold text-white disabled:opacity-60"
          style={{ background: "#0f7a4f" }}
        >
          {creating ? "Đang tạo…" : "+ Bộ mới"}
        </button>
      </div>

      <div role="tablist" className="flex gap-1 mb-4 overflow-x-auto" style={{ borderBottom: "1px solid #dfe6e2" }}>
        {TABS.map((t) => {
          const n = (decks ?? []).filter((d) => inTab(d, t.id)).length;
          const on = tab === t.id;
          return (
            <button
              key={t.id}
              role="tab"
              aria-selected={on}
              onClick={() => setTab(t.id)}
              className="px-4 py-2.5 text-sm font-semibold whitespace-nowrap"
              style={{ color: on ? "#0f7a4f" : "#5b6b63", borderBottom: `2px solid ${on ? "#0f7a4f" : "transparent"}` }}
            >
              {t.label} · {n}
              {t.id === "review" && n > 0 && (
                <span className="ml-1.5 inline-block w-2 h-2 rounded-full align-middle" style={{ background: "#b3261e" }} aria-hidden />
              )}
            </button>
          );
        })}
      </div>

      {error && <p className="text-sm mb-3" style={{ color: "#a3261c" }}>{error}</p>}
      {!decks && !error && <p className="text-sm" style={{ color: "#5b6b63" }}>Đang tải…</p>}
      {decks && list.length === 0 && (
        <div className="rounded-xl p-10 text-center text-sm" style={{ background: "#fff", border: "1px dashed #cfd8d4", color: "#5b6b63" }}>
          {tab === "draft"
            ? "Chưa có bộ nháp. Bấm “+ Bộ mới” để bắt đầu."
            : tab === "review"
              ? "Không có bộ nào chờ duyệt."
              : "Không có bộ nào ở mục này."}
        </div>
      )}

      {list.length > 0 && (
        <div className="rounded-xl overflow-x-auto" style={{ background: "#fff", border: "1px solid #dfe6e2" }}>
          <table className="w-full text-sm min-w-[720px]">
            <thead>
              <tr style={{ color: "#5b6b63", background: "#f3f6f4" }}>
                <th className="text-left font-semibold px-4 py-2.5">Tên bộ</th>
                <th className="text-left font-semibold px-3 py-2.5">Part</th>
                <th className="text-right font-semibold px-3 py-2.5">Số từ</th>
                <th className="text-right font-semibold px-3 py-2.5">HV đã thêm</th>
                <th className="text-left font-semibold px-3 py-2.5">{tab === "review" ? "Người gửi" : "Người sửa cuối"}</th>
                <th className="text-left font-semibold px-3 py-2.5">{tab === "scheduled" ? "Giờ đăng" : "Lúc"}</th>
              </tr>
            </thead>
            <tbody>
              {list.map((d) => (
                <tr key={d.id} className="hover:bg-[#f6faf8]" style={{ borderTop: "1px solid #eef2f0" }}>
                  <td className="px-4 py-3">
                    <Link href={`/hq/vocab/${d.id}`} className="font-semibold hover:underline" style={{ color: "#16201b" }}>
                      {d.title}
                    </Link>
                    {d.review === "pending" && tab !== "review" && (
                      <Badge bg="#e6effc" fg="#173b74">Chờ duyệt</Badge>
                    )}
                    {d.review === "pending" && tab === "review" && (
                      <Badge bg="#eef2f0" fg="#3d4642">{d.status === "published" ? "Bản sửa của bộ đã đăng" : "Bộ mới"}</Badge>
                    )}
                    {d.review === "returned" && <Badge bg="#fde8e6" fg="#7a1d15">Bị trả lại</Badge>}
                    {d.dirty && d.review !== "pending" && <Badge bg="#fff4d1" fg="#5c4300">Có sửa chưa cập nhật</Badge>}
                    {d.creator && (
                      <span className="block text-xs mt-0.5" style={{ color: "#5b6b63" }}>Tạo bởi {d.creator}</span>
                    )}
                  </td>
                  <td className="px-3 py-3">{d.part ? `Part ${d.part}` : "—"}</td>
                  <td className="px-3 py-3 text-right tabular-nums">{d.words}</td>
                  <td className="px-3 py-3 text-right tabular-nums">{d.clones}</td>
                  <td className="px-3 py-3" style={{ color: "#3d4642" }}>
                    {(tab === "review" ? d.reviewBy : d.editor) ?? "—"}
                  </td>
                  <td className="px-3 py-3" style={{ color: "#5b6b63" }}>{when(d)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function Badge({ bg, fg, children }: { bg: string; fg: string; children: React.ReactNode }) {
  return (
    <span className="ml-2 text-[11px] font-semibold px-1.5 py-0.5 rounded whitespace-nowrap" style={{ background: bg, color: fg }}>
      {children}
    </span>
  );
}
