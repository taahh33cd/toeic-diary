import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { unstable_cache } from "next/cache";
import { getCurrentUser } from "@/lib/supabase/server";
import { prisma } from "@/lib/db/prisma";
import { LandingHeader } from "@/components/home/LandingHeader";
import { Footer } from "@/components/layout/Footer";
import { TuLuyenPlans, tuLuyenStatus, type TuLuyenStatus } from "@/components/course/TuLuyenPlans";
import { PLANS, fmtVnd, perMonth } from "@/lib/payment/khoa0-plans";
import { DiaryDemo } from "@/components/home/landing/DiaryDemo";
import { GoalPlanner } from "@/components/home/landing/GoalPlanner";
import { ChapterShowcase } from "@/components/home/landing/ChapterShowcase";
import { Reveal } from "@/components/home/landing/Reveal";
import { StickyCta } from "@/components/home/landing/StickyCta";
import { CERTS, FAQ, MESSAGES } from "@/components/home/landing/content";

// ── SEO (docs/seo-home.md) ───────────────────────────────────────────────────
const TITLE = "TOEIC Diary – Nhật ký luyện thi TOEIC online mỗi ngày";
const DESCRIPTION =
  "Luyện nghe TOEIC bằng chép chính tả với audio đề ETS, ngữ pháp và đọc hiểu Part 5–7. Nhật ký tự ghi mọi bài, chỉ ra bạn yếu ở đâu. Dùng thử 120 phút miễn phí.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  // Trang chủ chính thức là "/" (proxy.ts hiển thị /home ngay tại "/" cho khách).
  alternates: { canonical: "/" },
  openGraph: { title: TITLE, description: DESCRIPTION, url: "/", siteName: "TOEIC Diary", locale: "vi_VN", type: "website" },
  twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION },
};

/**
 * Số liệu khoe trên trang gần như không đổi, trước đây vẫn hỏi DB mỗi lượt
 * xem (kể cả bot crawl, vì /home mở cho mọi người). Cache 1 tiếng.
 * Next 16 khuyến nghị `use cache` thay unstable_cache, nhưng cần bật cờ
 * cacheComponents cho cả app — để dành một lần khác.
 */
const getLandingCounts = unstable_cache(
  async () => {
    const [lessonCount, seriesCount, grammarDone, dictationDone, fullTests] = await Promise.all([
      prisma.lesson.count(),
      prisma.testSeries.count(),
      prisma.grammarAttempt.count(),
      prisma.userProgress.count(),
      prisma.fullTestAttempt.count({ where: { status: "done" } }),
    ]);
    return { lessonCount, seriesCount, grammarDone, dictationDone, fullTests };
  },
  ["landing-counts-v2"],
  { revalidate: 3600, tags: ["landing-counts"] },
);

const INK = "#3D2B1F", SEPIA = "#6B4C2A", TERRA = "#C4622D", BTN = "#B4531F", CREAM = "#FFFDF6", BEIGE = "#F5EFE6", BORDER = "#D9C9B8";
const SERIF = "var(--font-lora, 'Lora', Georgia, serif)";
const HAND = "var(--font-hand-face), 'Playpen Sans', cursive";
const fmt = (n: number) => n.toLocaleString("vi-VN");
/** Làm tròn xuống cho "100+" — số khoe không cần chính xác tới đơn vị. */
const roundDown = (n: number) => (n >= 1000 ? Math.floor(n / 100) * 100 : n >= 100 ? Math.floor(n / 10) * 10 : n);

const WEEKDAY = ["Chủ nhật", "Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy"];
function todayLabel(): string {
  const d = new Date(Date.now() + 7 * 3_600_000);
  return `${WEEKDAY[d.getUTCDay()]}, ${d.getUTCDate()}/${d.getUTCMonth() + 1}`;
}

function H2({ children, light = false, className = "" }: { children: React.ReactNode; light?: boolean; className?: string }) {
  return (
    <h2 className={`font-bold text-center m-0 ${className}`} style={{ fontFamily: SERIF, fontSize: "clamp(28px, 4vw, 38px)", color: light ? CREAM : INK, lineHeight: 1.2 }}>
      {children}
    </h2>
  );
}

export default async function HomePage() {
  const user = await getCurrentUser();
  const isLoggedIn = !!user;

  let counts = { lessonCount: 0, seriesCount: 0, grammarDone: 0, dictationDone: 0, fullTests: 0 };
  let planStatus: TuLuyenStatus = { kind: "none" };
  try {
    const [c, profile] = await Promise.all([
      getLandingCounts(),
      user ? prisma.profile.findUnique({ where: { id: user.id }, select: { enrolledCourses: true, premiumUntil: true } }) : null,
    ]);
    counts = c;
    planStatus = tuLuyenStatus(profile);
  } catch { /* trang vẫn hiện được khi DB chậm */ }

  const hasPlan = planStatus.kind === "active" || planStatus.kind === "lifetime";
  const startHref = isLoggedIn ? "/journal" : "/auth/register";
  const startLabel = isLoggedIn ? "Vào nhật ký của bạn →" : "Mở nhật ký miễn phí →";
  const cheapest = Math.min(...PLANS.map(perMonth));

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      "@id": "https://toeicdiary.com/#organization",
      name: "TOEIC Diary",
      url: "https://toeicdiary.com",
      logo: "https://toeicdiary.com/icon-512.png",
      sameAs: ["https://www.facebook.com/hieu.hieu.211400/"],
    },
    {
      "@context": "https://schema.org",
      "@type": "Course",
      name: "Khoá 0 – Gói Tự luyện TOEIC",
      description: "Tự luyện TOEIC online: chép chính tả Part 1–4, ngữ pháp Part 5–6, đọc hiểu Part 7, đề ETS 2024/2026, nhật ký theo dõi năng lực và AI chấm Writing/Speaking.",
      inLanguage: "vi",
      provider: { "@type": "Organization", "@id": "https://toeicdiary.com/#organization", name: "TOEIC Diary", url: "https://toeicdiary.com", logo: "https://toeicdiary.com/icon-512.png" },
      offers: PLANS.map((p) => ({
        "@type": "Offer", name: `Gói Tự luyện ${p.label}`, price: p.price, priceCurrency: "VND", category: "Subscription",
        url: `https://toeicdiary.com/course/khoa-0?plan=${p.months}`, availability: "https://schema.org/InStock",
      })),
      hasCourseInstance: { "@type": "CourseInstance", courseMode: "online", courseWorkload: "PT30M" },
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: FAQ.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    },
  ];

  return (
    <div className="min-h-screen flex flex-col" style={{ background: CREAM, color: INK }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <LandingHeader isLoggedIn={isLoggedIn} />

      <main className="flex-1">
        {/* ── Hero ───────────────────────────────────────────────────────── */}
        <section style={{ background: `radial-gradient(900px 480px at 80% 0%, #FAE8DB 0%, rgba(250,232,219,0) 65%), ${CREAM}` }}>
          <div className="max-w-[1160px] mx-auto px-6 pt-14 pb-16 md:pt-16 md:pb-20 flex flex-wrap gap-12 items-center">
            <div className="flex-[1_1_440px] min-w-0">
              <h1 className="font-bold m-0 mb-5" style={{ fontFamily: SERIF, fontSize: "clamp(34px, 4.8vw, 56px)", lineHeight: 1.12 }}>
                Nhật ký luyện đề TOEIC <span style={{ color: BTN }}>biết rõ bạn yếu ở đâu</span>
              </h1>
              <p className="text-lg leading-relaxed m-0 mb-7 max-w-[480px]" style={{ color: SEPIA }}>
                Luyện nghe TOEIC bằng chép chính tả, ngữ pháp, đọc hiểu và đề ETS. Mọi bài đều được ghi vào nhật ký năng lực của bạn.
              </p>
              <div className="lp-in lp-d2 flex flex-wrap gap-3">
                <Link href={startHref} className="no-underline rounded-xl px-6 py-4 font-bold text-white" style={{ background: BTN, boxShadow: "0 8px 22px rgba(180,83,31,.3)" }}>{startLabel}</Link>
                <Link href="/kiem-tra-trinh-do" className="no-underline rounded-xl px-5 py-3.5 font-bold" style={{ color: "#8A3F17", border: `2px solid ${TERRA}` }}>Kiểm tra trình độ 5 phút</Link>
              </div>
              <ul className="lp-in lp-d2 list-none m-0 mt-4 p-0 flex flex-wrap gap-x-5 gap-y-1.5 text-[13px]" aria-label="Cam kết">
                <li>✓ Không cần thẻ</li><li>✓ Không tự động trừ tiền</li><li>✓ Đăng nhập bằng Google</li>
              </ul>
              <div className="lp-in lp-d3 flex flex-wrap gap-x-6 gap-y-2 mt-7 text-sm" style={{ color: SEPIA }}>
                <span><strong style={{ color: INK }}>{counts.seriesCount || 5}</strong> bộ đề ETS</span>
                <span><strong style={{ color: INK }}>{fmt(counts.lessonCount || 1265)}</strong> bài nghe</span>
                <span><strong style={{ color: INK }}>1.200+</strong> câu ngữ pháp</span>
                <span><strong style={{ color: INK }}>Part 1–7</strong> + Speaking, Writing</span>
              </div>
            </div>
            <div className="lp-in lp-d1 flex-[1_1_460px] min-w-0 max-w-[540px] mx-auto">
              <DiaryDemo isLoggedIn={isLoggedIn} dayLabel={todayLabel()} />
            </div>
          </div>
        </section>

        {/* ── Một nhật ký cho mọi bài ─────────────────────────────────────── */}
        <section id="nhat-ky" style={{ background: INK, color: CREAM, scrollMarginTop: 60 }}>
          <Reveal className="max-w-[1160px] mx-auto px-6 py-20">
            <H2 light>Mọi bài bạn làm đều về một nhật ký</H2>
            {counts.grammarDone > 0 && (
              <p className="text-center text-[15px] mt-3 mb-11" style={{ color: "#E9DCCB" }}>
                Đã ghi: <strong style={{ color: CREAM }}>{fmt(roundDown(counts.grammarDone))}+</strong> câu ngữ pháp · <strong style={{ color: CREAM }}>{fmt(roundDown(counts.dictationDone))}+</strong> bài nghe · <strong style={{ color: CREAM }}>{fmt(counts.fullTests)}</strong> đề full test
              </p>
            )}
            <div className="flex flex-wrap items-center justify-center gap-6">
              <ul className="list-none m-0 p-0 flex flex-col gap-2.5 flex-[1_1_220px] max-w-[260px]">
                {[["Chép chính tả", "#E8885C"], ["Ngữ pháp Part 5–6", "#B9B2F0"], ["Đọc hiểu Part 7", "#8FD3B0"], ["Đề full test", "#F2C46D"], ["Speaking & Writing", "#9CC8F0"], ["Từ vựng & kỹ năng con", "#F0A6C0"]].map(([label, c]) => (
                  <li key={label} className="rounded-xl px-3.5 py-3 flex gap-2.5 items-center" style={{ background: "#4E3A2C" }}>
                    <span className="w-2.5 h-2.5 rounded-full" style={{ background: c }} aria-hidden="true" />{label}
                  </li>
                ))}
              </ul>
              <div className="lp-flow hidden sm:block w-[70px] h-0.5" aria-hidden="true" />
              <div className="w-[180px] h-[220px] rounded-[8px_18px_18px_8px] flex flex-col items-center justify-center gap-2" style={{ background: CREAM, color: INK, boxShadow: `-10px 0 0 ${TERRA}` }}>
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke={BTN} strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z" /><path d="M8 7h8M8 11h6" /></svg>
                <span style={{ fontFamily: HAND, fontSize: 26, fontWeight: 600 }}>Nhật ký</span>
                <span className="text-xs" style={{ color: SEPIA }}>+ giờ học, chuỗi ngày, làm lại</span>
              </div>
              <div className="lp-flow hidden sm:block w-[70px] h-0.5" aria-hidden="true" />
              <div className="grid grid-cols-2 gap-3 flex-[1_1_340px] max-w-[420px]">
                <div className="lp-lift rounded-2xl p-4" style={{ background: CREAM, color: INK }}>
                  <div className="text-[13px]" style={{ color: SEPIA }}>Điểm ước tính</div>
                  <div className="font-bold text-[30px]" style={{ fontFamily: SERIF }}>640 <span className="text-sm font-sans" style={{ color: "#1F6444" }}>▲15</span></div>
                </div>
                <div className="lp-lift rounded-2xl p-4" style={{ background: CREAM, color: INK }}>
                  <div className="text-[13px] mb-2" style={{ color: SEPIA }}>Bản đồ Part 1–7</div>
                  <div className="flex items-end gap-1 h-9" aria-hidden="true">
                    {[[90, "#2F7A55"], [48, "#B5483A"], [70, TERRA], [62, TERRA], [82, "#2F7A55"], [75, TERRA], [55, "#B5483A"]].map(([h, c], k) => (
                      <span key={k} className="flex-1 rounded-sm" style={{ height: `${h}%`, background: c as string }} />
                    ))}
                  </div>
                </div>
                <div className="lp-lift rounded-2xl p-4" style={{ background: CREAM, color: INK }}>
                  <div className="text-[13px]" style={{ color: SEPIA }}>Yếu nhất</div>
                  <div className="font-bold mt-1">Part 2 · câu hỏi Wh-</div>
                  <div className="text-[13px]" style={{ color: "#A33A2A" }}>14/25 câu đúng</div>
                </div>
                <div className="lp-lift rounded-2xl p-4" style={{ background: "#E8885C", color: INK }}>
                  <div className="text-[13px]">Hôm nay nên làm</div>
                  <div className="font-bold mt-1">3 bài · 25 phút</div>
                  <div className="text-[13px]">chọn theo điểm yếu</div>
                </div>
              </div>
            </div>
            <p className="text-center text-xs mt-6 mb-0" style={{ color: "#C9B8A6" }}>Số liệu bên phải là ví dụ</p>
          </Reveal>
        </section>

        {/* ── Bắt đầu từ đâu ──────────────────────────────────────────────── */}
        <section id="bat-dau" style={{ background: CREAM, scrollMarginTop: 60 }}>
          <Reveal className="max-w-[1160px] mx-auto px-6 py-20">
            <H2 className="mb-9">Bắt đầu từ đâu?</H2>
            <div className="grid gap-5" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(340px, 100%), 1fr))" }}>
              <div className="rounded-[22px] p-7 flex flex-col gap-4" style={{ background: BEIGE, border: `1px solid ${BORDER}` }}>
                <h3 className="m-0 text-2xl font-bold" style={{ fontFamily: SERIF }}>Đặt mục tiêu</h3>
                <GoalPlanner isLoggedIn={isLoggedIn} />
              </div>
              <div className="rounded-[22px] p-7 flex flex-col gap-4" style={{ background: BEIGE, border: `1px solid ${BORDER}` }}>
                <div className="flex justify-between items-baseline gap-3 flex-wrap">
                  <h3 className="m-0 text-2xl font-bold" style={{ fontFamily: SERIF }}>Kiểm tra nhanh</h3>
                  <span className="text-[13px]" style={{ color: SEPIA }}>10 câu · 5 phút · không cần đăng ký</span>
                </div>
                <div className="grid grid-cols-10 gap-1 text-[11px] text-center" style={{ color: SEPIA }} aria-hidden="true">
                  {["P1", "P2", "P2", "P3", "P4", "P5", "P5", "P5", "P7", "P7"].map((p, k) => (
                    <span key={k}><span className="block h-1.5 rounded-full mb-1" style={{ background: k < 5 ? BTN : k === 5 ? INK : BORDER }} />{p}</span>
                  ))}
                </div>
                <div className="rounded-2xl p-4" style={{ background: CREAM }}>
                  <div className="text-[13px] mb-2" style={{ color: SEPIA }}>Câu mẫu · Part 5</div>
                  <div className="text-[17px] mb-3.5">Our premium day tour takes visitors to historic sites ------- the Aprico River.</div>
                  <div className="grid grid-cols-2 gap-2 text-[15px]">
                    {["(A) onto", "(B) since", "(C) inside", "(D) along"].map((o) => <span key={o} className="rounded-xl px-3.5 py-2.5" style={{ border: `1.5px solid ${BORDER}`, background: "#fff" }}>{o}</span>)}
                  </div>
                </div>
                <div className="rounded-2xl px-5 py-4 flex items-center gap-3.5 mt-auto" style={{ background: INK, color: CREAM }}>
                  <div className="font-bold text-[26px]" style={{ fontFamily: SERIF }}>500–650</div>
                  <div className="text-sm" style={{ color: "#E9DCCB" }}>Kết quả dạng khoảng điểm<br />kèm Part cần luyện nhất</div>
                </div>
                <Link href="/kiem-tra-trinh-do" className="no-underline text-center rounded-xl py-3 font-bold" style={{ color: "#8A3F17", border: `2px solid ${TERRA}` }}>Làm bài kiểm tra →</Link>
              </div>
            </div>
          </Reveal>
        </section>

        {/* ── 4 chương ────────────────────────────────────────────────────── */}
        <section style={{ background: BEIGE }}>
          <Reveal className="max-w-[1160px] mx-auto px-6 py-20">
            <H2 className="mb-7">Bốn chương trong cuốn sổ của bạn</H2>
            <ChapterShowcase />
          </Reveal>
        </section>

        {/* ── Tổng kết tuần + cột mốc ─────────────────────────────────────── */}
        <section style={{ background: CREAM }}>
          <Reveal className="max-w-[1160px] mx-auto px-6 py-20 flex flex-wrap gap-12 items-center">
            <div className="flex-[0_1_340px] mx-auto">
              <div className="lp-lift rounded-[26px] p-6" style={{ background: INK, color: CREAM, boxShadow: "0 26px 60px rgba(61,43,31,.25)" }}>
                <div className="flex justify-between text-[13px]" style={{ color: "#E9DCCB" }}><span>Tổng kết tuần · ví dụ</span><span>7/12–13/12</span></div>
                <div className="font-bold text-[46px] mt-2" style={{ fontFamily: SERIF }}>3h20</div>
                <div className="text-sm mb-4" style={{ color: "#E9DCCB" }}>học trong tuần · <span style={{ color: "#8FD3B0" }}>+40 phút</span></div>
                <div className="grid grid-cols-7 gap-1.5 mb-4" aria-hidden="true">
                  {[1, 1, 0, 1, 1, 1, 0].map((on, k) => <span key={k} className="h-7 rounded-md" style={{ background: on ? "#E8885C" : "#8A5A3C" }} />)}
                </div>
                <div className="grid grid-cols-2 gap-2.5 text-[13px]">
                  <div className="rounded-xl p-3" style={{ background: "#4E3A2C" }}><div className="text-[22px] font-bold">+15</div>điểm ước tính</div>
                  <div className="rounded-xl p-3" style={{ background: "#4E3A2C" }}><div className="text-[22px] font-bold">−40%</div>lỗi sót đuôi -ed</div>
                </div>
                <div className="mt-4 flex justify-between items-center text-[13px]">
                  <span style={{ color: "#E9DCCB" }}>TOEIC Diary</span>
                  <span className="rounded-full px-3 py-1.5 font-bold" style={{ background: "#E8885C", color: INK }}>Chia sẻ</span>
                </div>
              </div>
            </div>
            <div className="flex-[1_1_420px] min-w-0">
              <h2 className="m-0 mb-7 font-bold" style={{ fontFamily: SERIF, fontSize: "clamp(28px, 4vw, 38px)", lineHeight: 1.2 }}>Tuần nào cũng có trang tổng kết</h2>
              <ol className="list-none m-0 p-0 pl-[22px] flex flex-col gap-4.5" style={{ borderLeft: `2px dashed ${BORDER}` }}>
                {[["Hôm nay", "Part 3 lần đầu đạt 80%", BTN], ["2 tuần trước", "Tỉ lệ lỗi sót đuôi -ed giảm 40%", "#E8885C"], ["1 tháng trước", "Chuỗi 30 ngày học", "#E8885C"], ["Ngày đầu", "Đề đầu vào: 480 điểm", BORDER]].map(([when, what, c]) => (
                  <li key={what} className="relative mb-4">
                    <span className="absolute -left-[31px] top-1 w-4 h-4 rounded-full" style={{ background: c }} aria-hidden="true" />
                    <div className="text-[13px]" style={{ color: SEPIA }}>{when}</div>
                    <div className="font-semibold">{what}</div>
                  </li>
                ))}
              </ol>
            </div>
          </Reveal>
        </section>

        {/* ── Part 1–7 (khối từ khoá SEO) ─────────────────────────────────── */}
        <section id="part-1-7" style={{ background: BEIGE, scrollMarginTop: 60 }}>
          <Reveal className="max-w-[1160px] mx-auto px-6 py-[72px]">
            <H2 className="mb-8">Luyện thi TOEIC online đủ Part 1–7</H2>
            <div className="grid gap-4" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(240px, 100%), 1fr))" }}>
              {[
                ["/dictation", "Luyện nghe TOEIC Part 1–4", "Chép chính tả 4 cấp độ với audio đề ETS thật.", TERRA],
                ["/grammar", "Ngữ pháp TOEIC Part 5–6", "1.200+ câu, 11 chủ đề, giải thích từng đáp án.", "#5A52A0"],
                ["/reading-practice", "Đọc hiểu TOEIC Part 7", "Đoạn đơn, đôi, ba theo từng dạng câu hỏi.", "#2A7A5A"],
                ["/skills", "Đề ETS 2024 và ETS 2026", "Full test tính giờ, quy đổi điểm thang 990.", "#B06010"],
              ].map(([href, title, text, c]) => (
                <Link key={href} href={isLoggedIn ? href : "/auth/register"} className="lp-lift no-underline block rounded-[18px] p-5" style={{ background: CREAM, color: INK, borderTop: `4px solid ${c}` }}>
                  <h3 className="text-[17px] m-0 mb-1.5">{title}</h3>
                  <p className="m-0 text-sm" style={{ color: SEPIA }}>{text}</p>
                </Link>
              ))}
            </div>
          </Reveal>
        </section>

        {/* ── Kết quả học viên ────────────────────────────────────────────── */}
        <section style={{ background: CREAM }}>
          <Reveal className="max-w-[1160px] mx-auto px-6 py-[72px]">
            <H2 className="mb-8">Kết quả thật của học viên</H2>
            <div className="grid gap-6" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(280px, 100%), 1fr))" }}>
              {CERTS.map((c) => (
                <figure key={c.name} className="lp-lift m-0 rounded-[18px] overflow-hidden bg-white" style={{ border: `1px solid ${BORDER}` }}>
                  <div className="relative overflow-hidden flex items-center justify-center" style={{ aspectRatio: "3 / 2", background: BEIGE }}>
                    {c.portrait ? (
                      <Image src={c.img} alt={`Chứng chỉ TOEIC ${c.score} điểm của học viên ${c.name}`} width={1080} height={1920} sizes="(max-width: 768px) 60vw, 240px"
                        style={{ height: "150%", width: "auto", transform: "rotate(-90deg)" }} />
                    ) : (
                      <Image src={c.img} alt={`Chứng chỉ TOEIC ${c.score} điểm của học viên ${c.name}`} fill sizes="(max-width: 768px) 100vw, 380px" style={{ objectFit: "cover" }} />
                    )}
                  </div>
                  <figcaption className="py-3.5 px-[18px] flex justify-between items-center">
                    <span><strong>{c.name}</strong><br /><span className="text-[13px]" style={{ color: SEPIA }}>Nghe {c.listening} · Đọc {c.reading}</span></span>
                    <span className="font-bold text-[30px]" style={{ fontFamily: SERIF, color: BTN }}>{c.score}</span>
                  </figcaption>
                </figure>
              ))}
            </div>

            <h3 className="text-center text-xl font-bold mt-14 mb-6" style={{ fontFamily: SERIF }}>Học viên nhắn báo điểm</h3>
            <div className="grid gap-6 items-start" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(260px, 100%), 1fr))" }}>
              {MESSAGES.map((m) => (
                <figure key={m.name} className="lp-lift m-0 rounded-[18px] overflow-hidden bg-white mx-auto w-full max-w-[360px]" style={{ border: `1px solid ${BORDER}` }}>
                  <Image src={m.img} width={m.w} height={m.h} sizes="(max-width: 768px) 90vw, 360px" className="w-full h-auto block"
                    alt={`Tin nhắn học viên ${m.name} báo đạt ${m.score} điểm TOEIC`} />
                  <figcaption className="py-3.5 px-[18px] flex justify-between items-center gap-3" style={{ borderTop: `1px solid ${BORDER}` }}>
                    <span><strong>{m.name}</strong><br /><span className="text-[13px]" style={{ color: SEPIA }}>{m.note}</span></span>
                    <span className="font-bold text-[30px]" style={{ fontFamily: SERIF, color: BTN }}>{m.score}</span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </Reveal>
        </section>

        {/* ── Bảng giá ────────────────────────────────────────────────────── */}
        <section id="bang-gia" style={{ background: BEIGE, scrollMarginTop: 64 }}>
          <Reveal className="max-w-[1000px] mx-auto px-6 py-[72px]">
            {hasPlan ? (
              <TuLuyenPlans status={planStatus} />
            ) : (
              <>
                <H2 className="mb-2">Gói Tự luyện</H2>
                <p className="text-center text-sm mt-0 mb-8" style={{ color: SEPIA }}>Chỉ từ {fmtVnd(cheapest)}/tháng · gia hạn sớm được cộng nối tiếp</p>
                <div className="grid gap-4 mb-5" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(min(240px, 100%), 1fr))" }}>
                  {PLANS.map((p) => {
                    const rec = !!p.recommended;
                    return (
                      <div key={p.months} className="relative rounded-[20px] p-6 flex flex-col gap-1" style={rec ? { background: INK, color: CREAM } : { background: CREAM, border: `1px solid ${BORDER}` }}>
                        {rec && <span className="absolute -top-3 left-6 rounded-full px-3 py-1 text-xs font-bold" style={{ background: "#E8885C", color: INK }}>Khuyên dùng</span>}
                        <h3 className="text-base m-0">{p.label}</h3>
                        <div className="font-bold text-[34px]" style={{ fontFamily: SERIF }}>{fmtVnd(p.price)}</div>
                        <div className="text-[13px]" style={{ color: rec ? "#E9DCCB" : SEPIA }}>{p.months > 1 ? `~${fmtVnd(perMonth(p))}/tháng` : "Thử sức 30 ngày"}</div>
                        <Link href={`/course/khoa-0?plan=${p.months}`} className="no-underline text-center rounded-xl py-3 mt-4 font-bold"
                          style={rec ? { background: "#E8885C", color: INK } : { border: `2px solid ${TERRA}`, color: "#8A3F17" }}>
                          Chọn gói {p.label}
                        </Link>
                      </div>
                    );
                  })}
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[480px] text-sm rounded-[18px] overflow-hidden border-collapse" style={{ background: CREAM, border: `1px solid ${BORDER}` }}>
                    <thead>
                      <tr style={{ background: "#EFE4D6" }}>
                        <th scope="col" className="text-left py-3 px-[18px]">Nhật ký</th>
                        <th scope="col" className="py-3">Dùng thử</th>
                        <th scope="col" className="py-3">Gói Tự luyện</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[
                        ["Lịch học, chuỗi ngày, kết quả, tổng kết tuần", "✓", "✓"],
                        ["Điểm ước tính, bản đồ năng lực", "xem mờ", "✓"],
                        ["Nhật ký lỗi, thói quen học, bài theo điểm yếu", "xem mờ", "✓"],
                        ["Thời gian luyện bài", "120 phút", "Không giới hạn"],
                        ["AI chấm Writing/Speaking", "–", "20 bài/tháng"],
                      ].map(([a, b, c], k) => (
                        <tr key={a} style={{ background: k % 2 ? "#FBF6EF" : undefined }}>
                          <th scope="row" className="text-left font-normal px-[18px] py-2.5">{a}</th>
                          <td className="text-center py-2.5" style={{ color: b === "✓" ? INK : SEPIA }}>{b}</td>
                          <td className="text-center py-2.5">{c}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
            <p className="text-center mt-5 mb-0 text-sm"><Link href="/course" className="font-semibold" style={{ color: "#A84F20" }}>Muốn có giáo viên kèm? Xem khoá học →</Link></p>
          </Reveal>
        </section>

        {/* ── FAQ ─────────────────────────────────────────────────────────── */}
        <section id="faq" style={{ background: CREAM, scrollMarginTop: 60 }}>
          <Reveal className="max-w-[780px] mx-auto px-6 py-[72px]">
            <H2 className="mb-7">Câu hỏi thường gặp</H2>
            <div className="flex flex-col gap-2.5">
              {FAQ.map((f) => (
                <details key={f.q} className="rounded-[14px] px-5 py-4" style={{ background: BEIGE }}>
                  <summary className="cursor-pointer"><h3 className="inline text-base m-0">{f.q}</h3></summary>
                  <p className="mt-2.5 mb-0 leading-relaxed" style={{ color: SEPIA }}>{f.a}</p>
                </details>
              ))}
            </div>
          </Reveal>
        </section>

        {/* ── CTA cuối ────────────────────────────────────────────────────── */}
        <section style={{ background: INK, color: CREAM }}>
          <div className="max-w-[720px] mx-auto px-6 py-[72px] text-center">
            <h2 className="m-0 mb-6" style={{ fontFamily: HAND, fontSize: "clamp(32px, 5vw, 44px)", fontWeight: 600 }}>Trang đầu tiên đang chờ bạn viết.</h2>
            <Link href={startHref} className="no-underline inline-block rounded-xl px-7 py-4 font-bold" style={{ background: "#E8885C", color: INK }}>{startLabel}</Link>
            <p className="mt-4 mb-0 text-sm" style={{ color: "#E9DCCB" }}>Không cần thẻ · Không tự động trừ tiền · Đăng nhập bằng Google</p>
          </div>
        </section>
      </main>

      {/* Màu chữ mờ mặc định của theme quá nhạt trên nền kem (Lighthouse: tương phản 2.6) */}
      <div style={{ ["--text-muted" as string]: "#6B4C2A", ["--border" as string]: "#D9C9B8" }}>
        <Footer />
      </div>
      <StickyCta href={startHref} />
    </div>
  );
}
