"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { cloneDeck, type LibraryDeck } from "@/lib/vocab/client";
import { useLibrary } from "@/hooks/useLibrary";

/**
 * Thư viện bộ từ vựng do admin soạn ở web admin — lọc theo Part, thêm vào sổ
 * một chạm. Bộ đã thêm tự cập nhật khi admin sửa bản gốc.
 * Tài khoản miễn phí thấy danh sách nhưng bị khoá.
 */
export default function LibraryTab() {
  const router = useRouter();
  const { decks: tatCa, locked, loading, error } = useLibrary();
  const [part, setPart] = useState<number | null>(null);
  const [dangLay, setDangLay] = useState<string | null>(null);
  const [loiLay, setLoiLay] = useState<string | null>(null);

  const decks = tatCa.filter((d) => part === null || d.part === part);
  const parts = [...new Set(tatCa.map((d) => d.part).filter((p): p is number => !!p))].sort();

  async function lay(d: LibraryDeck) {
    if (dangLay) return;
    setDangLay(d.id);
    setLoiLay(null);
    try {
      const { deckId } = await cloneDeck(d.id);
      router.push(`/journal/vocab/decks/${deckId}`);
    } catch (e) {
      setLoiLay(e instanceof Error ? e.message : "Không thêm được bộ");
      setDangLay(null);
    }
  }

  const loi = loiLay ?? error;
  const chip = (on: boolean) =>
    on
      ? { background: "var(--accent-primary)", color: "#fff", border: "1px solid var(--accent-primary)" }
      : { background: "var(--bg-elevated)", color: "var(--text-primary)", border: "1px solid var(--border)" };

  return (
    <div className="flex flex-col gap-3">
      <p className="text-sm" style={{ color: "var(--text-muted)" }}>
        Bộ từ vựng TOEIC do thầy soạn sẵn. Thêm vào sổ là học được ngay; bộ tự cập nhật khi thầy bổ sung — từ nào đã học thì tiến độ giữ nguyên.
      </p>
      {parts.length > 0 && (
        <div className="flex gap-1.5 flex-wrap items-center" role="group" aria-label="Lọc theo Part">
          {[null, ...parts].map((p) => (
            <button
              key={p ?? "all"}
              type="button"
              aria-pressed={part === p}
              onClick={() => setPart(p)}
              className="rounded-full px-3 text-sm font-semibold"
              style={{ minHeight: 38, ...chip(part === p) }}
            >
              {p ? `Part ${p}` : "Tất cả"}
            </button>
          ))}
        </div>
      )}

      {loi && (
        <p className="text-sm px-3 py-2 rounded-lg" style={{ background: "rgba(185,64,64,.1)", color: "var(--accent-red, #B94040)" }}>{loi}</p>
      )}

      {loading ? (
        <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 260px), 1fr))" }}>
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-36 rounded-2xl animate-pulse" style={{ background: "var(--bg-elevated)" }} />
          ))}
        </div>
      ) : decks.length === 0 ? (
        <div className="rounded-2xl p-8 text-center" style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)" }}>
          <p className="font-semibold" style={{ color: "var(--text-primary)" }}>
            {tatCa.length === 0 ? "Thư viện chưa có bộ nào" : "Không có bộ nào ở Part này"}
          </p>
          <p className="text-sm mt-1" style={{ color: "var(--text-muted)" }}>Bộ mới sẽ xuất hiện ở đây khi thầy đăng.</p>
        </div>
      ) : (
        <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 260px), 1fr))" }}>
          {decks.map((d) => (
            <div key={d.id} className="rounded-2xl p-4 flex flex-col gap-2" style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)", opacity: locked ? 0.85 : 1 }}>
              <div className="flex gap-1.5 flex-wrap">
                {d.part !== null && (
                  <span className="text-[11px] font-bold px-1.5 py-px rounded-md" style={{ background: "var(--bg-secondary)", color: "var(--text-primary)" }}>
                    Part {d.part}
                  </span>
                )}
                {locked && (
                  <span className="text-[11px] font-bold px-1.5 py-px rounded-md" style={{ background: "var(--bg-secondary)", color: "var(--text-muted)" }}>
                    🔒 Khoá 0 trở lên
                  </span>
                )}
              </div>
              <p className="font-bold leading-snug" style={{ color: "var(--text-primary)" }}>{d.title}</p>
              {d.description && <p className="text-xs line-clamp-2" style={{ color: "var(--text-muted)" }}>{d.description}</p>}
              <p className="text-xs" style={{ color: "var(--text-muted)" }}>
                {d.cardCount} từ
                {d.daHocTrongBo > 0 && ` · bạn đã học ${d.daHocTrongBo}/${d.cardCount}`}
              </p>
              <div className="flex gap-2 mt-auto pt-1">
                {locked ? (
                  <Link
                    href="/course/khoa-0"
                    className="flex-1 rounded-lg px-3 text-sm font-bold flex items-center justify-center"
                    style={{ minHeight: 40, border: "1px solid var(--accent-primary)", color: "var(--accent-primary)" }}
                  >
                    Mở khoá với Gói Tự luyện
                  </Link>
                ) : (
                  <>
                    {d.slug && (
                      <Link
                        href={`/flashcards/d/${d.slug}`}
                        className="rounded-lg px-3 text-sm font-semibold flex items-center"
                        style={{ minHeight: 40, border: "1px solid var(--border)", color: "var(--text-primary)" }}
                      >
                        Xem trước
                      </Link>
                    )}
                    {d.banSaoCuaToi ? (
                      <Link
                        href={`/journal/vocab/decks/${d.banSaoCuaToi}`}
                        className="flex-1 rounded-lg px-3 text-sm font-bold flex items-center justify-center"
                        style={{ minHeight: 40, background: "rgba(74,124,89,.15)", color: "var(--accent-green)" }}
                      >
                        Đã có · mở bộ
                      </Link>
                    ) : (
                      <button
                        type="button"
                        onClick={() => lay(d)}
                        disabled={dangLay !== null}
                        className="flex-1 rounded-lg px-3 text-sm font-bold disabled:opacity-60"
                        style={{ minHeight: 40, background: "var(--accent-primary)", color: "#fff" }}
                      >
                        {dangLay === d.id ? "Đang thêm…" : "Thêm vào sổ"}
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
