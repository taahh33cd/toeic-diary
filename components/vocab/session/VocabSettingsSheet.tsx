"use client";

/**
 * Bảng ⚙ Tuỳ chỉnh cho Ôn (phiên kiểu Quizlet) và Học (lật thẻ).
 * Đổi là lưu ngay theo tài khoản (lib/vocab/useVocabSettings.ts) — không có
 * nút "Lưu", đóng bảng là xong.
 */

import { useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { RotateCcw, X } from "lucide-react";
import { DEFAULT_SETTINGS, type ReviewKind, type VocabSettings } from "@/lib/vocab/settings";
import { saveVocabSettings, useVocabSettings } from "@/lib/vocab/useVocabSettings";
import { setSoundOn, useSoundOn } from "@/lib/vocab/sfx";

const KIND_LABEL: Record<ReviewKind, string> = {
  mcq: "Chọn nghĩa",
  cloze: "Điền vào câu",
  listen: "Nghe · chọn từ",
  type: "Gõ từ theo nghĩa",
  listenType: "Nghe · gõ từ",
};

export default function VocabSettingsSheet({
  open,
  onClose,
  section,
}: {
  open: boolean;
  onClose: () => void;
  section: "review" | "learn";
}) {
  const s = useVocabSettings();
  const sfxOn = useSoundOn();

  useEffect(() => {
    if (!open) return;
    const f = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [open, onClose]);

  const r = s.review;
  const setR = (p: Partial<VocabSettings["review"]>) => saveVocabSettings({ ...s, review: { ...r, ...p } });
  const setL = (p: Partial<VocabSettings["learn"]>) => saveVocabSettings({ ...s, learn: { ...s.learn, ...p } });
  const batKinds = Object.values(r.kinds).filter(Boolean).length;
  const coGo = r.kinds.type || r.kinds.listenType;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-[95] flex items-end sm:items-center justify-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          style={{ background: "rgba(43,33,24,.45)" }}
          onClick={onClose}
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={section === "review" ? "Tuỳ chỉnh Ôn" : "Tuỳ chỉnh Học"}
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            transition={{ type: "spring", stiffness: 420, damping: 36 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-lg max-h-[88vh] overflow-y-auto overscroll-contain px-5 pt-4 pb-8"
            style={{ background: "var(--bg-primary)", borderRadius: "28px 28px 0 0", color: "var(--text-primary)", boxShadow: "0 -10px 40px -12px rgba(43,33,24,.4)" }}
          >
            <div className="flex items-center gap-2 mb-4">
              <p className="flex-1 text-lg font-extrabold">{section === "review" ? "Tuỳ chỉnh Ôn" : "Tuỳ chỉnh Học"}</p>
              <button type="button" onClick={onClose} className="hw-icon-btn" aria-label="Đóng">
                <X size={18} />
              </button>
            </div>

            {section === "review" ? (
              <div className="flex flex-col gap-5">
                <Nhom ten="Từ nào">
                  <Seg
                    value={r.pick}
                    onChange={(v) => setR({ pick: v })}
                    opts={[
                      ["due", "Đến hạn trước"],
                      ["unmastered", "Chưa thuộc"],
                      ["all", "Cả bộ"],
                      ["hard", "Từ hay sai"],
                    ]}
                  />
                </Nhom>
                <Nhom ten="Số từ mỗi phiên">
                  <Seg
                    value={r.size}
                    onChange={(v) => setR({ size: v })}
                    opts={[
                      [5, "5"],
                      [10, "10"],
                      [20, "20"],
                      [0, "Tất cả"],
                    ]}
                  />
                </Nhom>
                <Nhom ten="Dạng câu hỏi" ghiChu="Phải bật ít nhất 1 dạng">
                  <div className="flex flex-col gap-2">
                    {(Object.keys(KIND_LABEL) as ReviewKind[]).map((k) => (
                      <Toggle
                        key={k}
                        label={KIND_LABEL[k]}
                        on={r.kinds[k]}
                        disabled={r.kinds[k] && batKinds === 1}
                        onChange={(v) => setR({ kinds: { ...r.kinds, [k]: v } })}
                      />
                    ))}
                  </div>
                </Nhom>
                <Nhom ten="Hướng câu chọn nghĩa">
                  <Seg
                    value={r.direction}
                    onChange={(v) => setR({ direction: v })}
                    opts={[
                      ["en-vi", "Anh → Việt"],
                      ["vi-en", "Việt → Anh"],
                      ["both", "Cả hai"],
                    ]}
                  />
                </Nhom>
                <Nhom ten="Độ khó">
                  <div className="flex flex-col gap-2">
                    <Seg
                      value={r.masterAfter}
                      onChange={(v) => setR({ masterAfter: v })}
                      opts={[
                        [1, "Đúng 1 lần là thuộc"],
                        [2, "Đúng 2 lần liên tiếp"],
                      ]}
                    />
                    <Toggle
                      label="Lần đúng cuối phải là gõ từ"
                      hint={coGo ? undefined : "Cần bật một dạng gõ từ"}
                      on={r.finalTyping && coGo}
                      disabled={!coGo}
                      onChange={(v) => setR({ finalTyping: v })}
                    />
                    <p className="text-xs font-bold mt-1" style={{ color: "var(--text-muted)" }}>
                      Bấm giờ mỗi câu
                    </p>
                    <Seg
                      value={r.timer}
                      onChange={(v) => setR({ timer: v })}
                      opts={[
                        [0, "Tắt"],
                        [10, "10 giây"],
                        [20, "20 giây"],
                      ]}
                    />
                  </div>
                </Nhom>
                <Nhom ten="Âm thanh & hiển thị">
                  <div className="flex flex-col gap-2">
                    <Toggle label="Tự đọc từ khi câu hiện ra" on={r.autoplay} onChange={(v) => setR({ autoplay: v })} />
                    <Toggle label="Hiệu ứng âm thanh" hint="Lưu trên máy này" on={sfxOn} onChange={setSoundOn} />
                    <Toggle label="Hiện phiên âm" on={r.showIpa} onChange={(v) => setR({ showIpa: v })} />
                    <Toggle label="Hiện ảnh minh hoạ" on={r.showImage} onChange={(v) => setR({ showImage: v })} />
                  </div>
                </Nhom>
                <MacDinh onClick={() => saveVocabSettings({ ...s, review: DEFAULT_SETTINGS.review })} />
              </div>
            ) : (
              <div className="flex flex-col gap-5">
                <Nhom ten="Mặt trước của thẻ">
                  <Seg
                    value={s.learn.front}
                    onChange={(v) => setL({ front: v })}
                    opts={[
                      ["word", "Từ tiếng Anh"],
                      ["meaning", "Nghĩa tiếng Việt"],
                    ]}
                  />
                </Nhom>
                <div className="flex flex-col gap-2">
                  <Toggle label="Xáo trộn thứ tự thẻ" on={s.learn.shuffle} onChange={(v) => setL({ shuffle: v })} />
                  <Toggle label="Tự đọc từ khi sang thẻ" on={s.learn.autoplay} onChange={(v) => setL({ autoplay: v })} />
                  <Toggle label="Hiệu ứng âm thanh" hint="Lưu trên máy này" on={sfxOn} onChange={setSoundOn} />
                </div>
                <MacDinh onClick={() => saveVocabSettings({ ...s, learn: DEFAULT_SETTINGS.learn })} />
              </div>
            )}
            <p className="text-xs text-center mt-5" style={{ color: "var(--text-muted)" }}>
              Lưu theo tài khoản · áp dụng cho mọi bộ thẻ
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Nhom({ ten, ghiChu, children }: { ten: string; ghiChu?: string; children: React.ReactNode }) {
  return (
    <section>
      <p className="text-xs font-extrabold uppercase tracking-wider mb-2" style={{ color: "var(--text-muted)" }}>
        {ten}
        {ghiChu && <span className="ml-2 normal-case tracking-normal font-semibold">· {ghiChu}</span>}
      </p>
      {children}
    </section>
  );
}

function Seg<T extends string | number>({ value, onChange, opts }: { value: T; onChange: (v: T) => void; opts: [T, string][] }) {
  return (
    <div className="flex flex-wrap gap-2" role="radiogroup">
      {opts.map(([v, label]) => {
        const on = v === value;
        return (
          <button
            key={String(v)}
            type="button"
            role="radio"
            aria-checked={on}
            onClick={() => onChange(v)}
            className="px-3.5 rounded-full text-sm font-bold"
            style={{
              minHeight: 40,
              background: on ? "var(--accent-primary)" : "var(--bg-elevated)",
              color: on ? "#fff" : "var(--text-primary)",
              border: `1.5px solid ${on ? "var(--accent-primary)" : "var(--border)"}`,
            }}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}

function Toggle({ label, hint, on, disabled = false, onChange }: { label: string; hint?: string; on: boolean; disabled?: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      disabled={disabled}
      onClick={() => onChange(!on)}
      className="flex items-center gap-3 px-4 py-2.5 text-left disabled:opacity-55"
      style={{ minHeight: 48, borderRadius: 18, background: "var(--bg-elevated)", border: "1.5px solid var(--border)" }}
    >
      <span className="flex-1 min-w-0">
        <span className="block text-sm font-bold">{label}</span>
        {hint && (
          <span className="block text-xs" style={{ color: "var(--text-muted)" }}>
            {hint}
          </span>
        )}
      </span>
      <span className="relative w-11 h-6 shrink-0 rounded-full transition-colors" style={{ background: on ? "var(--accent-primary)" : "var(--border)" }}>
        <motion.span
          className="absolute top-0.5 w-5 h-5 rounded-full bg-white"
          animate={{ left: on ? 22 : 2 }}
          transition={{ type: "spring", stiffness: 500, damping: 30 }}
          style={{ boxShadow: "0 1px 3px rgba(0,0,0,.25)" }}
        />
      </span>
    </button>
  );
}

function MacDinh({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="self-center inline-flex items-center gap-1.5 text-sm font-bold px-4" style={{ minHeight: 44, color: "var(--text-muted)" }}>
      <RotateCcw size={14} /> Khôi phục mặc định
    </button>
  );
}
