# Spec — QC subskills, nhóm theo triệu chứng, dashboard kỹ năng yếu

Chốt với chủ dự án ngày 2026-12-05.

## Thứ tự làm (mỗi phase deploy riêng lên `main`, kiểm bằng tài khoản `TEST`)
1. **Audit** — script soát máy 100% nội dung + chuyên môn đọc mẫu mỗi khu; sửa lỗi rõ ràng (sai đáp án, lệch cấp, thiếu dữ liệu). Báo cáo: `docs/subskills-audit.md`.
2. **Registry** — một chỗ khai metadata cho mọi subskill; build fail nếu route `/subskills/*` chưa khai. Hub `/subskills` nhóm theo **triệu chứng**.
3. **Dashboard** — khối "Bạn đang yếu gì · nên luyện gì" ở đầu `/subskills` + panel cho GV ở `/admin/students/[code]`.

## Registry (nguồn duy nhất cho hub, dashboard, roadmap)
Mỗi subskill khai: `parts` (L1–7, S, W), `bandMin/bandMax`, `symptoms[]`, mô tả tác dụng.
Nhãn hiển thị cho học viên: **dải điểm**, **part tăng điểm**, **triệu chứng chữa**.
Thêm subskill mới = thêm một mục registry → tự vào hub, dashboard, gợi ý. Thiếu mục → build fail.
Dùng chung với `lib/roadmap/catalog*` (không lập engine thứ hai).

## Nhóm triệu chứng (khởi điểm, chỉnh theo kết quả audit)
1. Nghe nhầm âm, từ quen mà nghe không ra — IPA, Chunking nghe
2. Nghe được từ nhưng không bắt ý câu hỏi (P2) — Part 2 theo loại câu hỏi
3. Hội thoại/bài nói dài bị trôi (P3–4) — Part 3 drills, Nghe sâu
4. Sai ngữ pháp, thì, từ nối (P5–6) — Part 5 thì, Connectors, Động từ BQT
5. Đọc chậm, hiểu câu dài sai (P6–7) — Dịch Anh–Việt, Chunking
6. P7 không biết tìm đáp án — Part 7 theo dạng câu hỏi
7. Có từ mà không bật ra câu (S&W) — Đặt câu nhanh
8. Nói ngắc ngứ, sai âm, sai nhịp (S Q1–2) — IPA, Chunking nói, Speaking P1
9. Không biết triển khai ý (mô tả/trả lời/viết luận) — Speaking P2–4, Writing P1–3

## Dashboard
- **Ai xem**: `isUsageExempt` (lib/access.ts). Free: bản mờ + nút mở bằng Khoá 0.
- **Nguồn dữ liệu**: FullTestAttempt.partScores, PartPracticeAttempt, SkillSubmission (band/điểm từng câu), kết quả trong subskill.
- **Trọng số thời gian**: 30 ngày gần nhất nặng nhất; điểm yếu tự rơi khỏi danh sách khi kết quả subskill cho thấy đã khắc phục.
- **Hiển thị**: danh sách xếp hạng 3–5 điểm yếu — bằng chứng (vd "Part 2: 14/25"), mức tăng ước tính, nút vào bài.
- **Chưa có dữ liệu**: trạng thái trống, kêu gọi làm full test L&R.
- **GV**: cùng bản đồ trên trang học viên trong `/admin`.

## Đã làm (code)
- Registry: `lib/subskills/registry.ts` · check: `scripts/subskills/check-registry.ts` (prebuild).
- Engine: `lib/subskills/weakness.ts` (thuần, dùng `diagnose()` của roadmap) · loader: `weakness-server.ts`.
- UI: `components/subskills/WeaknessPanel.tsx` — ở `/subskills` và `/admin/students/[code]` (API `.../weakness`).
- Luyện subskill gợi ý ≥3 lượt, trung bình ≥85 sau lần đo gần nhất → gắn "Đang tiến bộ", hạ ưu tiên.
