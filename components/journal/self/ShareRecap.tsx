"use client";

import { useState } from "react";

/**
 * Chia sẻ ảnh tổng kết tuần: điện thoại có Web Share (kèm tệp) thì mở bảng chia
 * sẻ của máy; không thì tải ảnh về để tự đăng.
 */
export function ShareRecap({ week, weekNo }: { week: string; weekNo: number }) {
  const src = `/journal/recap/image?week=${week}`;
  const fileName = `toeic-diary-tuan-${weekNo}.png`;
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");

  async function share() {
    setBusy(true);
    setMsg("");
    try {
      const blob = await (await fetch(src)).blob();
      const file = new File([blob], fileName, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: `Tuần ${weekNo} của tôi trên TOEIC Diary`, text: "Nhật ký luyện thi TOEIC của mình tuần này" });
      } else {
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = fileName;
        a.click();
        URL.revokeObjectURL(a.href);
        setMsg("Đã tải ảnh về máy.");
      }
    } catch (e) {
      if ((e as Error)?.name !== "AbortError") setMsg("Chưa tạo được ảnh, thử lại sau nhé.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" onClick={share} disabled={busy} className="paper-btn paper-btn--primary" style={{ borderRadius: 10, minHeight: 44 }}>
        {busy ? "Đang tạo ảnh…" : "Chia sẻ ảnh"}
      </button>
      <a href={src} download={fileName} className="paper-btn" style={{ borderRadius: 10, minHeight: 44 }}>Tải ảnh</a>
      {msg && <span className="text-xs" role="status" style={{ color: "var(--text-secondary)" }}>{msg}</span>}
    </div>
  );
}
