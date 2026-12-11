"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface Stats {
  tongQuan: { tong: number; daThuoc: number; denHan: number; dangHoc: number };
  theoBo: { id: string; title: string; tong: number; daOn: number; thuoc: number; phanTram: number }[];
  chuoiNgay: number;
  hoatDong: { ngay: string; soLan: number }[];
}

const MAU = ["var(--bg-secondary)", "#F0C9A6", "#D9773F", "#8E3F14"];

function O({ so, nhan, mau }: { so: number; nhan: string; mau?: string }) {
  return (
    <div className="rounded-xl py-2.5 px-1 text-center" style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)" }}>
      <p className="text-xl font-extrabold" style={{ color: mau ?? "var(--text-primary)" }}>{so}</p>
      <p className="text-[11px]" style={{ color: "var(--text-muted)" }}>{nhan}</p>
    </div>
  );
}

/**
 * Khu "Tiến độ" cuối trang Ôn tập (gộp từ trang Tiến độ cũ): số từ theo
 * trạng thái, lịch ôn 12 tuần, % thuộc theo từng bộ thẻ.
 */
export default function ProgressSection() {
  const [s, setS] = useState<Stats | null>(null);
  const [loi, setLoi] = useState(false);

  useEffect(() => {
    fetch("/api/flashcards/stats", { cache: "no-store" })
      .then(async (r) => {
        if (!r.ok) throw new Error();
        setS((await r.json()) as Stats);
      })
      .catch(() => setLoi(true));
  }, []);

  // Đến từ link /journal/vocab/stats (#tien-do): cuộn tới sau khi có dữ liệu
  useEffect(() => {
    if (s && window.location.hash === "#tien-do") document.getElementById("tien-do")?.scrollIntoView();
  }, [s]);

  if (loi) return null;
  if (!s) return <div id="tien-do" className="h-64 rounded-2xl animate-pulse" style={{ background: "var(--border)" }} />;

  const max = Math.max(1, ...s.hoatDong.map((d) => d.soLan));
  const muc = (n: number) => (n === 0 ? 0 : n <= max / 3 ? 1 : n <= (2 * max) / 3 ? 2 : 3);
  const soNgay = s.hoatDong.filter((d) => d.soLan > 0).length;
  // Lưới 7 hàng (thứ) × N cột (tuần), đọc theo cột
  const cot = Math.ceil(s.hoatDong.length / 7);

  return (
    <section id="tien-do" aria-label="Tiến độ" className="flex flex-col gap-3 scroll-mt-20">
      <p className="text-xs font-extrabold uppercase tracking-wider" style={{ color: "var(--text-muted)" }}>Tiến độ</p>
      <div className="grid grid-cols-4 gap-2">
        <O so={s.tongQuan.tong} nhan="tổng từ" />
        <O so={s.tongQuan.daThuoc} nhan="đã thuộc" mau="var(--accent-green)" />
        <O so={s.tongQuan.dangHoc - s.tongQuan.denHan} nhan="đang học" mau="#2F5D80" />
        <O so={s.tongQuan.denHan} nhan="đến hạn" mau="#8E3F14" />
      </div>

      <div className="rounded-2xl p-4 flex flex-col gap-2.5" style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)" }}>
        <p className="font-extrabold text-sm">Lịch ôn 12 tuần</p>
        <div className="grid gap-1" style={{ gridTemplateColumns: `repeat(${cot}, minmax(0, 1fr))`, gridTemplateRows: "repeat(7, auto)", gridAutoFlow: "column" }}>
          {s.hoatDong.map((d) => (
            <span
              key={d.ngay}
              title={`${d.ngay}: ${d.soLan > 0 ? `${d.soLan} lượt` : "không ôn"}`}
              className="rounded-[3px]"
              style={{ aspectRatio: "1", background: MAU[muc(d.soLan)] }}
            />
          ))}
        </div>
        <div className="flex items-center gap-1.5 text-xs" style={{ color: "var(--text-muted)" }}>
          <span>Ít</span>
          {MAU.map((m) => (
            <span key={m} className="w-3 h-3 rounded-[3px]" style={{ background: m }} />
          ))}
          <span>Nhiều</span>
          <span className="ml-auto font-bold" style={{ color: "var(--text-primary)" }}>
            {soNgay} ngày có ôn{s.chuoiNgay > 0 ? ` · chuỗi ${s.chuoiNgay}` : ""}
          </span>
        </div>
      </div>

      {s.theoBo.length > 0 && (
        <div className="rounded-2xl p-4 flex flex-col gap-3" style={{ background: "var(--bg-elevated)", border: "1px solid var(--border)" }}>
          <p className="font-extrabold text-sm">Theo bộ thẻ</p>
          {s.theoBo.map((b) => {
            const pct = Math.round((b.thuoc / Math.max(1, b.tong)) * 100);
            return (
              <Link key={b.id} href={`/journal/vocab/decks/${b.id}`} className="flex flex-col gap-1" style={{ color: "var(--text-primary)" }}>
                <span className="flex gap-2 text-sm">
                  <span className="flex-1 font-semibold truncate">{b.title}</span>
                  <span className="font-extrabold shrink-0">{pct}%</span>
                </span>
                <span className="h-2 rounded-full overflow-hidden block" style={{ background: "var(--border)" }}>
                  <span className="block h-full" style={{ width: `${pct}%`, background: "var(--accent-green)" }} />
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
