/**
 * Content access control — freemium + Gói Tự luyện (Khoá 0) subscription.
 *
 * Exempt users (unlimited access, no timer):
 *  - admin or teacher (role-based)
 *  - internal student (has a studentCode assigned by a teacher)
 *  - enrolled in a paid course (enrolledCourses non-empty; 0 = legacy lifetime Khoá 0)
 *  - active Gói Tự luyện subscriber (premiumUntil in the future)
 *
 * Free users: get FREE_LIMIT_SECONDS (120 min) of cumulative usage.
 * After that, canAccessContent returns false until they subscribe.
 * An expired subscriber falls back to the free rules: history stays readable,
 * new practice is gated once the free minutes are used up.
 */

export const FREE_LIMIT_SECONDS = 7200; // 120 minutes

export interface AccessProfile {
  role: string;
  studentCode: string | null;
  enrolledCourses: number[];
  freeUsageSeconds?: number;
  premiumUntil?: Date | string | null;
}

/** True while the Gói Tự luyện subscription is running. */
export function hasActiveSubscription(profile: AccessProfile | null | undefined): boolean {
  if (!profile?.premiumUntil) return false;
  return new Date(profile.premiumUntil).getTime() > Date.now();
}

/** Returns true if this user is permanently exempt from the usage timer. */
export function isUsageExempt(profile: AccessProfile | null | undefined): boolean {
  if (!profile) return false;
  if (profile.role === "admin" || profile.role === "teacher") return true;
  if (profile.studentCode !== null) return true; // HV internal
  if (profile.enrolledCourses.length > 0) return true; // paid course
  return hasActiveSubscription(profile);
}

/**
 * True for users whose plan includes a teacher (manual grading, re-grade
 * requests, no monthly AI-grading cap): staff, internal students and Khoá 1–3.
 * Gói Tự luyện (Khoá 0, lifetime or subscription) is self-study only.
 */
export function hasTeacherSupport(profile: AccessProfile | null | undefined): boolean {
  if (!profile) return false;
  if (profile.role === "admin" || profile.role === "teacher") return true;
  if (profile.studentCode !== null) return true;
  return profile.enrolledCourses.some((c) => c !== 0);
}

/** Returns true if the user can access gated content right now. */
export function canAccessContent(profile: AccessProfile | null | undefined): boolean {
  if (!profile) return false;
  if (isUsageExempt(profile)) return true;
  return (profile.freeUsageSeconds ?? 0) < FREE_LIMIT_SECONDS;
}
