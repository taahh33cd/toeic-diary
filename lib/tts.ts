/**
 * Xin audio phát âm từ /api/tts. Trả chuỗi base64 MP3, hay null nếu không lấy
 * được (chưa cấu hình khoá, lỗi mạng, upstream hỏng) — chỗ gọi tự rơi xuống
 * Web Speech của trình duyệt.
 *
 * Đi đường GET để CDN cache theo đoạn chữ: cùng một từ thì lượt sau không chạm
 * tới function nữa. Chuỗi dài quá query string thì mới quay về POST.
 */

/** Giới hạn an toàn cho query string (URL tổng thường chịu được ~2 KB). */
const MAX_GET_LENGTH = 1200;

export async function fetchTtsBase64(text: string): Promise<string | null> {
  const trimmed = text.trim();
  if (!trimmed) return null;

  try {
    const res =
      trimmed.length <= MAX_GET_LENGTH
        ? await fetch(`/api/tts?text=${encodeURIComponent(trimmed)}`)
        : await fetch("/api/tts", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ text: trimmed }),
          });
    if (!res.ok) return null;
    const { audioContent } = (await res.json()) as { audioContent?: string };
    return audioContent ?? null;
  } catch {
    return null;
  }
}
