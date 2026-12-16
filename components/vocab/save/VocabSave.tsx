"use client";

/**
 * Lưu từ từ trang bài tập vào Sổ từ — dùng chung cho Dictation, Ngữ pháp,
 * Reading, Luyện dịch, Speaking, Full test.
 *
 *   <VocabSaveProvider source="reading" label="Reading · Part 7 · Bài …">
 *     <SaveAllButton items={…} />
 *     <SaveWordButton item={{ word, vi, label: "… · Câu 3" }} />
 *   </VocabSaveProvider>
 *
 * Provider lo: quyền (Khoá 0 trở lên; miễn phí → nút có ổ khoá + popup mời),
 * trạng thái từng từ (đã có trong sổ / đã lưu ở trang này), gửi lần lượt để
 * không tạo trùng bộ, và danh sách từ vừa lưu cho nút "Ôn ngay".
 */

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bookmark, Check, Loader2, Lock, Plus, RotateCw, X } from "lucide-react";
import { sharedJson } from "@/lib/shared-fetch";
import { normalizeWord } from "@/lib/vocab/normalize";
import type { SaveSource } from "@/lib/vocab/save-source";
import {
  saveWords,
  setPageVocabSource,
  unsaveCard,
  wordStatus,
  type SaveItemInput,
} from "@/lib/vocab/save-client";
import dynamic from "next/dynamic";
import type { SessionWord } from "@/components/vocab/session/SessionRunner";

// Màn "Ôn ngay" chỉ mở khi bấm, nhưng kéo theo Firebase + framer-motion (~390KB):
// nạp lúc cần để mọi trang có nút lưu từ (Dictation, bài mẫu…) không phải tải sẵn.
const SessionRunner = dynamic(() => import("@/components/vocab/session/SessionRunner"), { ssr: false });

type Access = "loading" | "ok" | "free" | "guest";
type WState = { st: "saving" | "saved" | "error"; cardId?: string; created?: boolean };

interface Ctx {
  source: SaveSource;
  /** Nhãn mặc định của trang — con có thể nối thêm "Câu N" */
  label: string;
  access: Access;
  states: Record<string, WState>;
  inBook: Set<string>;
  /** Từ vừa lưu trong lần mở trang này, theo thứ tự lưu */
  recent: SaveItemInput[];
  register: (items: SaveItemInput[]) => void;
  save: (items: SaveItemInput[]) => Promise<void>;
  unsave: (word: string) => Promise<void>;
  openLock: (title: string) => void;
  openReview: () => void;
}

const SaveCtx = createContext<Ctx | null>(null);

export function useVocabSave() {
  return useContext(SaveCtx);
}

export function VocabSaveProvider({
  source,
  label,
  url,
  children,
}: {
  source: SaveSource;
  /** Nhãn mặc định của trang; từng nút có thể ghi đè (thêm "Câu 3"…) */
  label: string;
  /** Đường dẫn bài; mặc định là trang đang mở */
  url?: string;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const pageUrl = (url ?? pathname ?? "/").slice(0, 300);

  const [access, setAccess] = useState<Access>("loading");
  const [states, setStates] = useState<Record<string, WState>>({});
  const [inBook, setInBook] = useState<Set<string>>(new Set());
  const [recent, setRecent] = useState<SaveItemInput[]>([]);
  const [lock, setLock] = useState<string | null>(null);
  /** Phiên "Ôn ngay": danh sách từ gây nhiễu (mọi từ của trang) chụp lúc bấm */
  const [review, setReview] = useState<SessionWord[] | null>(null);

  const registry = useRef(new Map<string, SaveItemInput>());
  const asked = useRef(new Set<string>());
  const pending = useRef(new Set<string>());
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const chain = useRef<Promise<unknown>>(Promise.resolve());

  useEffect(() => {
    let huy = false;
    sharedJson<{ canUse?: boolean; reason?: string }>("/api/vocab/access", { maxAgeMs: 60_000 })
      .then((j) => {
        if (huy) return;
        setAccess(j.canUse ? "ok" : j.reason === "not_logged_in" ? "guest" : "free");
      })
      .catch(() => !huy && setAccess("ok"));
    return () => {
      huy = true;
    };
  }, []);

  // "Bôi đen để lưu" trên trang này cũng ghi đúng nguồn
  useEffect(() => {
    setPageVocabSource({ label, url: pageUrl });
    return () => setPageVocabSource(null);
  }, [label, pageUrl]);

  const flushStatus = useCallback(() => {
    const words = [...pending.current];
    pending.current.clear();
    if (!words.length) return;
    wordStatus(words, pageUrl)
      .then((r) => {
        setInBook((s) => new Set([...s, ...r.inBook]));
        const here = Object.entries(r.here);
        if (here.length) {
          setStates((s) => {
            const n = { ...s };
            for (const [k, cardId] of here) if (!n[k]) n[k] = { st: "saved", cardId, created: true };
            return n;
          });
        }
      })
      .catch(() => {
        /* không biết trạng thái thì cứ để nút "Lưu" */
      });
  }, [pageUrl]);

  const register = useCallback(
    (items: SaveItemInput[]) => {
      for (const it of items) {
        const k = normalizeWord(it.word);
        if (!k) continue;
        if (!registry.current.has(k)) registry.current.set(k, it);
        if (!asked.current.has(k)) {
          asked.current.add(k);
          pending.current.add(it.word);
        }
      }
      if (access !== "ok" || !pending.current.size) return;
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(flushStatus, 120);
    },
    [access, flushStatus],
  );

  // Quyền về muộn hơn lúc các nút đăng ký → hỏi trạng thái khi đã rõ quyền
  useEffect(() => {
    if (access === "ok" && pending.current.size) flushStatus();
  }, [access, flushStatus]);

  const save = useCallback(
    async (items: SaveItemInput[]) => {
      if (access !== "ok") return;
      const can = items
        .map((it) => ({ ...it, label: it.label ?? label, url: it.url ?? pageUrl }))
        .filter((it) => {
          const k = normalizeWord(it.word);
          return k && !["saving", "saved"].includes(states[k]?.st ?? "");
        });
      if (!can.length) return;
      const keys = can.map((it) => normalizeWord(it.word));
      setStates((s) => {
        const n = { ...s };
        for (const k of keys) n[k] = { st: "saving" };
        return n;
      });
      // Gửi lần lượt: hai lần bấm sát nhau không tạo hai bộ cùng tên
      const job = chain.current.then(() => saveWords(source, can));
      chain.current = job.catch(() => undefined);
      try {
        const r = await job;
        const byKey = new Map(r.results.map((x) => [x.wordKey, x]));
        setStates((s) => {
          const n = { ...s };
          for (const k of keys) {
            const x = byKey.get(k);
            n[k] = x ? { st: "saved", cardId: x.cardId, created: x.created } : { st: "error" };
          }
          return n;
        });
        setInBook((s) => new Set([...s, ...keys]));
        setRecent((list) => {
          const co = new Set(list.map((x) => normalizeWord(x.word)));
          return [...list, ...can.filter((it) => !co.has(normalizeWord(it.word)))];
        });
      } catch {
        setStates((s) => {
          const n = { ...s };
          for (const k of keys) n[k] = { st: "error" };
          return n;
        });
      }
    },
    [access, label, pageUrl, source, states],
  );

  const unsave = useCallback(
    async (word: string) => {
      const k = normalizeWord(word);
      const cur = states[k];
      if (!cur || cur.st !== "saved" || !cur.created || !cur.cardId) return;
      setStates((s) => ({ ...s, [k]: { ...cur, st: "saving" } }));
      try {
        await unsaveCard(cur.cardId);
        setStates((s) => {
          const n = { ...s };
          delete n[k];
          return n;
        });
        setRecent((list) => list.filter((x) => normalizeWord(x.word) !== k));
        // Từ có thể vẫn nằm ở bộ khác — hỏi lại cho đúng nhãn "Đã có trong sổ"
        const r = await wordStatus([word], pageUrl).catch(() => null);
        setInBook((s) => {
          const n = new Set(s);
          if (r?.inBook.includes(k)) n.add(k);
          else n.delete(k);
          return n;
        });
      } catch {
        setStates((s) => ({ ...s, [k]: cur }));
      }
    },
    [pageUrl, states],
  );

  const value = useMemo<Ctx>(
    () => ({
      source,
      label,
      access,
      states,
      inBook,
      recent,
      register,
      save,
      unsave,
      openLock: setLock,
      openReview: () => setReview([...registry.current.values()].map(toSession)),
    }),
    [source, label, access, states, inBook, recent, register, save, unsave],
  );

  return (
    <SaveCtx.Provider value={value}>
      {children}
      {lock !== null && <LockModal title={lock} guest={access === "guest"} onClose={() => setLock(null)} />}
      {review && recent.length > 0 && (
        <ReviewOverlay words={recent.map(toSession)} pool={review} onExit={() => setReview(null)} />
      )}
    </SaveCtx.Provider>
  );
}

function toSession(it: SaveItemInput): SessionWord {
  return {
    wordKey: normalizeWord(it.word),
    word: it.word,
    meaningVi: it.vi ?? null,
    ipa: it.ipa ?? null,
    pos: it.pos ?? null,
    example: it.example ?? it.context ?? null,
    audioUrl: it.audioUrl ?? null,
    imageUrl: it.imageUrl ?? null,
    level: null,
    repCount: 0,
    seenCount: 0,
  };
}

// ── Nút lưu một từ ──────────────────────────────────────────────────────────

export function SaveWordButton({
  item,
  size = "md",
  className,
}: {
  item: SaveItemInput;
  size?: "sm" | "md";
  className?: string;
}) {
  const ctx = useContext(SaveCtx);
  const k = normalizeWord(item.word);
  const { register } = ctx ?? {};
  useEffect(() => {
    register?.([item]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [register, k]);
  if (!ctx || !k || ctx.access === "loading") return null;

  if (ctx.access !== "ok") {
    return (
      <button
        type="button"
        className={`vsave-btn ${className ?? ""}`}
        data-st="locked"
        data-size={size}
        onClick={(e) => {
          e.stopPropagation();
          ctx.openLock(`Lưu “${item.word}” vào Sổ từ của bạn?`);
        }}
        aria-label={`Lưu ${item.word} vào sổ (cần Khoá 0)`}
      >
        <Lock size={size === "sm" ? 12 : 13} aria-hidden />
        Lưu
      </button>
    );
  }

  const s = ctx.states[k];
  const st = s?.st ?? "idle";
  const coTheBo = st === "saved" && s?.created;
  return (
    <button
      type="button"
      className={`vsave-btn ${className ?? ""}`}
      data-st={st}
      data-size={size}
      disabled={st === "saving" || (st === "saved" && !coTheBo)}
      title={
        st === "saved"
          ? coTheBo
            ? "Đã lưu — bấm để bỏ lưu"
            : "Từ đã có trong bộ này"
          : st === "error"
            ? "Lưu không được, bấm thử lại"
            : "Lưu vào Sổ từ"
      }
      aria-label={st === "saved" ? `Đã lưu ${item.word}` : `Lưu ${item.word} vào sổ`}
      onClick={(e) => {
        e.stopPropagation();
        if (st === "saved") ctx.unsave(item.word);
        else ctx.save([item]);
      }}
    >
      {st === "saving" ? (
        <Loader2 size={13} className="animate-spin" aria-hidden />
      ) : st === "saved" ? (
        <Check size={13} strokeWidth={3} aria-hidden />
      ) : st === "error" ? (
        <RotateCw size={13} aria-hidden />
      ) : (
        <Plus size={13} strokeWidth={3} aria-hidden />
      )}
      {st === "saving" ? "Đang lưu" : st === "saved" ? "Đã lưu" : st === "error" ? "Thử lại" : "Lưu"}
    </button>
  );
}

// ── Nút lưu cả danh sách ────────────────────────────────────────────────────

export function SaveAllButton({
  items,
  noun = "từ",
  className,
}: {
  items: SaveItemInput[];
  /** "từ" | "từ bài đọc"… — chữ sau số lượng */
  noun?: string;
  className?: string;
}) {
  const ctx = useContext(SaveCtx);
  const { register } = ctx ?? {};
  const sig = items.map((x) => x.word).join("|");
  useEffect(() => {
    register?.(items);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [register, sig]);
  if (!ctx || ctx.access === "loading" || items.length === 0) return null;

  const keys = [...new Set(items.map((x) => normalizeWord(x.word)).filter(Boolean))];
  const total = keys.length;

  if (ctx.access !== "ok") {
    return (
      <button
        type="button"
        className={`vsave-all ${className ?? ""}`}
        data-st="locked"
        onClick={() => ctx.openLock(`Lưu ${total} ${noun} của bài này vào Sổ từ?`)}
      >
        <Lock size={14} aria-hidden />
        Lưu cả {total} {noun} vào sổ
      </button>
    );
  }

  const saved = keys.filter((k) => ctx.states[k]?.st === "saved").length;
  const saving = keys.some((k) => ctx.states[k]?.st === "saving");
  const left = total - saved;

  if (left === 0) {
    return (
      <span className={`vsave-done ${className ?? ""}`}>
        <Check size={15} strokeWidth={3} aria-hidden />
        Đã lưu cả {total} {noun}
        <Link href="/journal/vocab">Xem sổ</Link>
      </span>
    );
  }
  return (
    <button
      type="button"
      className={`vsave-all ${className ?? ""}`}
      data-st={saved > 0 ? "partial" : "idle"}
      disabled={saving}
      onClick={() => ctx.save(items.filter((x) => ctx.states[normalizeWord(x.word)]?.st !== "saved"))}
    >
      {saving ? <Loader2 size={15} className="animate-spin" aria-hidden /> : <Bookmark size={15} aria-hidden />}
      {saved > 0 ? `Lưu ${left} ${noun} còn lại` : `Lưu cả ${total} ${noun} vào sổ`}
    </button>
  );
}

// ── Nhãn nhỏ ────────────────────────────────────────────────────────────────

/** "Đã có trong sổ" — từ đã nằm ở sổ (bài khác) mà chưa lưu từ trang này. */
export function InBookBadge({ word }: { word: string }) {
  const ctx = useContext(SaveCtx);
  if (!ctx || ctx.access !== "ok") return null;
  const k = normalizeWord(word);
  if (!ctx.inBook.has(k) || ctx.states[k]?.st === "saved") return null;
  return <span className="vsave-tag-in">Đã có trong sổ</span>;
}

/** "Gợi ý lưu" — từ thuộc câu học viên làm sai. Ẩn khi đã lưu. */
export function SuggestBadge({ word, reason = "câu làm sai" }: { word: string; reason?: string }) {
  const ctx = useContext(SaveCtx);
  if (ctx && ctx.states[normalizeWord(word)]?.st === "saved") return null;
  return <span className="vsave-tag-hint">Gợi ý lưu · {reason}</span>;
}

// ── Ôn ngay ─────────────────────────────────────────────────────────────────

/** Dải "Vừa lưu N từ · Ôn ngay" — chỉ hiện khi đã lưu ít nhất một từ. */
export function ReviewNowBar({ deckName }: { deckName?: string }) {
  const ctx = useContext(SaveCtx);
  if (!ctx || ctx.access !== "ok" || ctx.recent.length === 0) return null;
  const n = ctx.recent.length;
  return (
    <div className="vsave-review" role="status">
      <span>
        Vừa lưu <b>{n} từ</b>
        {deckName ? <> vào bộ {deckName}</> : null}. Ôn luôn để nhớ lâu hơn.
      </span>
      <button type="button" onClick={ctx.openReview}>
        Ôn ngay {n} từ · ~1 phút
      </button>
    </div>
  );
}

// Popup và phiên ôn chỉ mở sau khi bấm (đã ở trình duyệt) nên portal thẳng vào body.
function ReviewOverlay({ words, pool, onExit }: { words: SessionWord[]; pool: SessionWord[]; onExit: () => void }) {
  useEffect(() => {
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = old;
    };
  }, []);
  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Ôn từ vừa lưu"
      style={{ position: "fixed", inset: 0, zIndex: 1000, background: "var(--bg-primary)", overflowY: "auto" }}
    >
      <div style={{ maxWidth: 760, margin: "0 auto", padding: "16px 16px 48px" }}>
        <SessionRunner title="Ôn từ vừa lưu" words={words} pool={pool} preset="quick" onExit={onExit} exitLabel="Quay lại bài" />
      </div>
    </div>,
    document.body,
  );
}

// ── Popup mời Khoá 0 ────────────────────────────────────────────────────────

const LOI_ICH = [
  "Lưu 1 chạm từ Dictation, Ngữ pháp, Reading, Luyện dịch, Speaking",
  "Mỗi từ ghi rõ gặp ở bài nào, câu nào — bấm là quay lại bài",
  "Ôn 10 từ mỗi ngày, flashcard và game từ vựng",
  "Mở luôn toàn bộ bài luyện không giới hạn",
];

function LockModal({ title, guest, onClose }: { title: string; guest: boolean; onClose: () => void }) {
  const pathname = usePathname();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return createPortal(
    <div
      onClick={onClose}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 1000,
        background: "rgba(12,27,38,0.55)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: 16,
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="vsave-lock-title"
        onClick={(e) => e.stopPropagation()}
        className="vsave-lock"
      >
        <button type="button" aria-label="Đóng" onClick={onClose} className="vsave-lock-x">
          <X size={18} aria-hidden />
        </button>
        <div className="vsave-lock-icon">
          <Bookmark size={26} aria-hidden />
        </div>
        <h2 id="vsave-lock-title">{title}</h2>
        <p>
          Sổ từ vựng dành cho học viên <b>Khoá 0</b>. Từ gặp trong bài được lưu lại kèm câu gốc, hệ thống nhắc ôn
          đúng lúc bạn sắp quên.
        </p>
        <ul>
          {LOI_ICH.map((t) => (
            <li key={t}>
              <Check size={16} strokeWidth={3} aria-hidden />
              <span>{t}</span>
            </li>
          ))}
        </ul>
        {guest ? (
          <Link className="vsave-lock-cta" href={`/auth/login?next=${encodeURIComponent(pathname ?? "/")}`}>
            Đăng nhập để lưu từ
          </Link>
        ) : (
          <Link className="vsave-lock-cta" href="/course/khoa-0?plan=12">
            Mở khoá Gói Tự luyện — chỉ từ 25k/tháng
          </Link>
        )}
        <button type="button" className="vsave-lock-later" onClick={onClose}>
          Để sau
        </button>
      </div>
    </div>,
    document.body,
  );
}
