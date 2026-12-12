import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";

/**
 * Số liệu cho Tổng quan web admin (/hq).
 *
 * "Hoạt động" = có ít nhất một lượt làm bài / ôn từ ở bất kỳ tính năng nào
 * trong ngày (giờ Việt Nam). Gom từ các bảng lượt làm bài vì XP không ghi
 * ngữ pháp, luyện đề, đọc…
 *
 * Chỉ tính học viên thật: role = student, bỏ tài khoản TEST. Admin/GV không tính.
 */

export const RANGES = [7, 30, 90] as const;
export type RangeDays = (typeof RANGES)[number];

export const FEATURE_LABEL: Record<string, string> = {
  dictation: "Dictation",
  vocab: "Sổ từ vựng",
  grammar: "Ngữ pháp",
  test: "Luyện đề",
  reading: "Đọc hiểu",
  subskills: "Subskills",
  shadow: "Shadowing",
  writing_speaking: "Writing/Speaking",
  homework: "Nộp bài tập",
};

// Cột "without time zone" lưu giờ UTC → đổi về timestamptz cho đồng nhất.
const ACT = Prisma.sql`
  act AS (
    SELECT user_id, created_at AT TIME ZONE 'UTC' AS at, 'dictation' AS f FROM dictation_attempts
    UNION ALL SELECT user_id, created_at AT TIME ZONE 'UTC', 'dictation' FROM xp_events
      WHERE source IN ('dictation_lesson', 'dictation_perfect', 'dictation_high_score')
    UNION ALL SELECT user_id, created_at AT TIME ZONE 'UTC', 'vocab' FROM xp_events
      WHERE source IN ('vocab_review', 'vocab_game', 'vocab_master')
    UNION ALL SELECT user_id, started_at, 'vocab' FROM vocab_quiz_sessions
    UNION ALL SELECT user_id, created_at, 'grammar' FROM grammar_attempts
    UNION ALL SELECT user_id, started_at AT TIME ZONE 'UTC', 'test' FROM full_test_attempts
    UNION ALL SELECT user_id, started_at AT TIME ZONE 'UTC', 'test' FROM part_practice_attempts
    UNION ALL SELECT user_id, created_at AT TIME ZONE 'UTC', 'reading' FROM reading_attempts
    UNION ALL SELECT user_id, created_at, 'reading' FROM post_reading_attempts
    UNION ALL SELECT user_id, created_at, 'subskills' FROM subskill_attempts
    UNION ALL SELECT user_id, created_at AT TIME ZONE 'UTC', 'subskills' FROM ipa_attempts
    UNION ALL SELECT user_id, created_at AT TIME ZONE 'UTC', 'shadow' FROM shadow_events
    UNION ALL SELECT user_id, created_at AT TIME ZONE 'UTC', 'writing_speaking' FROM skill_submissions
    UNION ALL SELECT user_id, created_at AT TIME ZONE 'UTC', 'homework' FROM xp_events
      WHERE source = 'homework_submit'
  ),
  real AS (
    SELECT id FROM profiles WHERE role = 'student' AND coalesce(student_code, '') <> 'TEST'
  ),
  a AS (
    SELECT act.user_id, (act.at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date AS d, act.f
    FROM act JOIN real ON real.id = act.user_id
  )`;

/** Ngày hôm nay theo giờ VN, dạng yyyy-mm-dd. */
export function todayVn(now = new Date()): string {
  return new Date(now.getTime() + 7 * 3600_000).toISOString().slice(0, 10);
}

function addDays(day: string, n: number): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

const n = (v: unknown) => Number(v ?? 0);

export type Segment = "class" | "khoa0" | "free";

export interface Overview {
  range: RangeDays;
  from: string;
  to: string;
  prevFrom: string;
  prevTo: string;
  active: { now: number; prev: number; today: number };
  signups: { now: number; prev: number };
  revenue: { now: number; prev: number; orders: number };
  pendingOrders: number;
  subs: { active: number; expiring7: number; lifetime: number };
  daily: { day: string; users: number }[];
  features: { key: string; label: string; users: number; events: number }[];
  funnel: { signups: number; tried: number; ordered: number; paid: number };
  atRisk: { name: string; segment: Segment; lastDay: string; daysAgo: number }[];
  library: {
    published: number;
    drafts: number;
    addsNow: number;
    addsPrev: number;
    top: { id: string; title: string; adds: number }[];
  };
}

type Gated = "active" | "signups" | "daily" | "features" | "library" | "revenue" | "pendingOrders" | "subs" | "funnel" | "atRisk";
/** Bản trả cho trình duyệt: phần người xem không có quyền là null. */
export type OverviewView = Omit<Overview, Gated> & { [K in Gated]: Overview[K] | null } & { isOwner: boolean };

export async function getOverview(range: RangeDays): Promise<Overview> {
  const to = todayVn();
  const from = addDays(to, -(range - 1));
  const prevTo = addDays(from, -1);
  const prevFrom = addDays(prevTo, -(range - 1));
  const dFrom = Prisma.sql`${from}::date`;
  const dPrevFrom = Prisma.sql`${prevFrom}::date`;
  const dPrevTo = Prisma.sql`${prevTo}::date`;
  const dTo = Prisma.sql`${to}::date`;
  // Đổi ngày VN → mốc UTC để lọc cột timestamp (UTC, không múi giờ)
  const utc = (day: Prisma.Sql) => Prisma.sql`((${day})::timestamp - interval '7 hours')`;

  const [activeRows, dailyRows, featureRows, signupRows, revenueRows, pending, subsRows, funnelRows, riskRows, libRows, topRows] =
    await Promise.all([
      prisma.$queryRaw<{ now: bigint; prev: bigint; today: bigint }[]>`
        WITH ${ACT}
        SELECT count(DISTINCT user_id) FILTER (WHERE d >= ${dFrom}) AS now,
               count(DISTINCT user_id) FILTER (WHERE d BETWEEN ${dPrevFrom} AND ${dPrevTo}) AS prev,
               count(DISTINCT user_id) FILTER (WHERE d = ${dTo}) AS today
        FROM a WHERE d >= ${dPrevFrom}`,
      prisma.$queryRaw<{ d: Date; users: bigint }[]>`
        WITH ${ACT}
        SELECT d, count(DISTINCT user_id) AS users FROM a WHERE d >= ${dFrom} GROUP BY d`,
      prisma.$queryRaw<{ f: string; users: bigint; events: bigint }[]>`
        WITH ${ACT}
        SELECT f, count(DISTINCT user_id) AS users, count(*) AS events
        FROM a WHERE d >= ${dFrom} GROUP BY f`,
      prisma.$queryRaw<{ now: bigint; prev: bigint }[]>`
        SELECT count(*) FILTER (WHERE created_at >= ${utc(dFrom)}) AS now,
               count(*) FILTER (WHERE created_at >= ${utc(dPrevFrom)} AND created_at < ${utc(dFrom)}) AS prev
        FROM profiles
        WHERE role = 'student' AND coalesce(student_code, '') <> 'TEST' AND created_at >= ${utc(dPrevFrom)}`,
      prisma.$queryRaw<{ now: bigint | null; prev: bigint | null; orders: bigint }[]>`
        SELECT sum(amount) FILTER (WHERE paid_at >= ${utc(dFrom)}) AS now,
               sum(amount) FILTER (WHERE paid_at >= ${utc(dPrevFrom)} AND paid_at < ${utc(dFrom)}) AS prev,
               count(*) FILTER (WHERE paid_at >= ${utc(dFrom)}) AS orders
        FROM course_purchases WHERE status = 'paid' AND paid_at >= ${utc(dPrevFrom)}`,
      prisma.coursePurchase.count({ where: { status: { in: ["pending", "submitted"] } } }),
      prisma.$queryRaw<{ active: bigint; expiring7: bigint; lifetime: bigint }[]>`
        SELECT count(*) FILTER (WHERE premium_until > now()) AS active,
               count(*) FILTER (WHERE premium_until > now() AND premium_until <= now() + interval '7 days') AS expiring7,
               count(*) FILTER (WHERE 0 = ANY(enrolled_courses)) AS lifetime
        FROM profiles WHERE role = 'student' AND coalesce(student_code, '') <> 'TEST'`,
      // Phễu Khoá 0: tài khoản tự đăng ký (không có mã HV lớp) trong kỳ
      prisma.$queryRaw<{ signups: bigint; tried: bigint; ordered: bigint; paid: bigint }[]>`
        WITH ${ACT},
        s AS (
          SELECT id FROM profiles
          WHERE role = 'student' AND student_code IS NULL AND created_at >= ${utc(dFrom)}
        )
        SELECT count(*) AS signups,
          count(*) FILTER (WHERE EXISTS (SELECT 1 FROM a WHERE a.user_id = s.id)) AS tried,
          count(*) FILTER (WHERE EXISTS (SELECT 1 FROM course_purchases c WHERE c.user_id = s.id AND c.course_id = 0)) AS ordered,
          count(*) FILTER (WHERE EXISTS (SELECT 1 FROM course_purchases c WHERE c.user_id = s.id AND c.course_id = 0 AND c.status = 'paid')) AS paid
        FROM s`,
      // Sắp bỏ cuộc: lần hoạt động cuối cách đây 3–30 ngày
      prisma.$queryRaw<{ name: string | null; student_code: string | null; premium_until: Date | null; enrolled_courses: number[]; last: Date }[]>`
        WITH ${ACT},
        last AS (SELECT user_id, max(d) AS last FROM a GROUP BY user_id)
        SELECT p.display_name AS name, p.student_code, p.premium_until, p.enrolled_courses, l.last
        FROM last l JOIN profiles p ON p.id = l.user_id
        WHERE l.last BETWEEN ${dTo} - 30 AND ${dTo} - 3
        ORDER BY l.last DESC
        LIMIT 50`,
      prisma.$queryRaw<{ published: bigint; drafts: bigint; adds_now: bigint; adds_prev: bigint }[]>`
        WITH lib AS (SELECT id FROM vocab_decks WHERE library_status IS NOT NULL)
        SELECT
          (SELECT count(*) FROM vocab_decks WHERE library_status = 'published' AND (publish_at IS NULL OR publish_at <= now())) AS published,
          (SELECT count(*) FROM vocab_decks WHERE library_status = 'draft') AS drafts,
          (SELECT count(*) FROM vocab_decks c WHERE c.cloned_from IN (SELECT id FROM lib)
             AND (c.created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date >= ${dFrom}) AS adds_now,
          (SELECT count(*) FROM vocab_decks c WHERE c.cloned_from IN (SELECT id FROM lib)
             AND (c.created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date BETWEEN ${dPrevFrom} AND ${dPrevTo}) AS adds_prev`,
      prisma.$queryRaw<{ id: string; title: string; adds: bigint }[]>`
        SELECT g.id, g.title, count(*) AS adds
        FROM vocab_decks c JOIN vocab_decks g ON g.id = c.cloned_from
        WHERE g.library_status IS NOT NULL AND (c.created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date >= ${dFrom}
        GROUP BY g.id, g.title ORDER BY adds DESC LIMIT 5`,
    ]);

  const byDay = new Map(dailyRows.map((r) => [r.d.toISOString().slice(0, 10), n(r.users)]));
  const daily = Array.from({ length: range }, (_, i) => {
    const day = addDays(from, i);
    return { day, users: byDay.get(day) ?? 0 };
  });

  const featMap = new Map(featureRows.map((r) => [r.f, r]));
  const features = Object.keys(FEATURE_LABEL)
    .map((key) => ({
      key,
      label: FEATURE_LABEL[key],
      users: n(featMap.get(key)?.users),
      events: n(featMap.get(key)?.events),
    }))
    .sort((x, y) => y.users - x.users || y.events - x.events);

  const now = Date.now();
  const segOf = (r: { student_code: string | null; premium_until: Date | null; enrolled_courses: number[] }): Segment =>
    r.student_code ? "class" : (r.premium_until && r.premium_until.getTime() > now) || r.enrolled_courses?.length ? "khoa0" : "free";
  const toDate = new Date(`${to}T00:00:00Z`).getTime();

  const a0 = activeRows[0];
  const s0 = signupRows[0];
  const r0 = revenueRows[0];
  const sub0 = subsRows[0];
  const f0 = funnelRows[0];
  const l0 = libRows[0];

  return {
    range,
    from,
    to,
    prevFrom,
    prevTo,
    active: { now: n(a0?.now), prev: n(a0?.prev), today: n(a0?.today) },
    signups: { now: n(s0?.now), prev: n(s0?.prev) },
    revenue: { now: n(r0?.now), prev: n(r0?.prev), orders: n(r0?.orders) },
    pendingOrders: pending,
    subs: { active: n(sub0?.active), expiring7: n(sub0?.expiring7), lifetime: n(sub0?.lifetime) },
    daily,
    features,
    funnel: { signups: n(f0?.signups), tried: n(f0?.tried), ordered: n(f0?.ordered), paid: n(f0?.paid) },
    atRisk: riskRows.map((r) => {
      const lastDay = r.last.toISOString().slice(0, 10);
      return {
        name: r.name || "(chưa đặt tên)",
        segment: segOf(r),
        lastDay,
        daysAgo: Math.round((toDate - new Date(`${lastDay}T00:00:00Z`).getTime()) / 86400_000),
      };
    }),
    library: {
      published: n(l0?.published),
      drafts: n(l0?.drafts),
      addsNow: n(l0?.adds_now),
      addsPrev: n(l0?.adds_prev),
      top: topRows.map((t) => ({ id: t.id, title: t.title, adds: n(t.adds) })),
    },
  };
}
