"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { HqMemberRow } from "@/app/api/hq/members/route";
import type { HqAuditRow } from "@/app/api/hq/audit/route";
import { HQ_PERMS, type HqPerm } from "@/lib/hq/perms";

const GREEN = "#0f7a4f";
const MUTED = "#5b6b63";
const RED = "#a3261c";

const fmt = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("vi-VN", { day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit" }) : "Chưa có";

const PERM_SHORT: Record<HqPerm, string> = {
  review: "Duyệt bộ",
  overview: "Tổng quan",
  revenue: "Doanh thu",
  students: "HV sắp bỏ cuộc",
};

const ACTION: Record<string, string> = {
  "deck.create": "tạo bộ",
  "deck.edit": "sửa bộ",
  "deck.delete": "xoá bộ",
  "deck.submit": "gửi duyệt",
  "deck.approve": "duyệt & đăng",
  "deck.return": "trả lại",
  "deck.update_live": "cập nhật bản đăng",
  "deck.unpublish": "gỡ khỏi thư viện",
  "member.create": "tạo tài khoản",
  "member.perms": "đổi quyền của",
  "member.lock": "khoá tài khoản",
  "member.unlock": "mở khoá tài khoản",
  "member.reset_password": "cấp mật khẩu tạm mới cho",
  "member.rename": "đổi tên",
  "self.password": "đổi mật khẩu của mình",
};

type Creds = { email: string; password: string; name: string; isNew: boolean };

export function Members() {
  const [members, setMembers] = useState<HqMemberRow[] | null>(null);
  const [error, setError] = useState("");
  const [adding, setAdding] = useState(false);
  const [creds, setCreds] = useState<Creds | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [logUser, setLogUser] = useState<string>("");
  const [logKey, setLogKey] = useState(0);

  const load = useCallback(() => {
    fetch("/api/hq/members")
      .then(async (r) => {
        const j = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(j.error ?? `Không tải được danh sách (lỗi ${r.status})`);
        setMembers(j.members);
        setError("");
      })
      .catch((e) => setError(e.message));
  }, []);

  useEffect(load, [load]);

  async function patch(m: HqMemberRow, body: { perms?: string[]; disabled?: boolean }) {
    setBusyId(m.userId);
    const r = await fetch(`/api/hq/members/${m.userId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const j = await r.json().catch(() => ({}));
    setBusyId(null);
    if (!r.ok) return setError(j.error ?? "Không lưu được");
    setMembers((ms) => ms?.map((x) => (x.userId === m.userId ? { ...x, ...body } : x)) ?? ms);
    setLogKey((k) => k + 1);
  }

  async function togglePerm(m: HqMemberRow, p: HqPerm) {
    const perms = m.perms.includes(p) ? m.perms.filter((x) => x !== p) : [...m.perms, p];
    await patch(m, { perms });
  }

  async function lock(m: HqMemberRow) {
    const khoa = !m.disabled;
    if (khoa && !confirm(`Khoá ${m.name}? Tài khoản bị đăng xuất khỏi mọi thiết bị và không đăng nhập được nữa. Các bộ đã soạn vẫn giữ nguyên.`)) return;
    await patch(m, { disabled: khoa });
  }

  async function resetPassword(m: HqMemberRow) {
    if (!confirm(`Cấp mật khẩu tạm mới cho ${m.name}? Mật khẩu cũ hết dùng được và tài khoản bị đăng xuất khỏi mọi thiết bị.`)) return;
    setBusyId(m.userId);
    const r = await fetch(`/api/hq/members/${m.userId}/reset-password`, { method: "POST" });
    const j = await r.json().catch(() => ({}));
    setBusyId(null);
    if (!r.ok) return setError(j.error ?? "Không đặt lại được");
    setCreds({ email: j.email, password: j.password, name: m.name, isNew: false });
    setMembers((ms) => ms?.map((x) => (x.userId === m.userId ? { ...x, mustChangePassword: true } : x)) ?? ms);
    setLogKey((k) => k + 1);
  }

  return (
    <div className="p-5 md:p-8 max-w-[1100px] mx-auto">
      <div className="flex items-start gap-4 flex-wrap mb-6">
        <div>
          <h1 className="text-2xl font-bold">Thành viên</h1>
          <p className="text-sm mt-1" style={{ color: MUTED }}>
            Sub-admin soạn được mọi bộ và gửi duyệt. Quyền khác chỉ có khi bạn bật cho từng người.
          </p>
        </div>
        <button onClick={() => setAdding(true)} className="ml-auto px-4 py-2.5 rounded-lg text-sm font-semibold text-white" style={{ background: GREEN }}>
          + Thêm sub-admin
        </button>
      </div>

      {error && (
        <p role="alert" className="text-sm mb-3 rounded-lg px-4 py-2.5" style={{ background: "#fde8e6", color: "#7a1d15" }}>
          {error}
        </p>
      )}
      {!members && !error && <p className="text-sm" style={{ color: MUTED }}>Đang tải…</p>}
      {members && members.length === 0 && (
        <div className="rounded-xl p-10 text-center text-sm" style={{ background: "#fff", border: "1px dashed #cfd8d4", color: MUTED }}>
          Chưa có sub-admin nào. Bấm “+ Thêm sub-admin” để tạo tài khoản đầu tiên.
        </div>
      )}

      <div className="grid gap-3">
        {members?.map((m) => (
          <section
            key={m.userId}
            className="rounded-xl p-4 md:p-5"
            style={{ background: "#fff", border: "1px solid #dfe6e2", opacity: busyId === m.userId ? 0.6 : 1 }}
            aria-label={m.name}
          >
            <div className="flex items-start gap-3 flex-wrap">
              <div className="flex-1 min-w-[220px]">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="font-semibold text-[15px]">{m.name}</h2>
                  {m.isAdmin && <Tag bg="#eef2f0" fg="#3d4642">Tài khoản admin</Tag>}
                  {m.disabled && <Tag bg="#fde8e6" fg="#7a1d15">Đã khoá</Tag>}
                  {!m.disabled && !m.isAdmin && m.mustChangePassword && <Tag bg="#fff4d1" fg="#5c4300">Chưa đổi mật khẩu tạm</Tag>}
                </div>
                <p className="text-sm" style={{ color: MUTED }}>{m.email}</p>
              </div>
              <div className="flex gap-2 flex-wrap">
                <button
                  onClick={() => {
                    setLogUser(m.userId);
                    document.getElementById("hq-log")?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className="hq-b"
                >
                  Nhật ký
                </button>
                {!m.isAdmin && !m.disabled && (
                  <button onClick={() => resetPassword(m)} disabled={busyId === m.userId} className="hq-b">Cấp mật khẩu tạm</button>
                )}
                <button onClick={() => lock(m)} disabled={busyId === m.userId} className="hq-b" style={m.disabled ? undefined : { color: RED }}>
                  {m.disabled ? "Mở khoá" : "Khoá"}
                </button>
              </div>
            </div>

            {!m.isAdmin && (
              <>
                <dl className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mt-4 text-sm">
                  <Stat label="Bộ đã tạo" value={m.stats.created} />
                  <Stat label="Lần gửi duyệt" value={m.stats.submitted} />
                  <Stat label="Được duyệt" value={m.stats.approved} />
                  <Stat label="Bị trả lại" value={m.stats.returned} />
                  <Stat label="Đăng nhập cuối" value={fmt(m.lastSignIn)} small />
                  <Stat label="Thao tác cuối" value={fmt(m.lastAction)} small />
                </dl>

                <fieldset className="mt-4 pt-3" style={{ borderTop: "1px solid #eef2f0" }} disabled={m.disabled || busyId === m.userId}>
                  <legend className="sr-only">Quyền của {m.name}</legend>
                  <p className="text-xs font-semibold mb-2" style={{ color: "#3d4642" }}>
                    Quyền thêm <span className="font-normal" style={{ color: MUTED }}>· soạn và gửi duyệt thì luôn có · bật/tắt là lưu ngay</span>
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {HQ_PERMS.map((p) => {
                      const on = m.perms.includes(p.key);
                      return (
                        <label
                          key={p.key}
                          title={p.hint}
                          className="flex items-center gap-2 text-[13px] font-medium rounded-full pl-2.5 pr-3 py-1.5 cursor-pointer"
                          style={on ? { background: "#e3f3ea", color: "#0b4f33", border: `1px solid ${GREEN}` } : { background: "#fff", border: "1px solid #cfd8d4" }}
                        >
                          <input type="checkbox" checked={on} onChange={() => togglePerm(m, p.key)} className="accent-[#0f7a4f]" />
                          {PERM_SHORT[p.key]}
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
              </>
            )}
            {m.isAdmin && (
              <p className="text-xs mt-3" style={{ color: MUTED }}>
                Tài khoản admin cũ. Khi mở khoá, tài khoản này lại có toàn quyền như admin tổng.
              </p>
            )}
          </section>
        ))}
      </div>

      <AuditLog key={`${logUser}-${logKey}`} members={members ?? []} user={logUser} onUser={setLogUser} />

      {adding && (
        <AddDialog
          onClose={() => setAdding(false)}
          onCreated={(c) => {
            setAdding(false);
            setCreds(c);
            load();
            setLogKey((k) => k + 1);
          }}
        />
      )}
      {creds && <CredsDialog creds={creds} onClose={() => setCreds(null)} />}

      <style>{`
        .hq-b{font-weight:600;font-size:13px;border:1px solid #cfd8d4;background:#fff;border-radius:8px;padding:6px 11px;min-height:34px}
        .hq-b:hover{background:#eef3f1}
        .hq-b:disabled{opacity:.5;cursor:not-allowed}
        .hq-in{box-sizing:border-box;width:100%;border:1px solid #d5ddd9;border-radius:8px;padding:9px 11px;font-size:15px;background:#fff}
        .hq-in:focus{outline:2px solid ${GREEN};outline-offset:0;border-color:${GREEN}}
      `}</style>
    </div>
  );
}

function Tag({ bg, fg, children }: { bg: string; fg: string; children: React.ReactNode }) {
  return <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded" style={{ background: bg, color: fg }}>{children}</span>;
}

function Stat({ label, value, small }: { label: string; value: number | string; small?: boolean }) {
  return (
    <div>
      <dt className="text-xs" style={{ color: MUTED }}>{label}</dt>
      <dd className={small ? "text-[13px] mt-0.5" : "text-lg font-semibold tabular-nums"}>{value}</dd>
    </div>
  );
}

function Modal({ label, onClose, children }: { label: string; onClose: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, [onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: "rgba(10,20,15,0.45)" }} onClick={onClose}>
      <div role="dialog" aria-modal aria-label={label} className="w-full max-w-md max-h-[92vh] overflow-y-auto rounded-2xl p-6" style={{ background: "#fff" }} onClick={(e) => e.stopPropagation()}>
        {children}
      </div>
    </div>
  );
}

function AddDialog({ onClose, onCreated }: { onClose: () => void; onCreated: (c: Creds) => void }) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [perms, setPerms] = useState<HqPerm[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const r = await fetch("/api/hq/members", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, perms }),
    });
    const j = await r.json().catch(() => ({}));
    setBusy(false);
    if (!r.ok) return setError(j.error ?? "Không tạo được tài khoản");
    onCreated({ email: j.email, password: j.password, name: name.trim(), isNew: true });
  }

  return (
    <Modal label="Thêm sub-admin" onClose={onClose}>
      <h2 className="text-lg font-bold mb-1">Thêm sub-admin</h2>
      <p className="text-sm mb-4" style={{ color: MUTED }}>
        Hệ thống tạo mật khẩu tạm để bạn gửi cho người đó. Lần đầu đăng nhập, họ phải đặt mật khẩu mới.
      </p>
      <form onSubmit={submit} className="space-y-3">
        <label className="block text-sm font-semibold">
          Tên hiển thị
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} required className="hq-in mt-1" placeholder="vd. Cô Lan" />
        </label>
        <label className="block text-sm font-semibold">
          Email đăng nhập
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className="hq-in mt-1" placeholder="ten@gmail.com" />
        </label>
        <fieldset>
          <legend className="text-sm font-semibold mb-1.5">Quyền thêm (có thể đổi sau)</legend>
          <div className="space-y-2">
            {HQ_PERMS.map((p) => (
              <label key={p.key} className="flex items-start gap-2 text-sm">
                <input
                  type="checkbox"
                  className="mt-1 accent-[#0f7a4f]"
                  checked={perms.includes(p.key)}
                  onChange={() => setPerms((x) => (x.includes(p.key) ? x.filter((y) => y !== p.key) : [...x, p.key]))}
                />
                <span>
                  {p.label}
                  <span className="block text-xs" style={{ color: MUTED }}>{p.hint}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        {error && <p role="alert" className="text-sm" style={{ color: RED }}>{error}</p>}
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="hq-b">Huỷ</button>
          <button disabled={busy} className="px-4 py-2 rounded-lg text-sm font-semibold text-white disabled:opacity-60" style={{ background: GREEN }}>
            {busy ? "Đang tạo…" : "Tạo tài khoản"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function CredsDialog({ creds, onClose }: { creds: Creds; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  const text =
    `Đăng nhập web admin: ${typeof window !== "undefined" ? window.location.origin : ""}/auth/login\n` +
    `Email: ${creds.email}\nMật khẩu tạm: ${creds.password}\n` +
    `Lần đầu đăng nhập sẽ được yêu cầu đặt mật khẩu mới.`;

  async function copy() {
    await navigator.clipboard.writeText(text).catch(() => undefined);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <Modal label="Thông tin đăng nhập" onClose={onClose}>
      <h2 className="text-lg font-bold mb-1">{creds.isNew ? `Đã tạo tài khoản cho ${creds.name}` : `Mật khẩu tạm mới cho ${creds.name}`}</h2>
      <p className="text-sm mb-3 rounded-lg px-3 py-2" style={{ background: "#fff4d1", color: "#5c4300" }}>
        Mật khẩu tạm chỉ hiện <b>một lần</b>. Sao chép và gửi riêng cho người đó ngay.
      </p>
      <pre className="text-[13px] rounded-lg p-3 whitespace-pre-wrap break-all" style={{ background: "#f3f6f5", border: "1px solid #dfe5e2" }}>{text}</pre>
      <div className="flex justify-end gap-2 mt-4">
        <button onClick={onClose} className="hq-b">Đóng</button>
        <button onClick={copy} className="px-4 py-2 rounded-lg text-sm font-semibold text-white" style={{ background: GREEN }}>
          {copied ? "Đã sao chép ✓" : "Sao chép"}
        </button>
      </div>
    </Modal>
  );
}

function AuditLog({ members, user, onUser }: { members: HqMemberRow[]; user: string; onUser: (u: string) => void }) {
  const [rows, setRows] = useState<HqAuditRow[]>([]);
  const [next, setNext] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchPage = useCallback(
    async (before?: string) => {
      const q = new URLSearchParams();
      if (user) q.set("user", user);
      if (before) q.set("before", before);
      const r = await fetch(`/api/hq/audit?${q}`);
      const j = await r.json().catch(() => ({ rows: [], next: null }));
      return { rows: (j.rows ?? []) as HqAuditRow[], next: (j.next ?? null) as string | null };
    },
    [user]
  );

  useEffect(() => {
    let huy = false;
    fetchPage().then((p) => {
      if (huy) return;
      setRows(p.rows);
      setNext(p.next);
      setLoading(false);
    });
    return () => {
      huy = true;
    };
  }, [fetchPage]);

  async function more() {
    if (!next) return;
    setLoading(true);
    const p = await fetchPage(next);
    setRows((r) => [...r, ...p.rows]);
    setNext(p.next);
    setLoading(false);
  }

  return (
    <section id="hq-log" className="mt-8 rounded-xl p-4 md:p-5" style={{ background: "#fff", border: "1px solid #dfe6e2" }} aria-label="Nhật ký thao tác">
      <div className="flex items-center gap-3 flex-wrap mb-3">
        <h2 className="font-semibold text-[15px] flex-1">Nhật ký thao tác</h2>
        <label className="text-sm flex items-center gap-2" style={{ color: MUTED }}>
          Người
          <select value={user} onChange={(e) => onUser(e.target.value)} className="hq-in !w-auto !py-1.5 text-sm">
            <option value="">Tất cả</option>
            {members.map((m) => (
              <option key={m.userId} value={m.userId}>{m.name}</option>
            ))}
          </select>
        </label>
      </div>
      {loading && rows.length === 0 && <p className="text-sm" style={{ color: MUTED }}>Đang tải…</p>}
      {!loading && rows.length === 0 && <p className="text-sm" style={{ color: MUTED }}>Chưa có thao tác nào.</p>}
      <ul className="divide-y" style={{ borderColor: "#eef2f0" }}>
        {rows.map((r) => (
          <li key={r.id} className="py-2.5 text-sm flex gap-3">
            <time className="shrink-0 w-[92px] text-xs pt-0.5 tabular-nums" style={{ color: MUTED }} dateTime={r.at}>
              {fmt(r.at)}
            </time>
            <span className="flex-1">
              <b>{r.actor}</b> {ACTION[r.action] ?? r.action}{" "}
              {r.deckTitle &&
                (r.deckId && r.action !== "deck.delete" ? (
                  <Link href={`/hq/vocab/${r.deckId}`} className="font-semibold hover:underline" style={{ color: GREEN }}>
                    {r.deckTitle}
                  </Link>
                ) : (
                  <span className="font-semibold">{r.deckTitle}</span>
                ))}
              {r.target && <b>{r.target}</b>}
              {r.action === "deck.return" && typeof r.detail?.note === "string" && (
                <span className="block text-xs mt-0.5" style={{ color: MUTED }}>“{r.detail.note}”</span>
              )}
              {r.action === "member.perms" && Array.isArray(r.detail?.to) && (
                <span className="block text-xs mt-0.5" style={{ color: MUTED }}>
                  Quyền mới: {(r.detail.to as string[]).map((p) => PERM_SHORT[p as HqPerm] ?? p).join(", ") || "chỉ soạn bộ"}
                </span>
              )}
            </span>
          </li>
        ))}
      </ul>
      {next && (
        <button onClick={more} disabled={loading} className="hq-b mt-3">{loading ? "Đang tải…" : "Xem thêm"}</button>
      )}
    </section>
  );
}
