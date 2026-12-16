# Đổi ngôn ngữ giao diện, đợt 1 — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Phần nền VI/EN + Journal dịch xong (chưa bật cho học viên cho tới khi chủ web duyệt bảng dịch).

**Architecture:** Cookie `ui_locale` (+ `profiles.ui_locale`) → `getLocale(area)` trên server, qua `EN_READY` / cookie xem trước `ui_preview`; `LocaleProvider` nhận locale từ layout; `t(vi, en)` viết cạnh nhau.

**Tech Stack:** Next 16.2 (`cookies()` async), Prisma 7, `node --test`, TypeScript compiler API cho script soát.

**Spec:** `docs/superpowers/specs/2026-12-16-ui-language-design.md`

## Global Constraints
- Mặc định VI; AreaNav luôn EN; nội dung bài học, chữ do giáo viên/học viên viết giữ nguyên.
- Khu không nằm trong `EN_READY` (và không có cookie `ui_preview=1`) luôn VI.
- Công tắc chỉ hiện khi `EN_READY` có ít nhất một khu hoặc đang xem trước.

## Review Focus
- Cookie lạ (`ui_locale=fr`) → VI. (Task 1 test)
- Đổi ngôn ngữ xong trang không nháy VI→EN: server đọc cookie. (Task 4 kiểm tay)
- Sang máy khác: post-login đặt cookie theo hồ sơ. (Task 2)
- Ngày tháng EN dùng `en-US`. (Task 1 test `fmtDate`)
- Chữ tiếng Việt mới lọt vào khu đã bật EN → `npm test` đỏ. (Task 3)

---

### Task 1: lib/i18n (thuần) + test
`lib/i18n/locale.ts`: `type Locale`, `parseLocale(raw): Locale`, `EN_READY: AreaId[]`, `effectiveLocale(pref, area, preview): Locale`, `tFor(locale): T`, `fmtDate(d, locale, opts)`. Test trong `lib/i18n/locale.test.ts`.

### Task 2: Lưu lựa chọn
Cột `profiles.ui_locale` (migration 033), `PATCH /api/me/locale` (ghi hồ sơ + cookie 1 năm), `GET /api/me/locale/preview?on=1|0` (cookie xem trước, chuyển về /journal), post-login đặt cookie từ hồ sơ. `lib/i18n/server.ts`: `getLocale(area)`.

### Task 3: Script soát
`scripts/i18n/check-untranslated.ts` (file của khu trong `EN_READY` + danh sách file Journal; bỏ qua comment, đối số của `t()`, dòng có `// i18n-ignore`), `scripts/i18n/export-pairs.ts` → `docs/i18n/pairs.csv`.

### Task 4: Provider + công tắc
`LocaleProvider` nhận `locale`, `enabled`; `setLocale` gọi API + `router.refresh()`. Menu tài khoản + Cài đặt có công tắc; bỏ `LanguageToggle`. Journal layout truyền locale.

### Task 5: Dịch Journal (theo nhóm, commit từng nhóm)
Bìa + chương + trang Hôm nay → Tiến độ (scores, results, errors, habits, recap, progress, achievements) → Sổ ghi (vocab, submissions) → Lịch học, Học phí, Tài khoản, Cài đặt → các component còn lại. Chạy `check-untranslated --area journal` tới khi sạch.

### Task 6: Xuất bảng, deploy, xem trước
`export-pairs` → gửi chủ web; deploy (Journal chưa vào `EN_READY`); kiểm bằng TEST + cookie xem trước ở 1280 và 390px.
