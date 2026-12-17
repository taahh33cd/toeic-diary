# Thiết kế: Bản đọc mẫu Speaking Q1–2 bằng giọng Azure Bree HD

Mockup: `docs/mockups/q12-sample-voice.html`

## Mục đích

HV luyện Speaking Q1–2 (Read a text aloud) cần một bản đọc mẫu giọng người bản xứ tự nhiên để nghe, nhại theo và tự đối chiếu: phát âm, trọng âm, ngắt nghỉ, nhấn nhá, ngữ điệu. Hiện nút "Nghe bản đọc mẫu" dùng `speechSynthesis` của trình duyệt (`components/skills/exam/SpeakingRunner.tsx`, `speakSample`): giọng máy, mỗi thiết bị một kiểu, không dùng làm chuẩn được.

## Mục tiêu

1. **Màn 1 – Nghe mẫu lúc chuẩn bị** (chỉ chế độ luyện tập): phát audio Bree; highlight từ đang đọc; dấu `/` ở chỗ Bree ngắt hơi thật; tốc độ 1× / 0.75× / 0.5× (giữ cao độ); bấm vào một từ thì phát từ đầu câu chứa từ đó.
2. **Màn 2 – Đọc theo mẫu từng câu**: dùng lại bộ Shadow (`components/practice/shadow/`): từng câu / cả bài, nghe mẫu, ghi âm, so sánh (mẫu → mình), đường ngữ điệu của mẫu và giọng HV chồng lên nhau, phím tắt. Mở từ màn 1 và từ màn xem lại (review) sau khi trả lời.
3. **Màn 3 – Admin duyệt**: `admin/speaking-samples` liệt kê mọi đoạn Q1–2; mỗi đoạn có nghe, trạng thái (Chưa có audio / Chưa duyệt / Đã duyệt), Sinh / Sinh lại, Duyệt, sửa "cách đọc" cho từ khó.

## Ngoài phạm vi / không làm

- Công cụ tự do cho HV dán chữ bất kỳ (phương án B).
- Writing.
- Chọn nhiều giọng: chỉ một giọng là Bree.
- Chế độ thi thử: không có bản mẫu (giữ như hiện tại).
- AI chấm điểm phát âm của HV.
- Lưu tiến độ Shadow cho Q1–2 lên server hoặc tính streak: chỉ giữ trên trình duyệt (không truyền `lessonId`).

**Thất bại dù vẫn "chạy":** mốc từ lệch khiến highlight chạy trước/sau giọng; ngắt sai chỗ; HV phải chờ lâu ở lần nghe đầu mà không thấy gì; tốn tiền Azure ngoài dự kiến.

## Ràng buộc

- Giọng: Azure **Bree Dragon HD Latest**. Tên ID chính xác (dạng `en-US-Bree:DragonHDLatestNeural`) phải xác nhận qua API danh sách giọng của Azure khi có khoá. Đặt trong hằng số, không rải khắp code.
- Giọng HD **không trả sự kiện mốc từ (word boundary)** và chỉ hỗ trợ một phần SSML. Vì vậy mốc từ lấy bằng cách chạy **Azure Speech-to-Text (fast transcription, có mốc từng từ)** trên chính file audio vừa sinh, rồi khớp về các từ hiển thị.
- Env (Vercel, cả 2 project): `AZURE_SPEECH_KEY`, `AZURE_SPEECH_REGION`. Region phải có giọng HD (đề xuất East US). Thiếu khoá thì giữ đường cũ `speechSynthesis` để không vỡ trang.
- Chỉ sinh audio cho các đoạn có trong `Q12_TESTS` (`lib/skills/speaking-q1-2.ts`), tra theo `testSlug + n`. Không bao giờ nhận chữ tự do từ client, nên không bị lạm dụng tốn tiền.
- Next.js 16.2.3: đọc `node_modules/next/dist/docs/` trước khi viết route và page.
- Deploy theo AGENTS.md: kiểm tra local (test, type check) rồi push `main` một lần khi xong.

## Các phương án đã cân nhắc

| Phương án | Đánh đổi | Kết luận |
|---|---|---|
| **A. Gắn vào đề Q1–2, sinh lần đầu rồi lưu** | Gần như miễn phí, giáo viên duyệt được; chỉ đọc được đề có sẵn | **Đã chọn** (chủ dự án) |
| B. Công cụ tự do kiểu NaturalReaders | Linh hoạt; tốn tiền theo lượt, không kiểm được chất lượng | Không làm |
| Google Chirp 3 HD / ElevenLabs / OpenAI | Google: chủ dự án muốn tự nhiên hơn; hai hãng còn lại tốn phí gói | Chủ dự án chọn Azure Bree HD |
| Màn 2: trình phát mới viết riêng vs **dùng lại Shadow** | Viết mới thì gọn nhưng mất ghi âm và so sánh | **Dùng lại Shadow** (quyết định của Claude) |

## Thiết kế

### Dữ liệu

Bảng mới `q12_sample_audio` (manual migration `033_q12_sample_audio.sql` + model Prisma):

| cột | ý nghĩa |
|---|---|
| `id` | uuid |
| `test_slug`, `n` | đoạn nào (unique cùng nhau) |
| `text_hash` | sha256 của (voice + chữ gửi đi đọc). Chữ đề đổi thì hash lệch, coi như chưa có audio |
| `voice` | ID giọng |
| `audio_url` | MP3 trên Supabase Storage, bucket `audio`, path `q12/<test_slug>-q<n>-<hash8>.mp3` |
| `duration` | giây |
| `word_timings` | `[[start,end],…]` theo `splitDisplayWords(text)`, giống `Sentence.wordTimings` |
| `say_as` | Json `{ "Dr.": "Doctor" }`: cách đọc do admin sửa |
| `status` | `draft` \| `approved` |
| `created_at`, `approved_at`, `approved_by` | |

### Sinh audio (server)

`lib/tts/azure.ts`:

1. Chữ gửi đọc = text đề sau khi thay `say_as`. Bọc SSML tối thiểu: `<speak><voice name=…>…</voice></speak>`, đầu ra MP3 24 kHz.
2. Gọi Azure TTS REST.
3. Gọi Azure fast transcription trên file đó để lấy mốc từng từ.
4. Khớp các từ STT về `splitDisplayWords(text)`: chuẩn hoá chữ thường, bỏ dấu câu, cho phép lệch kiểu `Dr.`↔`Doctor`, `3`↔`three`; từ không khớp được thì nội suy từ hai bên.
5. Upload lên Storage (service role) và upsert dòng với `status=draft`.

Route `GET /api/skills/q12-sample?test=…&n=…`:
- Có dòng khớp `text_hash`: trả `{ audioUrl, duration, wordTimings, status }`.
- Chưa có: sinh (lần đầu mất vài giây), lưu, rồi trả. Hai người bấm cùng lúc thì nhờ unique constraint chỉ một bản được ghi; người kia đọc lại dòng.
- Lỗi hoặc thiếu khoá: trả 503, client rơi về `speechSynthesis`.
- Gating giống trang đề (bộ đề `free` hoặc HV đã mở khoá).

Admin API (`requireGrader`): `POST …/regenerate`, `POST …/approve`, `PUT …/say-as` (lưu rồi sinh lại, trạng thái về `draft`).

HV vẫn nghe được bản `draft`: duyệt là để giáo viên kiểm tra, không chặn HV.

### Màn 1 (SpeakingRunner, pha `prep`, luyện tập)

- `speakSample` đổi sang thẻ `<audio>` phát `audioUrl`. Dùng `playbackRate` với `preservesPitch` (mặc định bật) cho 0.75× / 0.5×.
- Đoạn văn hiển thị theo từ; từ đang đọc lấy bằng `activeWordIndex(wordTimings, currentTime)` (`lib/shadow/timing.ts`).
- Dấu `/`: khoảng lặng giữa hai từ liên tiếp ≥ ~250 ms (ngưỡng chỉnh sau khi nghe thật), cộng mọi ranh giới câu.
- Nút "Đọc theo mẫu từng câu" mở màn 2.
- Đang tải lần đầu thì nút hiện "Đang chuẩn bị giọng mẫu…".

### Màn 2 (dùng lại Shadow)

- Tách đoạn thành câu (theo `. ? !`, không tách ở `Dr.`, `Mr.`, `a.m.`…). `startTime`/`endTime` mỗi câu lấy từ mốc từ đầu và cuối; `wordTimings` cắt theo câu.
- `ShadowSection` hiện gắn với dictation (part, nhãn A/B/C, câu ⭐, CTA). Thêm một biến thể (prop hoặc tách lõi) cho Q1–2: không có part/option tag, không có ⭐, không lưu server.
- **Đường ngữ điệu mẫu đo từ audio Bree** (dùng `analyzeSamples` trong `lib/shadow/voice.ts` trên đoạn audio của câu), thay đường đoán theo luật. Đường giọng HV vẽ chồng lên như hiện nay. Từ đậm/nhạt (nhấn) vẫn theo luật `analyzeProsody`.
- Hiển thị: overlay toàn màn trong ExamShell; trên điện thoại thì full screen.

### Màn 3 (admin)

`app/(teacher)/admin/speaking-samples/page.tsx` theo khuôn `admin/shadow`. Bảng: Bộ đề · Q · thể loại + đầu đoạn · ▶ nghe (kèm highlight để kiểm mốc từ) · trạng thái · Sinh / Sinh lại / Duyệt · "Cách đọc" (danh sách cặp từ → cách đọc). Thêm link vào menu admin.

### Kiểm thử

Thêm test `node --test` cho các hàm thuần: tách câu, khớp từ STT ↔ từ hiển thị, tìm chỗ ngắt, hash. Thêm chúng vào `npm test`. Thử trên trình duyệt với tài khoản `TEST`: đủ 3 màn trên desktop và mobile. Kiểm tra highlight khớp giọng bằng tai.

## Quyết định của Claude (chủ dự án duyệt lại)

- Lưu MP3 trên Supabase Storage bucket `audio` (đã dùng cho audio đề nghe).
- Mốc từ lấy bằng Azure STT, vì giọng HD không trả word boundary.
- HV nghe được cả bản chưa duyệt.
- Q1–2 Shadow không lưu tiến độ và không tính streak.
- Ngưỡng ngắt hơi ~250 ms; chỉnh lại sau khi nghe thật.
- Nhấn từ (đậm/nhạt) vẫn theo luật, chỉ đường cao độ lấy từ audio.

## Việc chủ dự án cần làm trước khi code chạy được

Tạo tài khoản Azure → tạo tài nguyên **Speech** ở region **East US** (gói F0 hoặc S0) → đưa `AZURE_SPEECH_KEY`, `AZURE_SPEECH_REGION` vào Vercel cho cả 2 project (web và admin). Giọng HD nhiều khả năng tính phí (vài cent cho toàn bộ đề). Gói F0 có giới hạn: nếu F0 không cho dùng giọng HD thì cần S0.
