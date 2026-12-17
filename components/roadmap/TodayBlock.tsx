"use client";

import { IntentLink as Link } from "@/components/shared/IntentLink";
import { useCallback, useEffect, useState } from "react";

/**
 * Khối "Lộ trình hôm nay" — dùng trong cột Nhiệm vụ của Sổ từ vựng (/journal/vocab).
 *
 * Tự im lặng biến mất khi học viên chưa có lộ trình hoặc chưa được mở quyền:
 * trang Nhiệm vụ là trang quen thuộc của học viên nội bộ, không được mọc thêm
 * một khối trống chỉ để quảng cáo tính năng.
 *
 * Gọi /api/roadmap/today, mà route đó tự chạy đối chiếu bằng chứng + dồn ngày
 * trước khi trả về — nên mở trang Nhiệm vụ cũng đủ làm lịch đúng.
 */

type Task = {
  id: string;
  title: string;
  href: string;
  estMinutes: number;
  priority: string;
  status: string;
  rolledFrom: string | null;
};

/** Bắn sự kiện này sau khi đổi trạng thái một việc để các nơi khác tải lại. */
const ROADMAP_CHANGED = "roadmap:changed";

export type RoadmapToday = Response;
type Response =
  | { state: "closed" | "no_plan"; tasks: [] }
  | { state: "rest_day"; tasks: [] }
  | { state: "ok"; date: string; tasks: Task[] };

/**
 * Bộ nhớ tạm ở cấp module, sống 30 giây.
 *
 * `/api/roadmap/today` không chỉ đọc: nó chạy đối chiếu bằng chứng và dồn ngày,
 * tức là có GHI xuống DB. Mà khối này dễ bị gắn kết lại nhiều lần trong một lần
 * mở trang — React StrictMode gọi effect hai lượt khi dev, trang Nhiệm vụ lại
 * đổi nhánh render khi BTVN tải xong. Không chặn thì một lần mở trang thành cả
 * chục lượt ghi.
 */
let cache: { at: number; data: Response } | null = null;
let inflight: Promise<Response | null> | null = null;
const CACHE_MS = 30_000;

/**
 * Bản lưu trên máy của lần tải gần nhất trong NGÀY HÔM NAY, theo user. Khối vẽ
 * ngay bằng bản này rồi thay bằng bản mới — không thì nó hiện muộn ~0.5–1s và
 * đẩy cả cột BTVN bên dưới xuống. Chỉ dùng để hiển thị; việc ghi vẫn qua API.
 */
const LS_KEY = "roadmap-today-v1";
const dayKey = () => new Date().toDateString();

function lsUid(): string | null {
  try {
    return (JSON.parse(localStorage.getItem("profile-cache-v1") ?? "null") as { uid?: string } | null)?.uid ?? null;
  } catch {
    return null;
  }
}

function readLocal(): Response | null {
  try {
    const c = JSON.parse(localStorage.getItem(LS_KEY) ?? "null") as { uid: string | null; day: string; data: Response } | null;
    return c && c.day === dayKey() && c.uid === lsUid() ? c.data : null;
  } catch {
    return null;
  }
}

function writeLocal(data: Response) {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify({ uid: lsUid(), day: dayKey(), data }));
  } catch {
    /* private mode */
  }
}

/** Gọi sớm (lúc trang vừa mở, chưa có hồ sơ) để khối không phải chờ tới lượt. */
export function prefetchRoadmapToday() {
  void fetchToday(false);
}

async function fetchToday(force: boolean): Promise<Response | null> {
  if (!force && cache && Date.now() - cache.at < CACHE_MS) return cache.data;
  if (!force && inflight) return inflight;

  inflight = (async () => {
    try {
      const res = await fetch("/api/roadmap/today");
      if (!res.ok) return null;
      const data = (await res.json()) as Response;
      cache = { at: Date.now(), data };
      writeLocal(data);
      return data;
    } catch {
      // Mất mạng thì khối này không hiện — không chặn phần BTVN phía dưới.
      return null;
    } finally {
      inflight = null;
    }
  })();
  return inflight;
}

/**
 * Dữ liệu lộ trình hôm nay (dùng chung bộ nhớ tạm với khối, không gọi API thêm).
 * undefined = đang tải, null = lỗi mạng.
 */
export function useRoadmapToday(enabled = true): RoadmapToday | null | undefined {
  const [data, setData] = useState<Response | null | undefined>(cache?.data);
  useEffect(() => {
    if (!enabled) return;
    let huy = false;
    fetchToday(false).then((d) => !huy && setData(d));
    const lai = () => fetchToday(false).then((d) => !huy && setData(d));
    window.addEventListener(ROADMAP_CHANGED, lai);
    return () => {
      huy = true;
      window.removeEventListener(ROADMAP_CHANGED, lai);
    };
  }, [enabled]);
  return enabled ? data : null;
}

/** Số việc lộ trình hôm nay còn lại / tổng (0/0 khi không có lộ trình). */
export function roadmapLeft(d: RoadmapToday | null | undefined): { left: number; total: number } {
  if (!d || d.state !== "ok") return { left: 0, total: 0 };
  return { left: d.tasks.filter((t) => t.status !== "done" && t.status !== "skipped").length, total: d.tasks.length };
}

/**
 * Khối có hiện gì không. null = đang tải. Trang Sổ từ vựng dùng để ẩn cả cột
 * Nhiệm vụ với học viên chưa có mã, chưa có lộ trình và chưa có Gói Tự luyện.
 */
export function useRoadmapTodayVisible(enabled = true): boolean | null {
  const data = useRoadmapToday(enabled);
  if (!enabled) return false;
  if (data === undefined) return null;
  return !!data && data.state !== "closed" && data.state !== "no_plan";
}

export function RoadmapTodayBlock({ invite = false }: { invite?: boolean }) {
  const [data, setData] = useState<Response | null>(cache?.data ?? null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const load = useCallback(async (force = false) => {
    const next = await fetchToday(force);
    if (next) setData(next);
  }, []);

  useEffect(() => {
    // Khối chỉ vẽ ở client (sau khung chờ hồ sơ) nên đọc localStorage ở đây
    // không lệch hydrate; đặt trong effect cho chắc.
    if (!cache) {
      const local = readLocal();
      if (local) setData(local);
    }
    void load();
  }, [load]);

  async function skip(id: string) {
    setBusyId(id);
    try {
      await fetch(`/api/roadmap/tasks/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "skip" }),
      });
      await load(true);
      window.dispatchEvent(new Event(ROADMAP_CHANGED));
    } finally {
      setBusyId(null);
    }
  }

  if (!data || data.state === "closed") return null;

  // Học viên tự học chưa có lộ trình: mời tạo thay vì để tab Nhiệm vụ trống.
  if (data.state === "no_plan") {
    if (!invite) return null;
    return (
      <section className="rounded-2xl p-4 mb-4 flex flex-col gap-2.5" style={{ background: "var(--bg-elevated)", border: "1.5px dashed #C4622D" }}>
        <p className="text-lg font-bold" style={{ fontFamily: "var(--font-hand)", color: "#8A3B12" }}>Chưa biết hôm nay học gì?</p>
        <p className="text-sm leading-relaxed" style={{ color: "var(--text-primary)" }}>
          Trả lời vài câu (điểm hiện tại, mục tiêu, ngày thi, giờ rảnh). Mỗi ngày bạn sẽ có 3–4 việc vừa sức ở đây.
        </p>
        <Link href="/roadmap/start" className="rounded-xl font-extrabold flex items-center justify-center" style={{ minHeight: 48, background: "#C4622D", color: "#fff" }}>
          Tạo lộ trình · 2 phút
        </Link>
      </section>
    );
  }

  const done = data.tasks.filter((t) => t.status === "done" || t.status === "skipped").length;

  return (
    <section className="rounded-2xl mb-4 overflow-hidden" style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)" }}>
      <div className="flex items-baseline gap-2 px-4 pt-3 pb-1">
        <h3 className="flex-1 text-[11px] font-extrabold tracking-wider uppercase" style={{ color: "var(--text-secondary)" }}>
          Lộ trình hôm nay{data.state === "ok" ? ` · ${done}/${data.tasks.length}` : ""}
        </h3>
        <Link href="/roadmap" className="text-xs font-bold" style={{ color: "#8A3B12" }}>
          Xem cả tuần ›
        </Link>
      </div>
      {data.state === "rest_day" ? (
        <p className="px-4 pb-3 text-sm" style={{ color: "var(--text-muted)" }}>
          Hôm nay lộ trình không giao việc — ngày nghỉ là một phần của kế hoạch.
        </p>
      ) : (
        <ul>
          {data.tasks.map((t, i) => {
            const finished = t.status === "done";
            const skipped = t.status === "skipped";
            return (
              <li
                key={t.id}
                className="flex items-center gap-3 px-4 py-2.5"
                style={{ borderTop: i ? "1px solid var(--border)" : undefined, opacity: finished || skipped ? 0.6 : 1, minHeight: 52 }}
              >
                <span
                  aria-hidden
                  className="shrink-0 flex items-center justify-center rounded-md text-xs font-black"
                  style={{
                    width: 22,
                    height: 22,
                    border: `2px solid ${finished ? "var(--accent-green)" : skipped ? "var(--border)" : "#C4622D"}`,
                    background: finished ? "var(--accent-green)" : "transparent",
                    color: finished ? "#fff" : "var(--text-muted)",
                  }}
                >
                  {finished ? "✓" : skipped ? "–" : t.priority === "bonus" ? "+" : ""}
                </span>
                <Link href={t.href} className="flex-1 min-w-0">
                  <span className="block font-bold text-[15px]" style={{ color: "var(--text-primary)", textDecoration: finished || skipped ? "line-through" : "none" }}>
                    {t.title}
                  </span>
                  <span className="block text-xs" style={{ color: "var(--text-muted)" }}>
                    {t.priority === "bonus" ? "Thêm · " : ""}
                    {t.estMinutes}′
                    {t.rolledFrom && !finished && <span style={{ color: "#B07D3A" }}> · dồn từ {formatShort(t.rolledFrom)}</span>}
                  </span>
                </Link>
                {!finished && !skipped && (
                  <button
                    type="button"
                    onClick={() => skip(t.id)}
                    disabled={busyId === t.id}
                    className="shrink-0 text-xs underline px-1"
                    style={{ color: "var(--text-muted)", minHeight: 40 }}
                    title="Đánh dấu bỏ qua — không tính là đã hoàn thành"
                  >
                    bỏ qua
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function formatShort(dateKey: string): string {
  const [, m, d] = dateKey.split("-");
  return `${d}/${m}`;
}
