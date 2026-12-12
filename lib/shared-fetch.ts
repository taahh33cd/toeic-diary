/**
 * Gộp các lần gọi GET JSON trùng nhau ở phía client.
 *
 * Nhiều component cùng hỏi một endpoint lúc trang mở (badge nav + dashboard cùng
 * hỏi số từ đến hạn…) → trước đây mỗi nơi một request. Giờ: request đang bay thì
 * dùng chung, xong rồi thì dùng lại trong `maxAgeMs`. `force` bỏ qua cache (sau
 * khi dữ liệu vừa đổi, ví dụ vừa ôn từ).
 */
interface Entry {
  promise: Promise<unknown>;
  pending: boolean;
  at: number;
}

const cache = new Map<string, Entry>();

export function sharedJson<T>(url: string, opts: { maxAgeMs?: number; force?: boolean } = {}): Promise<T> {
  const { maxAgeMs = 0, force = false } = opts;
  const hit = cache.get(url);
  if (!force && hit && (hit.pending || Date.now() - hit.at < maxAgeMs)) return hit.promise as Promise<T>;

  const entry: Entry = { promise: Promise.resolve(), pending: true, at: Date.now() };
  entry.promise = fetch(url, { cache: "no-store" })
    .then(async (res) => {
      if (!res.ok) throw new Error(String(res.status));
      return res.json();
    })
    .then(
      (data) => {
        entry.pending = false;
        entry.at = Date.now();
        return data;
      },
      (err) => {
        // Lỗi thì không giữ lại: lần sau hỏi lại server.
        if (cache.get(url) === entry) cache.delete(url);
        throw err;
      },
    );
  cache.set(url, entry);
  return entry.promise as Promise<T>;
}
