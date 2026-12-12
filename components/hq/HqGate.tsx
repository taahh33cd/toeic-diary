"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { signOutAll } from "@/hooks/firebase/useFirebaseAuthBridge";

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex items-center justify-center p-4" style={{ background: "#f6f8f7", color: "#16201b" }}>
      <div className="w-full max-w-sm rounded-2xl p-6" style={{ background: "#fff", border: "1px solid #dfe6e2" }}>
        <div className="w-9 h-9 rounded-lg flex items-center justify-center text-white font-bold text-sm mb-4" style={{ background: "#0f7a4f" }}>
          HQ
        </div>
        {children}
      </div>
    </div>
  );
}

function useSignOut() {
  const router = useRouter();
  return async () => {
    await signOutAll();
    router.push("/auth/login");
  };
}

/** Tài khoản bị khoá hoặc chưa được cấp quyền. */
export function HqBlocked({ message }: { message: string }) {
  const signOut = useSignOut();
  return (
    <Shell>
      <h1 className="text-lg font-bold mb-1">Không vào được web admin</h1>
      <p className="text-sm mb-5" style={{ color: "#5b6b63" }}>{message}. Liên hệ admin tổng nếu cần mở lại.</p>
      <button onClick={signOut} className="w-full rounded-lg py-2.5 text-sm font-semibold" style={{ border: "1px solid #cfd8d4" }}>
        Đăng xuất
      </button>
    </Shell>
  );
}

/** Sub-admin đăng nhập bằng mật khẩu tạm: bắt đổi trước khi dùng. */
export function HqChangePassword({ name }: { name: string }) {
  const router = useRouter();
  const signOut = useSignOut();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (password.length < 8) return setError("Mật khẩu cần ít nhất 8 ký tự");
    if (password !== confirm) return setError("Hai lần nhập không khớp");
    setBusy(true);
    const r = await fetch("/api/hq/me/password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password, confirm }),
    });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) return setError(j.error ?? "Không đổi được mật khẩu");
    router.refresh();
  }

  const input = "w-full rounded-lg px-3 py-2.5 text-[15px] outline-none focus:ring-2 focus:ring-[#0f7a4f]";
  return (
    <Shell>
      <h1 className="text-lg font-bold mb-1">Chào {name}, đặt mật khẩu mới</h1>
      <p className="text-sm mb-4" style={{ color: "#5b6b63" }}>
        Bạn đang dùng mật khẩu tạm do admin tổng cấp. Đặt mật khẩu của riêng bạn để bắt đầu.
      </p>
      <form onSubmit={submit} className="space-y-3">
        <label className="block text-sm font-semibold">
          Mật khẩu mới
          <input
            type={show ? "text" : "password"}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={`${input} mt-1`}
            style={{ border: "1px solid #d5ddd9" }}
          />
        </label>
        <label className="block text-sm font-semibold">
          Nhập lại
          <input
            type={show ? "text" : "password"}
            autoComplete="new-password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            className={`${input} mt-1`}
            style={{ border: "1px solid #d5ddd9" }}
          />
        </label>
        <label className="flex items-center gap-2 text-sm" style={{ color: "#5b6b63" }}>
          <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} /> Hiện mật khẩu
        </label>
        {error && <p role="alert" className="text-sm" style={{ color: "#a3261c" }}>{error}</p>}
        <button disabled={busy} className="w-full rounded-lg py-2.5 text-sm font-semibold text-white disabled:opacity-60" style={{ background: "#0f7a4f" }}>
          {busy ? "Đang lưu…" : "Lưu mật khẩu"}
        </button>
      </form>
      <button onClick={signOut} className="w-full mt-3 text-sm underline" style={{ color: "#5b6b63" }}>Đăng xuất</button>
    </Shell>
  );
}
