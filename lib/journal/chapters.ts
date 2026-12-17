/**
 * 5 "chương" của cuốn sổ /journal.
 *
 * Các trang journal được gom thành 5 chương để điều hướng bớt rối — URL giữ
 * nguyên nên link/bookmark cũ không vỡ. Dùng chung cho tab chương (desktop)
 * và bottom nav (mobile) để hai nơi không bao giờ lệch nhau.
 *
 * Một route có thể chia thành nhiều mục bằng ?tab= (Nhật ký lỗi, Paraphrase,
 * Đặt lịch) — trang đọc tham số này để quyết định mục đang xem, nên không cần
 * thanh tab riêng bên trong và link chia sẻ được.
 *
 * /journal/error-log và /journal/booking chỉ là redirect sang scores/schedule
 * nên không có mặt ở đây; link cũ vẫn chạy như trước.
 *
 * /journal/attempts (Luyện đề) đã gộp vào trang Kết quả; route con
 * /journal/attempts/[id] (xem lại một lượt) được coi là thuộc trang Kết quả
 * qua PATH_ALIASES để chương + mục vẫn sáng đúng chỗ.
 *
 * /journal/vocab (Nhiệm vụ) đã gộp vào /journal/vocab (cột trái); route cũ
 * chỉ còn chuyển hướng.
 */

import {
  IconHome, IconScore, IconJournal, IconVocab,
  IconSchedule, IconFee, IconSettings,
  IconProgress, IconTrophy, IconErrorLog, IconBooking,
} from "@/components/journal/Icons";

type IconFn = (props: { size?: number; className?: string }) => React.ReactElement;

export type ChapterPage = {
  /** Đường dẫn đầy đủ, có thể kèm ?tab=. */
  href: string;
  /** Pathname dùng để so khớp (href bỏ phần query). */
  pathname: string;
  labelVi: string;
  labelEn: string;
  Icon: IconFn;
  /** Khớp đúng pathname thay vì theo tiền tố (chỉ /journal cần). */
  exact?: boolean;
  /** Giá trị ?tab= của trang dùng nhiều mục trong cùng một route. */
  tab?: string;
};

export type Chapter = {
  id: string;
  labelVi: string;
  labelEn: string;
  Icon: IconFn;
  pages: ChapterPage[];
};

export const CHAPTERS: Chapter[] = [
  {
    id: "today",
    labelVi: "Hôm nay",
    labelEn: "Today",
    Icon: IconHome,
    pages: [
      { href: "/journal", pathname: "/journal", labelVi: "Hôm nay", labelEn: "Today", Icon: IconHome, exact: true },
    ],
  },
  {
    id: "progress",
    labelVi: "Tiến độ",
    labelEn: "Progress",
    Icon: IconScore,
    pages: [
      { href: "/journal/scores", pathname: "/journal/scores", labelVi: "Kết quả", labelEn: "Results", Icon: IconScore },
      { href: "/journal/scores?tab=errorlog", pathname: "/journal/scores", tab: "errorlog", labelVi: "Nhật ký lỗi", labelEn: "Error log", Icon: IconErrorLog },
      { href: "/journal/scores?tab=paraphrase", pathname: "/journal/scores", tab: "paraphrase", labelVi: "Paraphrase", labelEn: "Paraphrase", Icon: IconJournal },
      { href: "/journal/errors", pathname: "/journal/errors", labelVi: "Lỗi tự ghi", labelEn: "Auto error log", Icon: IconErrorLog },
      { href: "/journal/habits", pathname: "/journal/habits", labelVi: "Thói quen", labelEn: "Habits", Icon: IconProgress },
      { href: "/journal/recap", pathname: "/journal/recap", labelVi: "Tổng kết", labelEn: "Weekly recap", Icon: IconJournal },
      { href: "/journal/progress", pathname: "/journal/progress", labelVi: "Bài tập", labelEn: "Homework", Icon: IconProgress },
      { href: "/journal/achievements", pathname: "/journal/achievements", labelVi: "Thành tựu", labelEn: "Achievements", Icon: IconTrophy },
    ],
  },
  {
    id: "notebook",
    labelVi: "Sổ ghi",
    labelEn: "Notebook",
    Icon: IconVocab,
    pages: [
      { href: "/journal/vocab", pathname: "/journal/vocab", labelVi: "Học hôm nay", labelEn: "Daily study", Icon: IconVocab },
      { href: "/journal/submissions", pathname: "/journal/submissions", labelVi: "Bài nộp", labelEn: "Submissions", Icon: IconJournal },
    ],
  },
  {
    id: "plan",
    labelVi: "Lịch học",
    labelEn: "Schedule",
    Icon: IconSchedule,
    pages: [
      { href: "/journal/schedule", pathname: "/journal/schedule", labelVi: "Lịch học", labelEn: "Schedule", Icon: IconSchedule },
      { href: "/journal/schedule?tab=booking", pathname: "/journal/schedule", tab: "booking", labelVi: "Đặt lịch", labelEn: "Booking", Icon: IconBooking },
    ],
  },
  {
    id: "admin",
    labelVi: "Hành chính",
    labelEn: "Admin",
    Icon: IconFee,
    pages: [
      { href: "/journal/fee", pathname: "/journal/fee", labelVi: "Học phí", labelEn: "Fees", Icon: IconFee },
      { href: "/journal/settings", pathname: "/journal/settings", labelVi: "Cài đặt", labelEn: "Settings", Icon: IconSettings },
    ],
  },
];

/**
 * Nhật ký tự học — tài khoản chưa có mã học viên (Gói Tự luyện, dùng thử).
 * Không có phần cần giáo viên: lịch học, đặt lịch, học phí, BTVN.
 */
export const SELF_CHAPTERS: Chapter[] = [
  CHAPTERS[0],
  {
    id: "progress",
    labelVi: "Tiến độ",
    labelEn: "Progress",
    Icon: IconScore,
    pages: [
      { href: "/journal/scores", pathname: "/journal/scores", labelVi: "Kết quả", labelEn: "Results", Icon: IconScore },
      { href: "/journal/errors", pathname: "/journal/errors", labelVi: "Nhật ký lỗi", labelEn: "Error log", Icon: IconErrorLog },
      { href: "/journal/habits", pathname: "/journal/habits", labelVi: "Thói quen", labelEn: "Habits", Icon: IconProgress },
      { href: "/journal/recap", pathname: "/journal/recap", labelVi: "Tổng kết", labelEn: "Weekly recap", Icon: IconJournal },
      { href: "/journal/achievements", pathname: "/journal/achievements", labelVi: "Thành tựu", labelEn: "Achievements", Icon: IconTrophy },
    ],
  },
  CHAPTERS[2],
  {
    id: "account",
    labelVi: "Tài khoản",
    labelEn: "Account",
    Icon: IconSettings,
    pages: [
      { href: "/journal/account", pathname: "/journal/account", labelVi: "Gói & mục tiêu", labelEn: "Plan & goal", Icon: IconFee },
      { href: "/journal/settings", pathname: "/journal/settings", labelVi: "Cài đặt", labelEn: "Settings", Icon: IconSettings },
    ],
  },
];

export type ChapterSet = "enrolled" | "self";
export function chaptersFor(set: ChapterSet): Chapter[] {
  return set === "self" ? SELF_CHAPTERS : CHAPTERS;
}

/** Route không có mục riêng trên thanh điều hướng → mục mà nó thuộc về. */
const PATH_ALIASES: Array<[prefix: string, target: string]> = [
  ["/journal/attempts", "/journal/scores"],
];

function normalizePath(pathname: string): string {
  for (const [prefix, target] of PATH_ALIASES) {
    if (pathname === prefix || pathname.startsWith(prefix + "/")) return target;
  }
  return pathname;
}

function pageMatches(page: ChapterPage, rawPathname: string, tab?: string | null): boolean {
  const pathname = normalizePath(rawPathname);
  const pathOk = page.exact
    ? pathname === page.pathname
    : pathname === page.pathname || pathname.startsWith(page.pathname + "/");
  if (!pathOk) return false;
  // Trang chia nhiều mục trong cùng route: mục gốc khớp khi URL không có ?tab=
  return page.tab ? tab === page.tab : !tab;
}

/** Chương đang mở theo pathname. Trả null khi ở route journal lạ. */
export function activeChapter(rawPathname: string, chapters: Chapter[] = CHAPTERS): Chapter | null {
  const pathname = normalizePath(rawPathname);
  // Chỉ xét pathname: chương không đổi khi học viên nhảy giữa các ?tab=.
  for (const ch of chapters) {
    if (ch.pages.some((p) => pageMatches(p, pathname, undefined) || p.pathname === pathname)) {
      return ch;
    }
  }
  return null;
}

/**
 * Badge của trang /journal/vocab (gồm cả Nhiệm vụ): số bài thầy giao chưa làm;
 * làm hết bài thì là số từ đến hạn ôn. Desktop và mobile dùng chung.
 */
export function vocabPageBadge(b: { taskCount: number; vocabDueCount: number }): number | null {
  if (b.taskCount > 0) return b.taskCount;
  return b.vocabDueCount > 0 ? b.vocabDueCount : null;
}

export { pageMatches };
