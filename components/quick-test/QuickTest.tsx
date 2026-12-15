"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { QUICK_QUESTIONS, scoreQuick, type QuickResult } from "@/lib/quick-test";
import { writeGuest } from "@/lib/quick-test/guest";
import { saveQuickTestStart } from "@/app/(student)/journal/_actions/goal";

const INK = "#3D2B1F", SEPIA = "#6B4C2A", TERRA = "#B4531F", BORDER = "#D9C9B8", BEIGE = "#F5EFE6", CREAM = "#FFFDF6";
const GOOD = "#2F7A55", BAD = "#B5483A";
const SERIF = "var(--font-display,'Lora',Georgia,serif)";

const HINT: Record<number, string> = {
  1: "Nghe 4 câu mô tả, chọn câu đúng với bức tranh.",
  2: "Nghe câu hỏi và 3 câu đáp, chọn câu đáp phù hợp.",
  3: "Nghe đoạn hội thoại rồi trả lời câu hỏi.",
  4: "Nghe bài nói rồi trả lời câu hỏi.",
  5: "Chọn từ điền vào chỗ trống.",
  7: "Đọc tin nhắn rồi trả lời câu hỏi.",
};
const FIX: Record<number, { label: string; href: string }> = {
  1: { label: "Chép chính tả Part 1", href: "/dictation" },
  2: { label: "Part 2 theo loại câu hỏi", href: "/subskills/listening/part2" },
  3: { label: "Luyện Part 3", href: "/subskills/listening/part3" },
  4: { label: "Chép chính tả Part 4", href: "/dictation" },
  5: { label: "Ngữ pháp Part 5", href: "/grammar" },
  7: { label: "Part 7 theo dạng câu hỏi", href: "/subskills/reading/part7-questions" },
};

/**
 * Kiểm tra nhanh 10 câu đề ETS. Khách làm xong, kết quả được giữ ở máy để khi
 * đăng ký, màn "Lần đầu mở nhật ký" điền sẵn điểm bắt đầu.
 */
export function QuickTest({ isLoggedIn, next = "/journal" }: { isLoggedIn: boolean; next?: string }) {
  const [stage, setStage] = useState<"intro" | "q" | "result">("intro");
  const [i, setI] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<QuickResult | null>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const q = QUICK_QUESTIONS[i];

  function pick(letter: string) {
    const nextAnswers = { ...answers, [q.id]: letter };
    setAnswers(nextAnswers);
    window.setTimeout(() => {
      if (i < QUICK_QUESTIONS.length - 1) setI(i + 1);
      else finish(nextAnswers);
    }, 250);
  }

  function finish(a: Record<string, string>) {
    const r = scoreQuick(a);
    setResult(r);
    setStage("result");
    writeGuest({ quickTest: { estimate: r.estimate, low: r.low, high: r.high, weakest: r.weakest, at: new Date().toISOString() } });
    window.scrollTo({ top: 0 });
  }

  function saveAndGo() {
    if (!result) return;
    startTransition(async () => {
      await saveQuickTestStart(result.estimate).catch(() => null);
      router.push(next);
    });
  }

  if (stage === "intro") {
    return (
      <div className="text-center">
        <div className="flex justify-center gap-6 flex-wrap mb-6 text-sm" style={{ color: SEPIA }}>
          <span><strong style={{ color: INK }}>10</strong> câu đề ETS</span>
          <span><strong style={{ color: INK }}>~5</strong> phút</span>
          <span><strong style={{ color: INK }}>Part 1–7</strong></span>
        </div>
        <p className="text-sm mb-6" style={{ color: SEPIA }}>Có phần nghe: bật loa hoặc đeo tai nghe.</p>
        <button type="button" onClick={() => setStage("q")} className="rounded-xl px-7 py-4 font-bold text-white" style={{ background: TERRA, minHeight: 52 }}>
          Bắt đầu →
        </button>
      </div>
    );
  }

  if (stage === "result" && result) {
    return (
      <div className="space-y-6">
        <section className="rounded-3xl p-6 md:p-8 text-center" style={{ background: INK, color: CREAM }} aria-live="polite">
          <div className="text-sm" style={{ color: "#E9DCCB" }}>Điểm TOEIC ước tính</div>
          <div className="font-bold leading-none my-2" style={{ fontFamily: SERIF, fontSize: "clamp(44px, 9vw, 72px)" }}>
            {result.low}–{result.high}
          </div>
          <div className="text-sm" style={{ color: "#E9DCCB" }}>
            Đúng {result.correct}/10 · Nghe {result.listening.correct}/{result.listening.total} · Đọc {result.reading.correct}/{result.reading.total}
          </div>
          {result.weakest && (
            <div className="mt-4 text-sm">Cần luyện nhất: <strong>Part {result.weakest}</strong> · <Link href={FIX[result.weakest].href} style={{ color: "#E8885C" }}>{FIX[result.weakest].label} →</Link></div>
          )}
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {isLoggedIn ? (
              <button type="button" onClick={saveAndGo} disabled={pending} className="rounded-xl px-6 py-3.5 font-bold" style={{ background: "#E8885C", color: INK, minHeight: 48 }}>
                {pending ? "Đang lưu…" : "Lưu vào nhật ký →"}
              </button>
            ) : (
              <Link href="/auth/register" className="rounded-xl px-6 py-3.5 font-bold no-underline" style={{ background: "#E8885C", color: INK }}>
                Lưu kết quả · mở nhật ký miễn phí →
              </Link>
            )}
            <button type="button" onClick={() => { setAnswers({}); setI(0); setResult(null); setStage("q"); }} className="rounded-xl px-5 py-3 font-semibold" style={{ border: "1.5px solid #6E4E38", color: CREAM, minHeight: 48 }}>
              Làm lại
            </button>
          </div>
          <p className="text-xs mt-4 mb-0" style={{ color: "#E9DCCB" }}>10 câu chỉ cho khoảng điểm thô. Làm một đề full để biết điểm chính xác.</p>
        </section>

        <section>
          <h2 className="text-xl font-bold mb-3" style={{ fontFamily: SERIF, color: INK }}>Xem lại từng câu</h2>
          <ol className="list-none m-0 p-0 flex flex-col gap-3">
            {QUICK_QUESTIONS.map((x, n) => {
              const mine = answers[x.id];
              const ok = mine === x.answer;
              return (
                <li key={x.id} className="rounded-2xl p-4" style={{ background: CREAM, border: `1px solid ${BORDER}` }}>
                  <div className="flex justify-between gap-3 text-sm">
                    <strong style={{ color: INK }}>Câu {n + 1} · Part {x.part}</strong>
                    <span className="font-semibold" style={{ color: ok ? GOOD : BAD }}>{ok ? "✓ Đúng" : `✗ Bạn chọn ${mine ?? "—"}, đáp án ${x.answer}`}</span>
                  </div>
                  {x.prompt && <p className="text-sm mt-2 mb-1" style={{ color: INK }}>{x.prompt}</p>}
                  <ul className="list-none m-0 p-0 text-sm" style={{ color: SEPIA }}>
                    {Object.entries(x.options).map(([k, v]) => (
                      <li key={k} style={{ color: k === x.answer ? GOOD : k === mine ? BAD : SEPIA, fontWeight: k === x.answer ? 600 : 400 }}>({k}) {v}</li>
                    ))}
                  </ul>
                  {x.reasoning && (
                    <details className="mt-2 text-sm">
                      <summary className="cursor-pointer font-semibold" style={{ color: TERRA }}>Giải thích</summary>
                      <p className="whitespace-pre-line mt-1 mb-0" style={{ color: SEPIA }}>{x.reasoning}</p>
                    </details>
                  )}
                </li>
              );
            })}
          </ol>
        </section>
      </div>
    );
  }

  const letters = Object.keys(q.options);
  return (
    <div>
      <div className="flex gap-1 mb-5" role="progressbar" aria-valuemin={1} aria-valuemax={10} aria-valuenow={i + 1} aria-label={`Câu ${i + 1}/10`}>
        {QUICK_QUESTIONS.map((x, n) => (
          <span key={x.id} className="flex-1 h-1.5 rounded-full" style={{ background: n < i ? TERRA : n === i ? INK : BORDER }} />
        ))}
      </div>
      <div className="flex justify-between items-baseline gap-3 mb-2">
        <strong style={{ color: INK }}>Câu {i + 1}/10 · Part {q.part}</strong>
        {i > 0 && <button type="button" onClick={() => setI(i - 1)} className="text-sm font-semibold py-2" style={{ color: TERRA }}>← Câu trước</button>}
      </div>
      <p className="text-sm mt-0 mb-4" style={{ color: SEPIA }}>
        {HINT[q.part]}{q.groupSize > 1 && q.part <= 4 ? ` Đoạn này trong đề có ${q.groupSize} câu, ở đây chỉ hỏi 1.` : ""}
      </p>

      {q.audio && (
        // key: đổi câu thì dựng lại thẻ audio, không phát tiếp file cũ
        <audio key={q.id} controls preload="none" src={q.audio} className="w-full mb-4">
          Trình duyệt không phát được audio.
        </audio>
      )}
      {q.image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={q.image} alt={`Tranh Part 1, câu ${i + 1}`} className="rounded-xl mb-4 mx-auto block" style={{ maxWidth: Math.min(q.imageWidth ?? 560, 560), width: "100%", border: `1px solid ${BORDER}` }} />
      )}
      {q.passage && (
        <div className="rounded-xl p-4 mb-4 text-sm whitespace-pre-line" style={{ background: BEIGE, color: INK, border: `1px solid ${BORDER}` }}>
          {q.passage.map((p) => <div key={p.label}><strong>{p.label}</strong>{"\n"}{p.text}</div>)}
        </div>
      )}
      {q.prompt && <p className="font-semibold mb-3" style={{ color: INK }}>{q.prompt}</p>}

      <div className={q.showText ? "flex flex-col gap-2" : "flex gap-3 justify-center"} role="group" aria-label="Các phương án">
        {letters.map((k) => {
          const on = answers[q.id] === k;
          return (
            <button key={k} type="button" onClick={() => pick(k)} aria-pressed={on}
              className={q.showText ? "text-left rounded-xl px-4 py-3" : "rounded-xl w-16 h-14 font-bold text-lg"}
              style={{ border: `1.5px solid ${on ? INK : BORDER}`, background: on ? INK : CREAM, color: on ? CREAM : INK, minHeight: 48 }}>
              {q.showText ? <><strong>({k})</strong> {q.options[k]}</> : k}
            </button>
          );
        })}
      </div>
    </div>
  );
}
