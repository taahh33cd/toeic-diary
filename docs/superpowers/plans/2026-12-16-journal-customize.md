# Tuỳ chỉnh nhật ký nâng cấp — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tên cuốn sổ, 26 bộ màu + tự phối 3 màu, kiểu giấy, chữ tiêu đề — chỉ cho tài khoản Khoá 0 trở lên.

**Architecture:** Logic thuần (`lib/journal/prefs.ts`, `theme-presets.ts`) tính tuỳ chỉnh hiệu lực + biến CSS; layout server chọn prefs hiệu lực theo `isUsageExempt`; context client cho xem trước; API PATCH lưu jsonb.

**Tech Stack:** Next 16.2 App Router, React 19, Prisma 7 + Supabase Postgres, `node --test` (type stripping).

**Spec:** `docs/superpowers/specs/2026-12-16-journal-customize-design.md`

## Global Constraints
- Quyền = `isUsageExempt(profile)`; không có quyền → `DEFAULT_PREFS` (warm, lines, hand, không tên). Dữ liệu đã lưu không bị xoá.
- `bookName` trim, ≤32 ký tự, bỏ ký tự xuống dòng/điều khiển; rỗng = không đặt.
- Màu tự phối: `#RRGGBB` (chuẩn hoá chữ hoa); sai → về preset mặc định.
- `journal_prefs` rỗng → đọc `journal_theme` cũ làm preset.

## Review Focus
- JSON rác / sai kiểu trong DB hoặc body (mảng, số, id preset lạ) → về mặc định, không crash. (Task 1 test)
- Tên toàn khoảng trắng / có `\n` / 200 ký tự → rỗng / bỏ xuống dòng / cắt 32. (Task 1 test)
- Gói hết hạn có prefs đã lưu → layout hiện mặc định, prefs vẫn trong DB. (Task 1 test `effectivePrefs`)
- Nền tự phối tối → chữ sáng, đặt cờ tối để xanh/đỏ đổi sáng. (Task 1 test `themeVars`)
- Rời trang Cài đặt khi chưa lưu → cuốn sổ về bản đã lưu. (Task 4, kiểm tay)

---

### Task 1: Logic thuần + preset
**Files:** Create `lib/journal/theme-presets.ts`, `lib/journal/prefs.ts`, `lib/journal/prefs.test.ts`; Modify `package.json` (thêm file test vào script `test`).

**Produces:**
- `PRESETS: PresetMeta[]` — `{ id, label, group: "Cơ bản"|"Pastel Ấm"|"Pastel Lạnh"|"Tối"|"Đậm", header, accent, paper, text, isNew? }`; `PRESET_VARS: Record<string, Record<string,string>>` cho 18 bộ cũ (chép nguyên từ ThemeProvider).
- `type JournalPrefs`, `DEFAULT_PREFS`, `BOOK_NAME_MAX = 32`.
- `parsePrefs(raw: unknown): JournalPrefs`, `effectivePrefs(stored: unknown, legacyTheme: string|null, canCustomize: boolean): JournalPrefs`, `deriveVars(header, accent, paper): Record<string,string>`, `themeVars(p: JournalPrefs): { vars: Record<string,string>; dark: boolean }`, `contrastRatio(a, b): number`, `fontStack(f): string`.

- [ ] Test: parsePrefs(null/[]/42/{color:{kind:"preset",id:"nope"}}) → DEFAULT_PREFS; bookName `"  a\nb  "` → `"a b"`, 200 ký tự → 32; custom màu `"#abc"` → default, `"#a1b2c3"` → `"#A1B2C3"`; paper/font lạ → bỏ.
- [ ] Test: effectivePrefs(custom, null, false) → DEFAULT_PREFS; (null, "ocean", true) → preset ocean; (null, "ocean", false) → default.
- [ ] Test: themeVars preset warm = PRESET_VARS.warm (+ `--accent-on-dark`); preset mới & custom có đủ khoá của warm; custom paper `#101010` → `dark: true`, `--text-primary` sáng (lum > 0.6).
- [ ] Chạy `npm test` → FAIL; viết code; chạy lại → PASS; commit.

### Task 2: DB + API
**Files:** Create `prisma/manual-migrations/032_journal_prefs.sql`, `app/api/journal/prefs/route.ts`; Modify `prisma/schema.prisma` (`journalPrefs Json? @map("journal_prefs")`); Delete `app/api/journal/theme/route.ts`.
- [ ] Áp SQL `ALTER TABLE profiles ADD COLUMN IF NOT EXISTS journal_prefs JSONB;` qua Supabase MCP; `npx prisma generate`.
- [ ] PATCH: 401 chưa đăng nhập; 403 khi `!isUsageExempt`; lưu `parsePrefs(body)`; trả `{ ok, prefs }`.
- [ ] `npx tsc --noEmit` sạch; commit.

### Task 3: Hiển thị trong sổ
**Files:** Modify `components/journal/ThemeProvider.tsx`, `app/(student)/journal/layout.tsx`, `app/globals.css`; Create `components/journal/JournalAreaBrand.tsx`.
- Context: `{ saved, preview, canCustomize, setPreview(p), save(): Promise<boolean>, discard() }`. Wrapper gắn vars + `data-journal-paper`, `data-journal-dark`, `--font-hand` theo `preview`.
- Layout chọn thêm `role, enrolledCourses, premiumUntil, journalPrefs`; truyền `effectivePrefs(...)`; bìa dùng `--accent-on-dark` thay `#FF7A3D`; `JournalAreaBrand` đọc `preview.bookName`.
- CSS: `[data-journal-paper=grid|dots|plain]` trên `.journal-paper`; rule xanh/đỏ tối đổi sang `[data-journal-dark]`.
- [ ] tsc sạch; chạy dev, đăng nhập TEST, sổ hiện y như cũ; commit.

### Task 4: Trang Cài đặt
**Files:** Create `components/journal/settings/AppearanceSettings.tsx`; Modify `app/(student)/journal/settings/page.tsx`; Delete `components/journal/ThemePickerModal.tsx`, `components/journal/ThemePicker.tsx`.
- Giống mockup: tên sổ (+3 gợi ý), tab Bộ màu / Tự phối (3 color input, cảnh báo khi `contrastRatio(accent, paper) < 2.2`), kiểu giấy, chữ tiêu đề, Lưu, Khôi phục mặc định. Không quyền: 🔒, nút → `/course/khoa-0`; `expired` → dòng gia hạn. Unmount → `discard()`.
- [ ] Kiểm tay với TEST (desktop + 390px): đổi từng mục, Lưu, reload giữ nguyên; rời trang chưa lưu thì về cũ; commit.

### Task 5: Deploy
- [ ] `npm test`, `npx tsc --noEmit`, `npm run lint` (file đã sửa), `npm run build`.
- [ ] Push nhánh làm việc + `main`; chờ Vercel; kiểm live bằng TEST.
