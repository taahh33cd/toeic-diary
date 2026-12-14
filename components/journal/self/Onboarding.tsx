import Link from "next/link";
import { Sheet } from "@/components/journal/paper/Sheet";
import { GuestGoalForm } from "./GuestGoalForm";
import { BASELINE_EXAM_SLUG, BASELINE_TEST_SLUG } from "@/lib/roadmap/config";
import type { SelfProfile } from "@/lib/journal/self/today";

const STEPS = ["Đặt mục tiêu", "Đo trình độ", "Bài đầu tiên"];

/**
 * Màn "Lần đầu mở nhật ký" của tài khoản tự học: bước 1 (mục tiêu) bắt buộc,
 * bước 2–3 bỏ qua được. Bước nằm trên URL (?welcome=2) để lưu mục tiêu xong
 * trang vẫn ở lại màn chào thay vì nhảy thẳng vào Hôm nay.
 */
export function Onboarding({ step, profile, todayKey }: { step: 1 | 2 | 3; profile: SelfProfile; todayKey: string }) {
  const firstName = profile.name.split(" ").slice(-1)[0];
  const lowStart = (profile.startScore ?? 400) < 450;

  return (
    <div className="max-w-[1000px] mx-auto space-y-5">
      <div>
        <h1 className="hand leading-tight m-0" style={{ fontSize: "clamp(1.8rem, 1.2rem + 2vw, 2.5rem)", color: "var(--text-primary)" }}>
          Chào {firstName}, đây là nhật ký của bạn
        </h1>
        <p className="text-sm mt-1" style={{ color: "var(--text-secondary)" }}>3 bước, khoảng 7 phút.</p>
      </div>

      <ol aria-label="Các bước" className="grid grid-cols-3 gap-2 list-none m-0 p-0">
        {STEPS.map((label, i) => {
          const n = (i + 1) as 1 | 2 | 3;
          const done = n < step || (n === 1 && profile.goalSet);
          const on = n === step;
          const reachable = n === 1 || profile.goalSet;
          const body = (
            <span
              className="flex items-center gap-2.5 rounded-2xl px-3 py-3 min-h-[56px] text-sm font-semibold"
              style={{
                border: `1.5px solid ${on ? "var(--accent-primary)" : "var(--border)"}`,
                background: on ? "var(--paper-sheet)" : "transparent",
                color: "var(--text-primary)",
              }}
            >
              <span
                className="w-7 h-7 shrink-0 rounded-full flex items-center justify-center text-white text-sm font-bold"
                style={{ background: done ? "#2F7A55" : on ? "var(--accent-primary)" : "var(--text-muted)" }}
              >
                {done ? "✓" : n}
              </span>
              <span className="min-w-0">{label}</span>
            </span>
          );
          return (
            <li key={label} aria-current={on ? "step" : undefined}>
              {reachable && !on ? <Link href={`/journal?welcome=${n}`} className="no-underline">{body}</Link> : body}
            </li>
          );
        })}
      </ol>

      <Sheet className="p-5 md:p-7">
        {step === 1 && (
          <GuestGoalForm
            todayKey={todayKey}
            initial={{ target: profile.target ?? undefined, examMonth: profile.examMonth ?? undefined, minutesPerDay: profile.minutesPerDay ?? undefined, startScore: profile.startScore }}
            next="/journal?welcome=2"
          />
        )}

        {step === 2 && (
          <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))" }}>
            <Link href={`/kiem-tra-trinh-do?next=${encodeURIComponent("/journal?welcome=3")}`} className="no-underline rounded-2xl p-5 flex flex-col gap-1.5" style={{ background: "#3D2B1F", color: "#FFFDF6" }}>
              <span className="self-start text-xs font-bold rounded-full px-2.5 py-0.5" style={{ background: "#E8885C", color: "#3D2B1F" }}>Nhanh nhất</span>
              <span className="hand text-xl">Kiểm tra nhanh</span>
              <span className="text-sm" style={{ color: "#E9DCCB" }}>10 câu đề ETS · 5 phút</span>
            </Link>
            <Link href={`/skills/full-tests/${BASELINE_EXAM_SLUG}/${BASELINE_TEST_SLUG}`} className="no-underline rounded-2xl p-5 flex flex-col gap-1.5" style={{ background: "var(--bg-elevated)", border: "1.5px solid var(--border)", color: "var(--text-primary)" }}>
              <span className="hand text-xl">Đề đầu vào đầy đủ</span>
              <span className="text-sm" style={{ color: "var(--text-secondary)" }}>200 câu · 2 giờ · chính xác nhất</span>
            </Link>
            <Link href="/journal?welcome=3" className="no-underline rounded-2xl p-5 flex flex-col gap-1.5" style={{ border: "1.5px dashed var(--border)", color: "var(--text-primary)" }}>
              <span className="hand text-xl">Để sau</span>
              <span className="text-sm" style={{ color: "var(--text-secondary)" }}>{profile.startScore ? `Dùng điểm ~${profile.startScore} đã có` : "Dùng điểm bạn chọn ở bước 1"}</span>
            </Link>
          </div>
        )}

        {step === 3 && (
          <div className="flex flex-wrap gap-6 items-center">
            <div className="flex-[1_1_420px] min-w-0 flex flex-col gap-2">
              <span className="text-xs" style={{ color: "var(--text-secondary)" }}>Bài đầu tiên</span>
              <div className="rounded-2xl p-5 flex flex-wrap items-center gap-4" style={{ background: "var(--bg-elevated)", border: "1.5px solid var(--border)" }}>
                <span className="flex-1 min-w-[180px]">
                  <strong className="text-base">{lowStart ? "Chép chính tả Part 1" : "Luyện đề Part 2"}</strong><br />
                  <span className="text-sm" style={{ color: "var(--text-secondary)" }}>~10 phút</span>
                </span>
                <Link href={lowStart ? "/dictation" : "/skills/listening/part2"} className="paper-btn paper-btn--primary" style={{ minHeight: 44, borderRadius: 12 }}>
                  Bắt đầu →
                </Link>
              </div>
              <Link href="/journal" className="text-sm font-semibold self-start py-2" style={{ color: "var(--accent-primary)" }}>
                Vào trang Hôm nay
              </Link>
            </div>
            <div
              className="flex-[1_1_280px] hand text-lg leading-[30px] px-5 py-4 rounded-r-2xl"
              style={{
                background: "repeating-linear-gradient(var(--paper-sheet) 0 29px, var(--border) 29px 30px)",
                boxShadow: "-8px 0 0 #3D2B1F",
                border: "1px solid var(--border)",
                color: "var(--text-primary)",
              }}
            >
              <div>Mục tiêu: {profile.target ?? "—"} điểm</div>
              <div>Bắt đầu: {profile.startScore ? `~${profile.startScore}` : "chưa đo"}</div>
              <div>Mỗi ngày: {profile.minutesPerDay ?? 30} phút</div>
              <div style={{ color: "var(--text-muted)" }}>Trang đầu tiên sắp được viết…</div>
            </div>
          </div>
        )}
      </Sheet>
    </div>
  );
}
