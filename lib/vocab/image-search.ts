import "server-only";
import crypto from "node:crypto";
import { GoogleGenAI } from "@google/genai";
import { getAdminDb } from "@/lib/firebase/admin";

/**
 * Tìm ảnh minh hoạ cho từ vựng: Pixabay (cần PIXABAY_API_KEY) rồi Openverse
 * (không cần key, chỉ lấy ảnh CC0 / phạm vi công cộng nên khỏi ghi công).
 *
 * Pexels đã ngừng cấp key mới (9/2026) nên không dùng nữa.
 *
 * Điều khoản Pixabay: phải cache kết quả 24 giờ và không được dẫn link ảnh lâu
 * dài — ảnh được chọn sẽ được tải lên Cloudinary lúc đăng bộ (rehostImage).
 */

export interface FoundImage {
  /** Ảnh cỡ vừa để hiện trên thẻ (~640px) */
  url: string;
  /** Ảnh nhỏ cho lưới chọn */
  thumb: string;
  src: "Pixabay" | "Openverse";
}

const PER_PAGE = 12;
const CACHE_MS = { Pixabay: 24 * 3600 * 1000, Openverse: 7 * 24 * 3600 * 1000 };

function khoa(s: string) {
  return s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "_").slice(0, 60) || "_";
}

async function docCache<T>(path: string, maxAge: number): Promise<T | null> {
  try {
    const snap = await getAdminDb().ref(path).get();
    if (!snap.exists()) return null;
    const v = snap.val() as { ts?: number; v?: T };
    if (!v?.ts || v.v === undefined || Date.now() - v.ts > maxAge) return null;
    return v.v;
  } catch {
    return null;
  }
}

async function ghiCache(path: string, v: unknown) {
  try {
    await getAdminDb().ref(path).set({ ts: Date.now(), v });
  } catch {
    /* cache trượt thì lần sau gọi lại */
  }
}

export function pixabayOn(): boolean {
  return !!process.env.PIXABAY_API_KEY;
}

async function pixabay(q: string, page: number): Promise<FoundImage[]> {
  const key = process.env.PIXABAY_API_KEY;
  if (!key) return [];
  const path = `img_cache/pixabay/${khoa(q)}_${page}`;
  const cached = await docCache<FoundImage[]>(path, CACHE_MS.Pixabay);
  if (cached) return cached;
  const u = new URL("https://pixabay.com/api/");
  u.searchParams.set("key", key);
  u.searchParams.set("q", q.slice(0, 100));
  u.searchParams.set("image_type", "all");
  u.searchParams.set("safesearch", "true");
  u.searchParams.set("per_page", String(PER_PAGE));
  u.searchParams.set("page", String(page));
  const res = await fetch(u, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`Pixabay ${res.status}`);
  const d = (await res.json()) as { hits?: { previewURL?: string; webformatURL?: string }[] };
  const out: FoundImage[] = (d.hits ?? [])
    .filter((h) => h.webformatURL)
    .map((h) => ({ url: h.webformatURL!, thumb: h.previewURL ?? h.webformatURL!, src: "Pixabay" as const }));
  void ghiCache(path, out);
  return out;
}

async function openverse(q: string, page: number): Promise<FoundImage[]> {
  const path = `img_cache/openverse2/${khoa(q)}_${page}`;
  const cached = await docCache<FoundImage[]>(path, CACHE_MS.Openverse);
  if (cached) return cached;
  const u = new URL("https://api.openverse.org/v1/images/");
  u.searchParams.set("q", q.slice(0, 100));
  u.searchParams.set("license", "cc0,pdm");
  u.searchParams.set("page_size", String(PER_PAGE));
  u.searchParams.set("page", String(page));
  u.searchParams.set("mature", "false");
  const res = await fetch(u, { signal: AbortSignal.timeout(8000), headers: { "User-Agent": "toeicdiary-vocab/1.0" } });
  if (!res.ok) throw new Error(`Openverse ${res.status}`);
  const d = (await res.json()) as { results?: { url?: string; thumbnail?: string }[] };
  const out: FoundImage[] = (d.results ?? [])
    .filter((r) => r.url && /^https:\/\//.test(r.url))
    // Bản gốc trên Flickr… có khi vài MB: dùng bản thu nhỏ (~600px) của Openverse cho thẻ
    .map((r) => ({ url: r.thumbnail ?? r.url!, thumb: r.thumbnail ?? r.url!, src: "Openverse" as const }));
  void ghiCache(path, out);
  return out;
}

/** Tìm ảnh cho một từ khoá: Pixabay trước, Openverse bù cho đủ. */
export async function searchImages(q: string, page = 1): Promise<FoundImage[]> {
  const [a, b] = await Promise.allSettled([pixabay(q, page), openverse(q, page)]);
  const px = a.status === "fulfilled" ? a.value : [];
  const ov = b.status === "fulfilled" ? b.value : [];
  if (a.status === "rejected") console.error("[image-search pixabay]", a.reason);
  if (b.status === "rejected") console.error("[image-search openverse]", b.reason);
  // Pixabay đẹp và đều hơn: lấy trước, Openverse bù phần còn lại
  return [...px.slice(0, 9), ...ov].slice(0, PER_PAGE);
}

// ─── AI gợi từ khoá ──────────────────────────────────────────────────────────

export interface WordIn {
  word: string;
  meaning?: string;
  pos?: string;
}

/**
 * Đổi mỗi từ thành 3 từ khoá tìm ảnh dễ minh hoạ. Từ cụ thể (invoice, tray)
 * giữ nguyên từ ở vị trí đầu; từ trừu tượng (procedure, evident) đổi thành
 * cảnh vật chụp được. Lỗi AI thì trả về chính từ đó — vẫn tìm được ảnh.
 */
export async function imageKeywords(items: WordIn[]): Promise<Record<string, string[]>> {
  const out: Record<string, string[]> = {};
  const can: WordIn[] = [];
  await Promise.all(
    items.map(async (it) => {
      const c = await docCache<string[]>(`img_kw/${khoa(it.word)}`, 90 * 24 * 3600 * 1000);
      if (c?.length) out[it.word] = c;
      else can.push(it);
    })
  );
  if (!can.length || !process.env.GEMINI_API_KEY) {
    for (const it of can) out[it.word] = [it.word];
    return out;
  }
  const prompt = `You help pick stock photos for English vocabulary flashcards (TOEIC learners in Vietnam).
For EACH item give exactly 3 short English image-search queries (1-4 words each) that would return a photo or illustration clearly showing the meaning.
- Concrete nouns: the first query is the word itself.
- Abstract words, verbs, adjectives, adverbs, phrases: describe a concrete, photographable scene (e.g. "procedure" -> "checklist steps office").
- No text-only images, no letters, no logos.
Items (word | Vietnamese meaning | part of speech):
${can.map((it) => `${it.word} | ${it.meaning ?? ""} | ${it.pos ?? ""}`).join("\n")}
Return ONLY JSON: {"items":[{"word":"<word exactly as given>","queries":["...","...","..."]}]}`;
  try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const r = await ai.models.generateContent({
      model: "gemini-2.5-flash-lite",
      contents: prompt,
      config: { responseMimeType: "application/json" },
    });
    const j = JSON.parse(r.text ?? "{}") as { items?: { word?: string; queries?: unknown }[] };
    for (const x of j.items ?? []) {
      const w = can.find((c) => c.word.toLowerCase() === String(x.word ?? "").toLowerCase());
      const qs = Array.isArray(x.queries) ? x.queries.filter((q): q is string => typeof q === "string" && !!q.trim()).map((q) => q.trim().slice(0, 60)).slice(0, 3) : [];
      if (w && qs.length) {
        out[w.word] = qs;
        void ghiCache(`img_kw/${khoa(w.word)}`, qs);
      }
    }
  } catch (e) {
    console.error("[image-search ai]", e instanceof Error ? e.message : e);
  }
  for (const it of can) if (!out[it.word]) out[it.word] = [it.word];
  return out;
}

// ─── Tải ảnh về Cloudinary ───────────────────────────────────────────────────

export function isRehosted(url: string): boolean {
  return /^https:\/\/res\.cloudinary\.com\//.test(url);
}

/**
 * Tải một ảnh (theo link) lên Cloudinary, trả link mới đã thu cỡ (~600px).
 * Thiếu cấu hình hoặc lỗi thì trả null — nơi gọi giữ link gốc.
 */
export async function rehostImage(url: string): Promise<string | null> {
  const cloud = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const secret = process.env.CLOUDINARY_API_SECRET;
  const preset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET;
  if (!cloud || (!(apiKey && secret) && !preset)) return null;
  const body = new URLSearchParams({ file: url, folder: "vocab-images" });
  if (apiKey && secret) {
    const timestamp = String(Math.round(Date.now() / 1000));
    const signature = crypto.createHash("sha1").update(`folder=vocab-images&timestamp=${timestamp}${secret}`).digest("hex");
    body.set("timestamp", timestamp);
    body.set("api_key", apiKey);
    body.set("signature", signature);
  } else body.set("upload_preset", preset!);
  try {
    const res = await fetch(`https://api.cloudinary.com/v1_1/${cloud}/image/upload`, {
      method: "POST",
      body,
      signal: AbortSignal.timeout(20000),
    });
    const d = (await res.json()) as { secure_url?: string; error?: { message?: string } };
    if (!res.ok || !d.secure_url) {
      console.error("[image-search rehost]", d.error?.message ?? res.status);
      return null;
    }
    // Thu cỡ khi phục vụ: rộng tối đa 600px, định dạng/chất lượng tự chọn
    return d.secure_url.replace("/image/upload/", "/image/upload/c_limit,w_600,q_auto,f_auto/");
  } catch (e) {
    console.error("[image-search rehost]", e instanceof Error ? e.message : e);
    return null;
  }
}
