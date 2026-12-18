"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  analyzeSheet,
  buildAiPrompt,
  pasteGrid,
  stemOf,
  EMPTY_SHEET,
  SHEET_KEYS,
  SHEET_LABEL,
  type Sheet,
  type SheetKey,
} from "@/lib/vocab/library-sheet";
import { playWord } from "@/lib/vocab/audio";
import { normalizeWord } from "@/lib/vocab/normalize";
import { ImageBar, ImagePickerDialog, RowImage, type Img } from "./DeckImages";
import { DeckTags } from "./DeckTags";

type Status = "draft" | "published" | "archived";
interface Meta {
  title: string;
  description: string;
  part: number | null;
}
interface Loaded {
  status: Status;
  dirty: boolean;
  publishAt: string | null;
  publishedAt: string | null;
  cardCount: number;
  clones: number;
  review: "pending" | "returned" | null;
  reviewNote: string | null;
  reviewBy: string | null;
  reviewAt: string | null;
  creator: string | null;
  editor: string | null;
  canReview: boolean;
  canDelete: boolean;
}

const GREEN = "#0f7a4f";
const MUTED = "#5b6b63";
const LINE = 24;
const PAD = 10;

const PLACEHOLDER: Record<SheetKey, string> = {
  word: "negotiate\nschedule\ninvoice",
  pos: "v\nn/v\nn",
  ipa: "/nɪˈɡoʊʃieɪt/\n/ˈskedʒuːl/\n/ˈɪnvɔɪs/",
  meaning: "đàm phán\nlịch trình (n); lên lịch (v)\nhoá đơn",
  example: "We need to negotiate the contract.\nThe meeting is scheduled for Monday.\nPlease send the invoice by Friday.",
};

const fmtTime = (d: Date) => d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
const fmtDate = (iso: string) =>
  new Date(iso).toLocaleString("vi-VN", { weekday: "short", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });

/** "yyyy-MM-ddTHH:mm" theo giờ máy, cho input datetime-local. */
function localInput(d: Date) {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}

export function DeckEditor({ id }: { id: string }) {
  const router = useRouter();
  const [meta, setMeta] = useState<Meta>({ title: "", description: "", part: null });
  const [sheet, setSheet] = useState<Sheet>(EMPTY_SHEET);
  const [info, setInfo] = useState<Loaded | null>(null);
  const [loadErr, setLoadErr] = useState("");
  const [save, setSave] = useState<{ state: "idle" | "saving" | "saved" | "error"; at?: Date; msg?: string }>({ state: "idle" });
  const [notice, setNotice] = useState("");
  const [sel, setSel] = useState(0);
  const [face, setFace] = useState<"front" | "back">("front");
  const [dialog, setDialog] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [returning, setReturning] = useState(false);
  const [conflict, setConflict] = useState("");
  /** Ảnh theo word_key, lưu cùng bảng */
  const [images, setImages] = useState<Record<string, string>>({});
  /** Từ khoá AI đã dùng cho từng từ (chỉ trong phiên, để gợi ý lại khi đổi ảnh) */
  const [kws, setKws] = useState<Record<string, string[]>>({});
  const [dangTim, setDangTim] = useState<Set<string>>(new Set());
  const [doiAnh, setDoiAnh] = useState<string | null>(null);
  const [tagInfo, setTagInfo] = useState<{ tags: string[]; all: string[] } | null>(null);

  const version = useRef(0);
  const savedVersion = useRef(0);
  /** updatedAt bản đang mở: gửi kèm khi lưu/đăng để không ghi đè sửa đổi của người khác */
  const base = useRef<string | null>(null);
  const scrollers = useRef<(HTMLElement | null)[]>([]);

  // ── Tải ────────────────────────────────────────────────────────────────────
  useEffect(() => {
    fetch(`/api/hq/vocab/${id}`)
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) throw new Error(j.error ?? "Không tải được bộ");
        setMeta(j.meta);
        setSheet(j.sheet);
        setImages(j.images ?? {});
        setTagInfo({ tags: j.tags ?? [], all: j.allTags ?? [] });
        base.current = j.updatedAt;
        setInfo({
          status: j.status, dirty: j.dirty, publishAt: j.publishAt, publishedAt: j.publishedAt,
          cardCount: j.cardCount, clones: j.clones, review: j.review, reviewNote: j.reviewNote,
          reviewBy: j.reviewBy, reviewAt: j.reviewAt, creator: j.creator, editor: j.editor,
          canReview: j.canReview, canDelete: j.canDelete,
        });
      })
      .catch((e) => setLoadErr(e.message));
  }, [id]);

  // ── Tự lưu ─────────────────────────────────────────────────────────────────
  const flush = useCallback(async (): Promise<boolean> => {
    if (savedVersion.current === version.current) return true;
    if (conflict) return false;
    const v = version.current;
    setSave({ state: "saving" });
    try {
      const r = await fetch(`/api/hq/vocab/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ meta, sheet, images, ...(base.current ? { base: base.current } : {}) }),
      });
      const j = await r.json().catch(() => ({}));
      if (r.status === 409 && j.conflict) {
        setConflict(j.error);
        setSave({ state: "error", msg: "chưa lưu, có người khác vừa sửa" });
        return false;
      }
      if (!r.ok) throw new Error(j.error ?? "Lưu thất bại");
      base.current = j.updatedAt;
      savedVersion.current = v;
      setSave({ state: "saved", at: new Date() });
      setInfo((i) => (i ? { ...i, dirty: j.dirty } : i));
      return true;
    } catch (e) {
      setSave({ state: "error", msg: e instanceof Error ? e.message : "Lưu thất bại" });
      return false;
    }
  }, [id, meta, sheet, images, conflict]);

  useEffect(() => {
    if (!info || version.current === 0) return;
    const t = setTimeout(flush, 1200);
    return () => clearTimeout(t);
  }, [meta, sheet, images, info, flush]);

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (savedVersion.current !== version.current) e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);

  const editMeta = (m: Partial<Meta>) => {
    version.current++;
    setMeta((x) => ({ ...x, ...m }));
  };
  const editSheet = (s: Sheet) => {
    version.current++;
    setSheet(s);
  };
  const setAnh = (word: string, url: string | null) => {
    version.current++;
    const k = normalizeWord(word);
    setImages((m) => {
      const n = { ...m };
      if (url) n[k] = url;
      else delete n[k];
      return n;
    });
  };

  /** Gợi ý ảnh cho nhiều từ: gửi từng đợt 6 từ để hiện tiến độ. */
  async function goiYAnh(ghiDe: boolean) {
    const ds = report.rows.filter((r) => r.word && (ghiDe || !images[normalizeWord(r.word)]));
    const xem = new Set<string>();
    const uniq = ds.filter((r) => {
      const k = normalizeWord(r.word);
      if (xem.has(k)) return false;
      xem.add(k);
      return true;
    });
    setDangTim(new Set(uniq.map((r) => normalizeWord(r.word))));
    for (let i = 0; i < uniq.length; i += 6) {
      const dot = uniq.slice(i, i + 6);
      try {
        const r = await fetch("/api/hq/vocab/images", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ items: dot.map((x) => ({ word: x.word, meaning: x.meaning, pos: x.pos })) }),
        });
        const j = (await r.json().catch(() => ({}))) as { items?: { word: string; kws: string[]; best: Img | null }[]; error?: string };
        if (!r.ok) throw new Error(j.error ?? "Không tìm được ảnh");
        version.current++;
        setImages((m) => {
          const n = { ...m };
          for (const it of j.items ?? []) if (it.best) n[normalizeWord(it.word)] = it.best.url;
          return n;
        });
        setKws((m) => {
          const n = { ...m };
          for (const it of j.items ?? []) n[normalizeWord(it.word)] = it.kws;
          return n;
        });
      } catch (e) {
        setNotice(e instanceof Error ? e.message : "Không tìm được ảnh");
      }
      setDangTim((s) => {
        const n = new Set(s);
        for (const x of dot) n.delete(normalizeWord(x.word));
        return n;
      });
    }
  }

  // ── Phân tích ──────────────────────────────────────────────────────────────
  const report = useMemo(() => analyzeSheet(sheet), [sheet]);
  const badLines = useMemo(() => new Set(report.badLines), [report]);
  const totalLines = Math.max(...SHEET_KEYS.map((k) => report.counts[k]));
  const gutterCount = Math.max(totalLines + 3, 16);
  const doneCount = report.rows.filter((r) => r.state !== "error").length;

  const curRow = report.rows.find((r) => r.line === sel + 1) ?? report.rows[0];

  // ── Ô nhập ─────────────────────────────────────────────────────────────────
  function onScroll(e: React.UIEvent<HTMLElement>) {
    const top = e.currentTarget.scrollTop;
    for (const el of scrollers.current) if (el && el !== e.currentTarget && el.scrollTop !== top) el.scrollTop = top;
  }

  function caretLine(t: HTMLTextAreaElement) {
    return t.value.slice(0, t.selectionStart).split("\n").length - 1;
  }

  function onPaste(e: React.ClipboardEvent<HTMLTextAreaElement>, ci: number) {
    const text = e.clipboardData.getData("text/plain");
    const startLine = caretLine(e.currentTarget);
    const r = pasteGrid(sheet, text, startLine, ci);
    if (!r) return; // một cột: dán thường
    e.preventDefault();
    editSheet(r.sheet);
    setSel(startLine);
    setNotice(`Đã dán ${r.rows} dòng × ${r.cols} cột vào đúng các ô, bắt đầu từ dòng ${startLine + 1}.`);
  }

  // ── Đăng / gỡ / xoá ────────────────────────────────────────────────────────
  async function publish(body: { mode: "now" | "later"; publishAt?: string; push: boolean }) {
    setBusy(true);
    try {
      if (!(await flush())) throw new Error("Chưa lưu được bản soạn, thử lại");
      const r = await fetch(`/api/hq/vocab/${id}/publish`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...body, ...(base.current ? { base: base.current } : {}) }),
      });
      const j = await r.json().catch(() => ({}));
      if (r.status === 409 && j.conflict) setConflict(j.error);
      if (!r.ok) throw new Error([j.error, ...(j.errors ?? [])].filter(Boolean).join("\n"));
      if (j.updatedAt) base.current = j.updatedAt;
      const live = info?.status === "published";
      setInfo((i) =>
        i
          ? {
              ...i,
              status: "published",
              dirty: false,
              cardCount: j.cards,
              publishAt: live ? i.publishAt : j.publishAt ?? null,
              publishedAt: live ? i.publishedAt : new Date().toISOString(),
              review: null,
              reviewNote: null,
            }
          : i
      );
      setDialog(false);
      setNotice(
        live
          ? `Đã cập nhật bản đăng: ${j.cards} từ, chép sang ${j.clones} bản học viên đã thêm.`
          : j.publishAt
            ? `Đã hẹn đăng lúc ${fmtDate(j.publishAt)}.`
            : `Đã đăng ${j.cards} từ lên thư viện.${body.push ? " Đang gửi thông báo cho học viên." : ""}`
      );
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Đăng thất bại");
    } finally {
      setBusy(false);
    }
  }

  async function submit() {
    setBusy(true);
    try {
      if (!(await flush())) throw new Error("Chưa lưu được bản soạn, thử lại");
      const r = await fetch(`/api/hq/vocab/${id}/submit`, { method: "POST" });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error([j.error, ...(j.errors ?? [])].filter(Boolean).join("\n"));
      base.current = j.updatedAt;
      setInfo((i) => (i ? { ...i, review: "pending", reviewNote: null, reviewBy: "Bạn", reviewAt: new Date().toISOString() } : i));
      setNotice("Đã gửi duyệt. Người duyệt nhận được thông báo; bạn vẫn sửa tiếp được, người duyệt sẽ xem bản mới nhất.");
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Gửi duyệt thất bại");
    } finally {
      setBusy(false);
    }
  }

  async function sendBack(note: string) {
    setBusy(true);
    const r = await fetch(`/api/hq/vocab/${id}/return`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ note }),
    });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) return setNotice(j.error ?? "Trả lại thất bại");
    base.current = j.updatedAt;
    setInfo((i) => (i ? { ...i, review: "returned", reviewNote: note } : i));
    setReturning(false);
    setNotice("Đã trả bộ lại kèm ghi chú. Người gửi nhận được thông báo.");
  }

  async function unpublish() {
    if (!confirm("Gỡ bộ khỏi thư viện? Học viên đã thêm bộ vẫn giữ bản của mình.")) return;
    setBusy(true);
    const r = await fetch(`/api/hq/vocab/${id}/unpublish`, { method: "POST" });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) return setNotice(j.error ?? "Gỡ thất bại");
    setInfo((i) => (i ? { ...i, status: "archived", publishAt: null, dirty: false } : i));
    setNotice("Đã gỡ bộ khỏi thư viện.");
  }

  async function remove() {
    if (!confirm("Xoá hẳn bộ này? Không khôi phục được.")) return;
    setBusy(true);
    const r = await fetch(`/api/hq/vocab/${id}`, { method: "DELETE" });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) return setNotice(j.error ?? "Xoá thất bại");
    savedVersion.current = version.current;
    router.push("/hq/vocab");
  }

  if (loadErr) return <p className="p-8 text-sm" style={{ color: "#a3261c" }}>{loadErr}</p>;
  if (!info) return <p className="p-8 text-sm" style={{ color: MUTED }}>Đang tải…</p>;

  const scheduled = info.status === "published" && info.publishAt && new Date(info.publishAt) > new Date();
  const pending = info.review === "pending";
  const statusText =
    info.status === "draft"
      ? "Nháp"
      : info.status === "archived"
        ? "Đã gỡ"
        : scheduled
          ? `Hẹn đăng ${fmtDate(info.publishAt!)}`
          : `Đã đăng · ${info.clones} HV đã thêm`;
  const saveText =
    save.state === "saving" ? "Đang lưu…" : save.state === "error" ? `Lỗi lưu: ${save.msg}` : save.at ? `Đã lưu ${fmtTime(save.at)}` : "";

  return (
    <div className="p-4 md:p-7 max-w-[1400px] mx-auto">
      {/* ── Đầu trang ── */}
      <div className="flex items-start gap-3 flex-wrap mb-5">
        <div className="flex-1 min-w-[260px]">
          <Link href="/hq/vocab" className="text-xs font-semibold" style={{ color: MUTED }}>
            ← Xưởng soạn bộ
          </Link>
          <input
            aria-label="Tên bộ"
            value={meta.title}
            onChange={(e) => editMeta({ title: e.target.value })}
            placeholder="Tên bộ, vd. Từ vựng văn phòng"
            maxLength={120}
            className="block w-full mt-1 text-2xl font-bold bg-transparent outline-none border-b border-transparent focus:border-[#0f7a4f]"
          />
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs" style={{ color: save.state === "error" ? "#a3261c" : MUTED }}>{saveText}</span>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-full" style={{ background: info.status === "published" ? "#e3f3ea" : "#eef2f0", color: info.status === "published" ? "#0b4f33" : "#3d4642" }}>
            {statusText}
          </span>
          {info.status === "published" ? (
            info.canReview ? (
              <>
                <button onClick={unpublish} disabled={busy} className="hq-b">Gỡ khỏi thư viện</button>
                <button
                  onClick={() => publish({ mode: "now", push: false })}
                  disabled={busy || !info.dirty || !report.canPublish}
                  className="hq-bp"
                  title={!info.dirty ? "Chưa có sửa đổi mới" : undefined}
                >
                  {pending ? "Duyệt & cập nhật bản đăng" : "Cập nhật bản đăng"}
                </button>
              </>
            ) : (
              <button
                onClick={submit}
                disabled={busy || !info.dirty || pending || !report.canPublish}
                className="hq-bp"
                title={!info.dirty ? "Chưa có sửa đổi mới" : pending ? "Đang chờ duyệt" : undefined}
              >
                {pending ? "Đang chờ duyệt" : info.review === "returned" ? "Gửi duyệt lại" : "Gửi duyệt bản sửa"}
              </button>
            )
          ) : (
            <>
              {info.canDelete && <button onClick={remove} disabled={busy} className="hq-b" style={{ color: "#a3261c" }}>Xoá</button>}
              {info.canReview ? (
                <button onClick={() => setDialog(true)} disabled={busy} className="hq-bp">
                  {pending ? "Duyệt & đăng…" : "Đăng bộ…"}
                </button>
              ) : (
                <button
                  onClick={submit}
                  disabled={busy || pending || !report.canPublish}
                  className="hq-bp"
                  title={!report.canPublish ? "Bảng còn lỗi hoặc chưa có từ" : undefined}
                >
                  {pending ? "Đang chờ duyệt" : info.review === "returned" ? "Gửi duyệt lại" : "Gửi duyệt"}
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {(info.creator || info.editor) && (
        <p className="-mt-3 mb-4 text-xs" style={{ color: MUTED }}>
          {info.creator && <>Tạo bởi {info.creator}</>}
          {info.creator && info.editor && " · "}
          {info.editor && <>Sửa cuối: {info.editor}</>}
        </p>
      )}

      {conflict && (
        <div role="alert" className="mb-4 rounded-lg px-4 py-3 text-sm flex gap-3 items-center flex-wrap" style={{ background: "#fde8e6", color: "#7a1d15" }}>
          <span className="flex-1">{conflict} Chỗ bạn vừa gõ chưa được lưu.</span>
          <button
            onClick={() => {
              savedVersion.current = version.current;
              window.location.reload();
            }}
            className="hq-b"
          >
            Tải lại
          </button>
        </div>
      )}

      {pending && (
        <div className="mb-4 rounded-lg px-4 py-3 text-sm flex gap-3 items-center flex-wrap" style={{ background: "#e6effc", color: "#173b74" }}>
          <span className="flex-1">
            <b>Đang chờ duyệt</b>
            {info.reviewBy && ` · ${info.reviewBy} gửi`}
            {info.reviewAt && ` lúc ${fmtDate(info.reviewAt)}`}.{" "}
            {info.canReview
              ? info.status === "published"
                ? "Xem bản sửa bên dưới rồi bấm Duyệt & cập nhật bản đăng, hoặc trả lại kèm ghi chú."
                : "Xem bộ bên dưới rồi bấm Duyệt & đăng, hoặc trả lại kèm ghi chú."
              : "Bạn vẫn sửa tiếp được; người duyệt sẽ xem bản mới nhất."}
          </span>
          {info.canReview && (
            <button onClick={() => setReturning(true)} disabled={busy} className="hq-b">Trả lại…</button>
          )}
        </div>
      )}

      {info.review === "returned" && (
        <div className="mb-4 rounded-lg px-4 py-3 text-sm" style={{ background: "#fde8e6", color: "#7a1d15" }}>
          <b>Bị trả lại</b>
          {info.reviewNote && <span className="block mt-1 whitespace-pre-line">“{info.reviewNote}”</span>}
          <span className="block mt-1 text-xs">
            {info.canReview ? "Chờ người gửi sửa và gửi lại." : "Sửa theo ghi chú rồi bấm Gửi duyệt lại."}
          </span>
        </div>
      )}

      {info.status === "published" && info.dirty && !pending && (
        <div className="mb-4 rounded-lg px-4 py-3 text-sm" style={{ background: "#fff4d1", color: "#5c4300" }}>
          {info.canReview ? (
            <>Có sửa đổi chưa cập nhật. Học viên vẫn thấy bản cũ cho tới khi bấm <b>Cập nhật bản đăng</b>; khi đó {info.clones} bản học viên đã thêm cũng được cập nhật theo.</>
          ) : (
            <>Có sửa đổi chưa được duyệt. Học viên vẫn thấy bản cũ cho tới khi bạn <b>Gửi duyệt bản sửa</b> và người duyệt đồng ý.</>
          )}
        </div>
      )}

      {/* ── Thông tin bộ ── */}
      <section aria-label="Thông tin bộ" className="hq-card grid gap-4 md:grid-cols-[auto_1fr] md:items-end mb-4">
        <div>
          <span className="hq-lb">Part TOEIC</span>
          <div className="flex gap-1.5 flex-wrap mt-1.5">
            {[null, 1, 2, 3, 4, 5, 6, 7].map((p) => {
              const on = meta.part === p;
              return (
                <button
                  key={p ?? 0}
                  onClick={() => editMeta({ part: p })}
                  aria-pressed={on}
                  className="text-[13px] font-medium rounded-full px-3 py-1.5 border"
                  style={on ? { background: GREEN, color: "#fff", borderColor: GREEN } : { background: "#fff", borderColor: "#cfd8d4" }}
                >
                  {p ? `Part ${p}` : "Không gắn"}
                </button>
              );
            })}
          </div>
        </div>
        <label className="block">
          <span className="hq-lb">Mô tả ngắn (HV thấy trong Thư viện)</span>
          <input
            value={meta.description}
            onChange={(e) => editMeta({ description: e.target.value })}
            maxLength={500}
            placeholder="vd. Từ hay gặp trong email và thông báo nội bộ, Part 5–7."
            className="hq-in mt-1.5"
          />
        </label>
        <p className="text-xs md:col-span-2" style={{ color: MUTED }}>
          Ai học được: HV đã đăng ký <b>Khoá 0 trở lên</b>. Tài khoản miễn phí thấy bộ trong Thư viện nhưng bị khoá.
        </p>
        {tagInfo && (
          <DeckTags
            deckId={id}
            title={meta.title}
            part={meta.part}
            tags={tagInfo.tags}
            allTags={tagInfo.all}
            onSaved={(at) => {
              base.current = at;
            }}
          />
        )}
      </section>

      {notice && (
        <div role="status" className="mb-4 rounded-lg px-4 py-3 text-sm flex gap-3 items-start" style={{ background: "#e3f3ea", color: "#0b4f33" }}>
          <span className="flex-1 whitespace-pre-line">{notice}</span>
          <button onClick={() => setNotice("")} className="text-xs font-semibold underline">Đóng</button>
        </div>
      )}

      {/* ── Nhập từ ── */}
      <section aria-label="Nhập từ" className="hq-card mb-4">
        <div className="flex flex-wrap gap-2 items-baseline mb-3">
          <strong className="text-base">Nhập từ: mỗi ô một cột, mỗi dòng một từ</strong>
          <span className="text-sm" style={{ color: MUTED }}>Dòng 3 của ô Từ đi với dòng 3 của các ô còn lại.</span>
          <button
            type="button"
            onClick={() => setAiOpen(true)}
            className="ml-auto text-[13px] font-semibold rounded-lg px-3 py-1.5 flex items-center gap-1.5"
            style={{ border: `1px solid ${GREEN}`, color: GREEN, background: "#fff" }}
          >
            <span className="material-symbols-outlined text-[18px]" aria-hidden>auto_awesome</span>
            Prompt soạn bằng AI
          </button>
          <span
            className="text-xs font-semibold px-2.5 py-1 rounded-full"
            style={report.mismatch.length ? { background: "#fde8e6", color: "#7a1d15" } : { background: "#e3f3ea", color: "#0b4f33" }}
          >
            {report.mismatch.length ? "Số dòng các ô bị lệch" : `${report.counts.word} dòng · 5 cột khớp`}
          </span>
        </div>

        <details className="mb-3 rounded-lg px-4 py-3 text-sm" style={{ background: "#f3f6f5" }} open={report.wordCount === 0}>
          <summary className="font-semibold cursor-pointer">Cách dán từ Excel / Google Sheets và quy chuẩn nhập</summary>
          <ol className="list-decimal pl-5 mt-2 space-y-1">
            <li>Trong Excel hoặc Google Sheets, bôi đen các ô cần lấy, ví dụ 40 dòng × 5 cột theo thứ tự <b>Từ | Từ loại | IPA | Nghĩa | Câu ví dụ</b>. Bấm <b>Ctrl+C</b>.</li>
            <li>Trên web admin, bấm vào ô <b>Từ</b>, đặt con trỏ ở dòng muốn bắt đầu (ô trống thì là dòng 1). Bấm <b>Ctrl+V</b>.</li>
            <li>Hệ thống tự chia dữ liệu: cột 1 vào ô Từ, cột 2 vào ô Từ loại, và cứ thế đến ô Câu ví dụ. Các dòng giữ đúng thứ tự.</li>
          </ol>
          <p className="mt-2 text-xs" style={{ color: MUTED }}>Dán chồng lên dòng đã có chữ sẽ ghi đè nội dung cũ. Dòng tiêu đề “Từ / Word” tự bỏ qua. Kết quả từ nút <b>Prompt soạn bằng AI</b> (cột ngăn bằng “|”) dán vào ô Từ cũng tự chia như vậy.</p>
          <p className="font-semibold mt-3">Quy chuẩn nhập</p>
          <ul className="list-disc pl-5 mt-1 space-y-1">
            <li><b>Từ loại</b> chỉ dùng: <b>n, v, adj, adv, prep, conj, phrase</b>. Nhiều từ loại ghép bằng dấu <b>/</b>, viết liền: <b>n/v</b>.</li>
            <li>Từ nhiều nghĩa: ghi chung một dòng, vd. <b>lịch trình (n); lên lịch (v)</b>.</li>
            <li>Thứ tự dòng là thứ tự HV học từ mới (quiz và game tự xáo). Muốn đổi thứ tự thì cắt dán dòng trong cả 5 ô.</li>
          </ul>
        </details>

        <div className="overflow-x-auto">
          <div className="grid gap-2 min-w-[980px]" style={{ gridTemplateColumns: "40px 1fr 0.6fr 1fr 1.3fr 2fr" }}>
            <div>
              <div className="text-[11px] font-semibold h-[30px] flex items-end pb-1" style={{ color: MUTED }}>Dòng</div>
              <div
                ref={(el) => { scrollers.current[0] = el; }}
                aria-hidden
                className="overflow-hidden text-right text-xs tabular-nums"
                style={{ height: 404, paddingTop: PAD, paddingRight: 6, lineHeight: `${LINE}px` }}
              >
                {Array.from({ length: gutterCount }, (_, i) => (
                  <div key={i} style={badLines.has(i + 1) ? { color: "#a3261c", fontWeight: 700 } : { color: "#8a948f" }}>
                    {i + 1}
                  </div>
                ))}
                <div style={{ height: 40 }} />
              </div>
            </div>
            {SHEET_KEYS.map((k, ci) => {
              const ok = report.counts[k] === report.counts.word;
              return (
                <div key={k}>
                  <label htmlFor={`col-${k}`} className="flex items-end justify-between gap-2 h-[30px] pb-1 text-[13px] font-semibold">
                    <span>{SHEET_LABEL[k]} *</span>
                    <span className="text-[11px] px-1.5 py-0.5 rounded" style={ok ? { background: "#e3f3ea", color: "#0b4f33" } : { background: "#fde8e6", color: "#7a1d15" }}>
                      {report.counts[k]} dòng
                    </span>
                  </label>
                  <textarea
                    id={`col-${k}`}
                    ref={(el) => { scrollers.current[ci + 1] = el; }}
                    wrap="off"
                    spellCheck={false}
                    placeholder={PLACEHOLDER[k]}
                    value={sheet[k]}
                    onChange={(e) => editSheet({ ...sheet, [k]: e.target.value })}
                    onPaste={(e) => onPaste(e, ci)}
                    onScroll={onScroll}
                    onClick={(e) => setSel(caretLine(e.currentTarget))}
                    onKeyUp={(e) => setSel(caretLine(e.currentTarget))}
                    className="hq-col"
                  />
                </div>
              );
            })}
          </div>
        </div>

        {report.errors.length > 0 && (
          <div className="mt-3 rounded-lg px-4 py-3 text-sm" style={{ background: "#fde8e6", color: "#7a1d15" }}>
            <strong>Chưa đăng được: {report.errors.length} lỗi</strong>
            {report.errors.slice(0, 8).map((m) => <div key={m}>· {m}</div>)}
            {report.errors.length > 8 && <div>… và {report.errors.length - 8} lỗi khác</div>}
          </div>
        )}
        {report.warnings.length > 0 && (
          <div className="mt-2 rounded-lg px-4 py-3 text-sm" style={{ background: "#fff4d1", color: "#5c4300" }}>
            {report.warnings.slice(0, 5).map((m) => <div key={m}>· {m}</div>)}
            {report.warnings.length > 5 && <div>… và {report.warnings.length - 5} cảnh báo khác</div>}
          </div>
        )}
      </section>

      {/* ── Ảnh minh hoạ ── */}
      <ImageBar
        total={report.rows.filter((r) => r.word).length}
        withImg={report.rows.filter((r) => r.word && images[normalizeWord(r.word)]).length}
        busy={dangTim.size}
        onRun={goiYAnh}
      />

      {/* ── Bảng soát + xem trước ── */}
      <div className="grid gap-4 lg:grid-cols-[1fr_320px] items-start">
        <section aria-label="Bảng soát" className="hq-card">
          <div className="mb-3">
            <strong>Bảng soát: {doneCount}/{report.wordCount} từ đủ thông tin</strong>
            <p className="text-xs mt-1" style={{ color: MUTED }}>
              Chỉ để xem: hệ thống ghép các ô theo dòng. Muốn sửa thì sửa trong ô nhập phía trên. Bấm vào một từ để xem trước.
            </p>
          </div>
          <div className="overflow-x-auto max-h-[560px] overflow-y-auto rounded-lg" style={{ border: "1px solid #dfe5e2" }}>
            <table className="w-full min-w-[760px] text-sm">
              <thead className="sticky top-0" style={{ background: "#f3f6f5" }}>
                <tr className="text-left text-xs" style={{ color: "#3d4642" }}>
                  <th className="px-2.5 py-2 w-10">#</th>
                  <th className="px-2.5 py-2 w-[84px]">Ảnh</th>
                  <th className="px-2.5 py-2">Từ</th>
                  <th className="px-2.5 py-2">Từ loại</th>
                  <th className="px-2.5 py-2">IPA</th>
                  <th className="px-2.5 py-2">Nghĩa</th>
                  <th className="px-2.5 py-2">Câu ví dụ TOEIC</th>
                  <th className="px-2.5 py-2">Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {report.rows.length === 0 && (
                  <tr><td colSpan={8} className="px-3 py-6 text-center" style={{ color: MUTED }}>Chưa có từ nào.</td></tr>
                )}
                {report.rows.map((r) => {
                  const cell = (k: SheetKey) =>
                    r.bad[k] === "error" ? { background: "#fdf0ee" } : r.bad[k] === "warn" ? { background: "#fffbea" } : undefined;
                  return (
                    <tr key={r.line} style={{ borderTop: "1px solid #edf1ef", background: curRow?.line === r.line ? "#f1f9f5" : undefined }}>
                      <td className="px-2.5 py-2 align-top tabular-nums" style={{ color: MUTED }}>{r.line}</td>
                      <td className="px-2.5 py-1.5 align-top">
                        {r.word && (
                          <RowImage
                            url={images[normalizeWord(r.word)]}
                            loading={dangTim.has(normalizeWord(r.word))}
                            word={r.word}
                            onOpen={() => { setSel(r.line - 1); setFace("back"); setDoiAnh(r.word); }}
                          />
                        )}
                      </td>
                      <td className="px-2.5 py-2 align-top" style={cell("word")}>
                        <button onClick={() => { setSel(r.line - 1); setFace("front"); }} className="font-semibold text-left hover:underline">
                          {r.word || "(trống)"}
                        </button>
                        {r.word && kws[normalizeWord(r.word)] && kws[normalizeWord(r.word)][0].toLowerCase() !== r.word.toLowerCase() && (
                          <div className="text-xs font-normal" style={{ color: MUTED }}>AI: {kws[normalizeWord(r.word)][0]}</div>
                        )}
                      </td>
                      <td className="px-2.5 py-2 align-top" style={cell("pos")}>{r.pos}</td>
                      <td className="px-2.5 py-2 align-top" style={cell("ipa")}>{r.ipa}</td>
                      <td className="px-2.5 py-2 align-top" style={cell("meaning")}>{r.meaning}</td>
                      <td className="px-2.5 py-2 align-top" style={cell("example")}>{r.example}</td>
                      <td className="px-2.5 py-2 align-top">
                        <span
                          className="text-xs font-semibold px-2 py-0.5 rounded whitespace-nowrap"
                          style={
                            r.state === "error"
                              ? { background: "#fde8e6", color: "#7a1d15" }
                              : r.state === "warn"
                                ? { background: "#fff4d1", color: "#5c4300" }
                                : { background: "#e3f3ea", color: "#0b4f33" }
                          }
                        >
                          {r.status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <aside aria-label="Xem trước" className="hq-card lg:sticky lg:top-4">
          <span className="hq-lb">Xem trước {curRow ? `dòng ${curRow.line}` : ""}</span>
          <div className="flex gap-1.5 mt-2 mb-3">
            {(["front", "back"] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFace(f)}
                aria-pressed={face === f}
                className="text-[13px] font-medium rounded-full px-3 py-1.5 border"
                style={face === f ? { background: GREEN, color: "#fff", borderColor: GREEN } : { background: "#fff", borderColor: "#cfd8d4" }}
              >
                {f === "front" ? "Mặt trước" : "Mặt sau"}
              </button>
            ))}
          </div>
          {!curRow ? (
            <p className="text-sm" style={{ color: MUTED }}>Nhập từ để xem thẻ.</p>
          ) : (
            <div className="rounded-xl p-5 min-h-[220px] flex flex-col" style={{ background: "#fff", border: "1px solid #dfe5e2", boxShadow: "0 2px 10px rgba(0,0,0,0.05)" }}>
              <div className="flex justify-between text-[11px]" style={{ color: MUTED }}>
                <span className="truncate">{meta.title}</span>
                <span>{report.rows.indexOf(curRow) + 1}/{report.wordCount}</span>
              </div>
              {face === "front" ? (
                <button onClick={() => setFace("back")} className="flex-1 flex flex-col items-center justify-center gap-1.5 py-4" aria-label="Lật thẻ">
                  <span className="text-2xl font-bold">{curRow.word}</span>
                  <span className="text-sm" style={{ color: MUTED }}>{curRow.ipa}</span>
                </button>
              ) : (
                <div className="flex-1 py-3 space-y-2 text-sm">
                  <p><b>{curRow.word}</b> <span style={{ color: MUTED }}>({curRow.pos})</span></p>
                  <p className="text-base">{curRow.meaning}</p>
                  {images[normalizeWord(curRow.word)] && (
                    <button onClick={() => setDoiAnh(curRow.word)} className="block w-full" aria-label={`Đổi ảnh cho ${curRow.word}`}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={images[normalizeWord(curRow.word)]} alt="" className="w-full rounded-xl" style={{ aspectRatio: "4 / 3", objectFit: "cover" }} />
                    </button>
                  )}
                  <Example text={curRow.example} word={curRow.word} />
                </div>
              )}
              <button
                onClick={() => playWord(curRow.word)}
                className="self-center mt-1 text-sm font-semibold flex items-center gap-1"
                style={{ color: GREEN }}
              >
                <span className="material-symbols-outlined text-[20px]">volume_up</span> Nghe
              </button>
            </div>
          )}
        </aside>
      </div>

      {aiOpen && <AiPromptDialog part={meta.part} onClose={() => setAiOpen(false)} />}

      {doiAnh && (
        <ImagePickerDialog
          word={doiAnh}
          meaning={report.rows.find((r) => r.word === doiAnh)?.meaning ?? ""}
          current={images[normalizeWord(doiAnh)] ?? null}
          kws={kws[normalizeWord(doiAnh)] ?? null}
          onPick={(url) => setAnh(doiAnh, url)}
          onClose={() => setDoiAnh(null)}
        />
      )}

      {returning && <ReturnDialog busy={busy} onClose={() => setReturning(false)} onSend={sendBack} />}

      {dialog && (
        <PublishDialog
          words={report.wordCount}
          canPublish={report.canPublish}
          errors={report.errors.length}
          warnings={report.warnings.length}
          busy={busy}
          onClose={() => setDialog(false)}
          onPublish={publish}
        />
      )}

      <style>{`
        .hq-card{background:#fff;border:1px solid #dfe6e2;border-radius:12px;padding:16px 18px}
        .hq-lb{font-size:13px;font-weight:600;color:#3d4642}
        .hq-in{box-sizing:border-box;width:100%;border:1px solid #d5ddd9;border-radius:8px;padding:9px 11px;font-size:15px;background:#fff}
        .hq-col{box-sizing:border-box;width:100%;height:404px;border:1px solid #d5ddd9;border-radius:8px;padding:${PAD}px;font-size:14px;line-height:${LINE}px;white-space:pre;overflow:auto;resize:none;display:block;background-color:#fff;background-image:repeating-linear-gradient(#fff 0 ${LINE - 1}px,#eef2f0 ${LINE - 1}px ${LINE}px);background-attachment:local;background-position:0 ${PAD}px}
        .hq-in:focus,.hq-col:focus{outline:2px solid ${GREEN};outline-offset:0;border-color:${GREEN}}
        .hq-b{font-weight:600;font-size:14px;border:1px solid #cfd8d4;background:#fff;border-radius:8px;padding:8px 12px;min-height:38px}
        .hq-b:hover{background:#eef3f1}
        .hq-bp{font-weight:600;font-size:14px;background:${GREEN};color:#fff;border-radius:8px;padding:9px 16px;min-height:40px}
        .hq-bp:hover{background:#0b6340}
        .hq-b:disabled,.hq-bp:disabled{opacity:.5;cursor:not-allowed}
      `}</style>
    </div>
  );
}

function Example({ text, word }: { text: string; word: string }) {
  const st = stemOf(word);
  const at = st ? text.toLowerCase().indexOf(st) : -1;
  if (at < 0) return <p className="italic" style={{ color: "#3d4642" }}>{text}</p>;
  let j = at + st.length;
  while (j < text.length && /[a-zA-Z]/.test(text[j])) j++;
  return (
    <p className="italic" style={{ color: "#3d4642" }}>
      {text.slice(0, at)}
      <b style={{ color: GREEN }}>{text.slice(at, j)}</b>
      {text.slice(j)}
    </p>
  );
}

function AiPromptDialog({ part, onClose }: { part: number | null; onClose: () => void }) {
  const prompt = buildAiPrompt(part);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(prompt);
    } catch {
      // Trình duyệt chặn clipboard: chọn sẵn chữ để admin tự Ctrl+C
      const ta = document.getElementById("ai-prompt") as HTMLTextAreaElement | null;
      ta?.select();
      document.execCommand("copy");
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: "rgba(10,20,15,0.45)" }} onClick={onClose}>
      <div
        role="dialog"
        aria-modal
        aria-labelledby="ai-prompt-title"
        className="w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-2xl p-6"
        style={{ background: "#fff" }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3 mb-3">
          <div className="flex-1">
            <h2 id="ai-prompt-title" className="text-lg font-bold">Prompt soạn bằng AI</h2>
            <p className="text-sm mt-0.5" style={{ color: MUTED }}>
              Dùng được với ChatGPT, Claude, Gemini… AI điền đủ 5 cột, bạn chỉ cần có list từ.
              {part ? ` Prompt đã gắn ngữ cảnh Part ${part} theo bộ này.` : ""}
            </p>
          </div>
          <button onClick={onClose} aria-label="Đóng" className="hq-b">Đóng</button>
        </div>

        <ol className="list-decimal pl-5 mb-4 space-y-1 text-sm">
          <li>Bấm <b>Sao chép prompt</b>, dán vào khung chat AI. Thay dòng cuối <b>[dán list từ vựng vào đây]</b> bằng list từ, mỗi dòng một từ.</li>
          <li>AI trả về một khối code. Bấm nút <b>Copy</b> của khối code đó.</li>
          <li>Quay lại đây, bấm vào ô <b>Từ</b> ở dòng muốn bắt đầu (ô trống thì là dòng 1), bấm <b>Ctrl+V</b>. Hệ thống tự chia vào 5 ô.</li>
          <li>Xem bảng soát: AI vẫn có thể sai, sửa những dòng bị báo lỗi trước khi đăng.</li>
        </ol>

        <textarea
          id="ai-prompt"
          readOnly
          value={prompt}
          onFocus={(e) => e.currentTarget.select()}
          className="w-full rounded-lg p-3 text-[13px] leading-relaxed font-mono"
          style={{ height: 330, border: "1px solid #d5ddd9", background: "#f6f8f7", resize: "vertical" }}
        />

        <div className="flex justify-end gap-2 mt-3">
          <button onClick={copy} className="hq-bp">{copied ? "Đã sao chép ✓" : "Sao chép prompt"}</button>
        </div>
      </div>
    </div>
  );
}

function ReturnDialog({ busy, onClose, onSend }: { busy: boolean; onClose: () => void; onSend: (note: string) => void }) {
  const [note, setNote] = useState("");
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: "rgba(10,20,15,0.45)" }} onClick={onClose}>
      <div role="dialog" aria-modal aria-label="Trả lại bộ" className="w-full max-w-md rounded-2xl p-6" style={{ background: "#fff" }} onClick={(e) => e.stopPropagation()}>
        <h2 className="text-lg font-bold mb-1">Trả lại cho người gửi</h2>
        <p className="text-sm mb-3" style={{ color: MUTED }}>Ghi rõ cần sửa gì. Người gửi nhận được thông báo và thấy ghi chú này trong trang soạn.</p>
        <textarea
          autoFocus
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={1000}
          rows={5}
          placeholder="vd. Dòng 12–15 thiếu IPA; câu ví dụ dòng 20 chưa đúng ngữ cảnh công sở."
          className="hq-in"
        />
        <div className="flex justify-end gap-2 mt-4">
          <button onClick={onClose} className="hq-b">Huỷ</button>
          <button disabled={busy || !note.trim()} onClick={() => onSend(note.trim())} className="hq-bp">
            {busy ? "Đang gửi…" : "Trả lại"}
          </button>
        </div>
      </div>
    </div>
  );
}

function PublishDialog({
  words, canPublish, errors, warnings, busy, onClose, onPublish,
}: {
  words: number;
  canPublish: boolean;
  errors: number;
  warnings: number;
  busy: boolean;
  onClose: () => void;
  onPublish: (b: { mode: "now" | "later"; publishAt?: string; push: boolean }) => void;
}) {
  const [mode, setMode] = useState<"now" | "later">("now");
  const [at, setAt] = useState(() => {
    const d = new Date(Date.now() + 24 * 3600_000);
    d.setHours(19, 0, 0, 0);
    return localInput(d);
  });
  const [push, setPush] = useState(true);
  const [openedAt] = useState(() => Date.now());
  const later = mode === "later";
  const atDate = new Date(at);
  // Server kiểm lại giờ thật; ở đây chỉ chặn giờ đã qua so với lúc mở hộp thoại.
  const badTime = later && !(atDate.getTime() > openedAt);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: "rgba(10,20,15,0.45)" }} onClick={onClose}>
      <div role="dialog" aria-modal aria-label="Đăng bộ" className="w-full max-w-md rounded-2xl p-6" style={{ background: "#fff" }} onClick={(e) => e.stopPropagation()}>
        <h2 className="text-lg font-bold mb-1">Đăng bộ lên thư viện</h2>
        <p className="text-sm mb-4" style={{ color: MUTED }}>
          {words} từ · HV Khoá 0 trở lên thêm được vào sổ.
          {warnings > 0 && ` Còn ${warnings} cảnh báo (vẫn đăng được).`}
        </p>
        {!canPublish && (
          <p className="text-sm mb-4 rounded-lg px-3 py-2" style={{ background: "#fde8e6", color: "#7a1d15" }}>
            {words === 0 ? "Bộ chưa có từ nào." : `Còn ${errors} lỗi trong bảng. Sửa xong mới đăng được.`}
          </p>
        )}
        <fieldset className="space-y-2 mb-4">
          <label className="flex items-center gap-2 text-sm">
            <input type="radio" checked={!later} onChange={() => setMode("now")} /> Đăng ngay
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="radio" checked={later} onChange={() => setMode("later")} /> Hẹn giờ
          </label>
          {later && (
            <input type="datetime-local" value={at} onChange={(e) => setAt(e.target.value)} className="hq-in" />
          )}
        </fieldset>
        <label className="flex items-start gap-2 text-sm mb-5">
          <input type="checkbox" checked={push} onChange={(e) => setPush(e.target.checked)} className="mt-1" />
          <span>
            Gửi thông báo “Bộ mới” cho HV Khoá 0 trở lên
            {later && push && (
              <span className="block text-xs mt-0.5" style={{ color: MUTED }}>
                Bộ hẹn giờ: thông báo đi ở lượt gửi hằng ngày (20:00) đầu tiên sau giờ đăng.
              </span>
            )}
          </span>
        </label>
        <div className="flex justify-end gap-2">
          <button onClick={onClose} className="hq-b">Huỷ</button>
          <button
            disabled={busy || !canPublish || badTime}
            onClick={() => onPublish({ mode, push, ...(later ? { publishAt: atDate.toISOString() } : {}) })}
            className="hq-bp"
          >
            {busy ? "Đang đăng…" : later ? "Hẹn đăng" : "Đăng ngay"}
          </button>
        </div>
      </div>
    </div>
  );
}
