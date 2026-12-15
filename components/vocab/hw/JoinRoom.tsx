"use client";

/**
 * Vào phòng ôn tập bằng mã 5 số (quét QR trên máy chiếu → /on/<mã>).
 * Chưa đăng nhập thì đưa sang trang đăng nhập rồi quay lại đúng mã.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

export default function JoinRoom({ initialCode }: { initialCode?: string }) {
  const router = useRouter();
  const [code, setCode] = useState((initialCode ?? "").replace(/\D/g, "").slice(0, 5));
  const [loi, setLoi] = useState<string | null>(null);
  const [dang, setDang] = useState(false);
  const daThu = useRef(false);

  const vao = useCallback(
    async (c: string) => {
      if (c.length !== 5) {
        setLoi("Mã phòng gồm 5 chữ số");
        return;
      }
      setDang(true);
      setLoi(null);
      try {
        const r = await fetch(`/api/vocab/review-runs/join?code=${c}`, { cache: "no-store" });
        if (r.status === 401) {
          router.push(`/auth/login?next=${encodeURIComponent(`/on/${c}`)}`);
          return;
        }
        const d = (await r.json().catch(() => ({}))) as { path?: string; error?: string };
        if (!r.ok || !d.path) throw new Error(d.error ?? "Không vào được phòng");
        router.push(d.path);
      } catch (e) {
        setLoi(e instanceof Error ? e.message : "Không vào được phòng");
        setDang(false);
      }
    },
    [router],
  );

  // Quét QR (đã có mã trong đường dẫn) → vào luôn
  useEffect(() => {
    if (daThu.current || !initialCode) return;
    daThu.current = true;
    const t = setTimeout(() => void vao(initialCode.replace(/\D/g, "").slice(0, 5)), 0);
    return () => clearTimeout(t);
  }, [initialCode, vao]);

  return (
    <main className="min-h-screen flex items-center justify-center px-4" style={{ background: "#241A13", color: "#FBF4EA" }}>
      <form
        className="w-full flex flex-col items-center gap-5 text-center"
        style={{ maxWidth: 380 }}
        onSubmit={(e) => {
          e.preventDefault();
          void vao(code);
        }}
      >
        <p className="text-sm font-bold uppercase tracking-wider" style={{ color: "#F0A36B" }}>
          TOEIC Diary · Ôn tập trên lớp
        </p>
        <h1 className="text-3xl font-extrabold">Nhập mã phòng</h1>
        <label htmlFor="ma-phong" className="sr-only">
          Mã phòng 5 chữ số
        </label>
        <input
          id="ma-phong"
          inputMode="numeric"
          autoComplete="off"
          autoFocus={!initialCode}
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 5))}
          placeholder="• • • • •"
          className="w-full text-center text-5xl font-extrabold tracking-[.3em] outline-none py-4"
          style={{ borderRadius: 24, background: "#FBF6EE", color: "#2B2118", border: "3px solid #F0A36B" }}
        />
        {loi && (
          <p className="text-sm font-semibold" style={{ color: "#FCA5A5" }} role="alert">
            {loi}
          </p>
        )}
        <button
          type="submit"
          disabled={dang || code.length !== 5}
          className="w-full text-xl font-extrabold py-4 disabled:opacity-50"
          style={{ borderRadius: 999, background: "linear-gradient(135deg,#34C38F,#22A06B)", color: "#fff", boxShadow: "0 5px 0 #15784F" }}
        >
          {dang ? "Đang vào…" : "Vào phòng"}
        </button>
        <p className="text-xs" style={{ color: "#C9B49C" }}>
          Mã hiện trên màn hình của thầy. Cần đăng nhập bằng mã học viên.
        </p>
      </form>
    </main>
  );
}
