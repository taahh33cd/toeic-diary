"use client";

/**
 * "＋ Bộ từ vựng": chọn một bộ (Thư viện web admin hoặc bộ của mình), tick hoạt
 * động Luyện nhớ, dán link VDTV → thêm 2 mục BTVN: gói "Học + Luyện nhớ" (một
 * link duy nhất, tự chấm) và VDTV (link ngoài, HV tự tick).
 */

import { useEffect, useMemo, useState } from "react";
import { X } from "lucide-react";
import { QUIZ_TYPES, type QuizType } from "@/lib/vocab/quiz";
import {
  DEFAULT_PACK_MODES,
  MODE_ORDER,
  PRACTICE_NAME,
  orderModes,
  packMinutes,
  packPath,
  packText,
  type PackDeckRow,
} from "@/lib/vocab/hw-pack";
import { fold, type NewDraft } from "./draft";
import { AssignedBadge, type AssignLookup } from "./assigned";
import { Tag } from "./LibraryDrawer";

type Decks = { library: PackDeckRow[]; mine: PackDeckRow[] };
let decksPromise: Promise<Decks> | null = null;

export function loadPackDecks(): Promise<Decks> {
  decksPromise ??= fetch("/api/admin/vocab-hw/decks", { cache: "no-store" })
    .then(async (r) => {
      const d = (await r.json().catch(() => ({}))) as Partial<Decks> & { error?: string };
      if (!r.ok) throw new Error(d.error ?? "Không tải được danh sách bộ");
      return { library: d.library ?? [], mine: d.mine ?? [] };
    })
    .catch((e) => {
      decksPromise = null;
      throw e;
    });
  return decksPromise;
}

export function packDraft(deck: { id: string; title: string; cardCount: number }, modes: readonly string[]): NewDraft {
  const link = packPath(deck.id);
  const m = orderModes(modes);
  return {
    text: packText(deck.title),
    link,
    desc: "",
    deckId: deck.id,
    modes: m,
    minutes: packMinutes(deck.cardCount, m.length),
    srcLink: link,
  };
}

export const MODE_LABEL: Record<string, string> = Object.fromEntries(QUIZ_TYPES.map((t) => [t.id, t.nhan]));

/** Lý do một hoạt động không dùng được với bộ này; null = dùng được. */
export function modeBlock(mode: QuizType, d: Pick<PackDeckRow, "cardCount" | "withImage" | "withExample">): string | null {
  const t = QUIZ_TYPES.find((x) => x.id === mode);
  if (!t) return "Không rõ dạng";
  if (t.canAnh && d.withImage < 4) return "Bộ chưa đủ ảnh";
  if (t.canViDu && d.withExample < 1) return "Bộ chưa có câu ví dụ";
  if (!mode.endsWith("-typing") && !t.canDangTu && d.cardCount < 4) return "Bộ dưới 4 từ";
  return null;
}

export function ModeChecklist({
  value,
  onChange,
  deck,
}: {
  value: string[];
  onChange: (v: string[]) => void;
  deck?: Pick<PackDeckRow, "cardCount" | "withImage" | "withExample">;
}) {
  const on = new Set(value);
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-1">
      {MODE_ORDER.map((m) => {
        const block = deck ? modeBlock(m, deck) : null;
        return (
          <label
            key={m}
            className="flex items-center gap-2 text-xs py-1"
            style={{ color: block ? "var(--text-muted)" : "var(--text-primary)", opacity: block ? 0.6 : 1 }}
            title={block ?? undefined}
          >
            <input
              type="checkbox"
              disabled={!!block}
              checked={on.has(m) && !block}
              onChange={() => {
                const n = new Set(on);
                if (n.has(m)) n.delete(m);
                else n.add(m);
                onChange(orderModes([...n]));
              }}
              style={{ accentColor: "var(--accent-primary)" }}
            />
            <span>{MODE_LABEL[m]}</span>
            {block && <span className="text-[10px]">· {block}</span>}
            {m === "wordform-to-word" && !block && (
              <span className="text-[10px]" style={{ color: "var(--text-muted)" }}>
                · chỉ từ đã có câu AI soạn
              </span>
            )}
          </label>
        );
      })}
    </div>
  );
}

export default function VocabPackPicker({
  used,
  initialDeckId,
  onAdd,
  onClose,
}: {
  used: AssignLookup;
  initialDeckId?: string;
  onAdd: (drafts: NewDraft[]) => void;
  onClose: () => void;
}) {
  const [decks, setDecks] = useState<Decks | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [src, setSrc] = useState<"library" | "mine">("library");
  const [q, setQ] = useState("");
  const [pickedId, setPickedId] = useState<string | null>(initialDeckId ?? null);
  const [modes, setModes] = useState<string[]>(DEFAULT_PACK_MODES);
  const [vdtv, setVdtv] = useState("");

  useEffect(() => {
    loadPackDecks().then(
      (d) => {
        setDecks(d);
        if (initialDeckId && !d.library.some((x) => x.id === initialDeckId) && d.mine.some((x) => x.id === initialDeckId)) {
          setSrc("mine");
        }
      },
      (e: Error) => setErr(e.message),
    );
  }, [initialDeckId]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const fq = fold(q.trim());
  const rows = useMemo(
    () => (decks?.[src] ?? []).filter((d) => (fq ? fold(d.title).includes(fq) : true)),
    [decks, src, fq],
  );
  const picked = useMemo(
    () => (pickedId ? [...(decks?.library ?? []), ...(decks?.mine ?? [])].find((d) => d.id === pickedId) ?? null : null),
    [decks, pickedId],
  );
  const usable = picked ? modes.filter((m) => !modeBlock(m as QuizType, picked)) : [];
  const vdtvOk = !vdtv.trim() || /^https?:\/\//i.test(vdtv.trim());

  function add() {
    if (!picked || usable.length === 0 || !vdtvOk) return;
    const out: NewDraft[] = [packDraft(picked, usable)];
    if (vdtv.trim()) out.push({ text: `VDTV: ${picked.title}`, link: vdtv.trim(), desc: "" });
    onAdd(out);
  }

  return (
    <div className="fixed inset-0 z-[60] flex justify-end" style={{ background: "rgba(0,0,0,0.35)" }} onClick={onClose}>
      <aside
        className="h-full w-full max-w-[560px] flex flex-col shadow-2xl"
        style={{ background: "var(--bg-elevated)", borderLeft: "1px solid var(--border)" }}
        onClick={(e) => e.stopPropagation()}
        aria-label="Giao bộ từ vựng"
      >
        <div className="px-4 pt-4 pb-3 border-b space-y-3" style={{ borderColor: "var(--border)" }}>
          <div className="flex items-center justify-between">
            <p className="text-sm font-bold" style={{ color: "var(--text-primary)" }}>
              Giao bộ từ vựng
            </p>
            <button onClick={onClose} className="p-1" style={{ color: "var(--text-muted)" }} aria-label="Đóng">
              <X size={18} />
            </button>
          </div>
          <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>
            HV mở 1 link: lật hết thẻ → {PRACTICE_NAME} (các hoạt động dưới đây, sai làm lại tới khi đúng). Xong tự tick.
          </p>
          <div className="flex gap-1 p-1 rounded-xl" style={{ background: "var(--bg-primary)" }}>
            {(
              [
                ["library", `Thư viện${decks ? ` (${decks.library.length})` : ""}`],
                ["mine", `Bộ của tôi${decks ? ` (${decks.mine.length})` : ""}`],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                onClick={() => setSrc(k)}
                className="flex-1 text-xs font-medium py-1.5 rounded-lg"
                style={
                  src === k
                    ? { background: "var(--bg-elevated)", color: "var(--text-primary)", boxShadow: "0 1px 2px rgba(0,0,0,.1)" }
                    : { color: "var(--text-secondary)" }
                }
              >
                {label}
              </button>
            ))}
          </div>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Tìm bộ…"
            className="w-full px-3 py-2 text-sm rounded-lg border outline-none"
            style={{ background: "var(--bg-primary)", borderColor: "var(--border)", color: "var(--text-primary)" }}
          />
        </div>

        <div className="flex-1 overflow-y-auto px-4">
          {err && (
            <p className="text-xs py-3" style={{ color: "rgb(220,38,38)" }}>
              {err}
            </p>
          )}
          {!decks && !err && <p className="text-xs py-4" style={{ color: "var(--text-muted)" }}>Đang tải…</p>}
          {decks && rows.length === 0 && (
            <p className="text-xs py-4" style={{ color: "var(--text-muted)" }}>
              {src === "library" ? "Chưa có bộ nào trong Thư viện." : "Bạn chưa có bộ thẻ nào có thẻ."}
            </p>
          )}
          {rows.map((d) => {
            const usedOn = used({ deckId: d.id });
            const on = d.id === pickedId;
            return (
              <label
                key={d.id}
                className="flex gap-3 items-start py-2.5 border-b cursor-pointer"
                style={{ borderColor: "var(--border)" }}
              >
                <input
                  type="radio"
                  name="pack-deck"
                  checked={on}
                  onChange={() => setPickedId(d.id)}
                  className="mt-0.5 w-4 h-4 shrink-0"
                  style={{ accentColor: "var(--accent-primary)" }}
                />
                <div className="min-w-0 flex-1">
                  <p className="text-[13px] font-medium leading-snug break-words" style={{ color: "var(--text-primary)" }}>
                    {d.title}
                  </p>
                  <div className="flex flex-wrap gap-1 mt-1">
                    <Tag>{d.cardCount} từ</Tag>
                    {d.part ? <Tag>Part {d.part}</Tag> : null}
                    {d.withImage > 0 && <Tag>{d.withImage} ảnh</Tag>}
                    <AssignedBadge info={usedOn} />
                  </div>
                </div>
              </label>
            );
          })}
        </div>

        {picked && (
          <div className="px-4 py-3 border-t space-y-3 max-h-[46vh] overflow-y-auto" style={{ borderColor: "var(--border)" }}>
            <div>
              <p className="text-xs font-bold mb-1" style={{ color: "var(--text-primary)" }}>
                Hoạt động {PRACTICE_NAME} · {usable.length} dạng
                <span className="font-normal" style={{ color: "var(--text-muted)" }}> — HV làm theo thứ tự dễ → khó</span>
              </p>
              <ModeChecklist value={modes} onChange={setModes} deck={picked} />
            </div>
            <div>
              <p className="text-xs font-bold mb-1" style={{ color: "var(--text-primary)" }}>
                Link VDTV <span className="font-normal" style={{ color: "var(--text-muted)" }}>(tuỳ chọn, link ngoài — HV tự tick)</span>
              </p>
              <input
                value={vdtv}
                onChange={(e) => setVdtv(e.target.value)}
                placeholder="https://…"
                className="w-full px-3 py-2 text-sm rounded-lg border outline-none"
                style={{
                  background: "var(--bg-primary)",
                  borderColor: vdtvOk ? "var(--border)" : "rgb(220,38,38)",
                  color: "var(--text-primary)",
                }}
              />
            </div>
          </div>
        )}

        <div className="px-4 py-3 border-t flex items-center justify-between gap-2" style={{ borderColor: "var(--border)" }}>
          <span className="text-xs" style={{ color: "var(--text-muted)" }}>
            {picked
              ? `≈ ${packMinutes(picked.cardCount, usable.length)}′ · ${vdtv.trim() ? "2 mục" : "1 mục"}`
              : "Chọn một bộ"}
          </span>
          <button
            disabled={!picked || usable.length === 0 || !vdtvOk}
            onClick={add}
            className="px-4 py-2 rounded-xl text-sm font-semibold disabled:opacity-50"
            style={{ background: "var(--accent-primary)", color: "#fff" }}
          >
            Thêm vào BTVN
          </button>
        </div>
      </aside>
    </div>
  );
}
