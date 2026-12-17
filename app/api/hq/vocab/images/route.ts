import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { requireHq } from "@/lib/hq/access";
import { imageKeywords, pixabayOn, rehostImage, searchImages, type FoundImage } from "@/lib/vocab/image-search";

/**
 * Link ảnh Pixabay (pixabay.com/get/…) chỉ sống khoảng 24 giờ: ảnh Pixabay
 * được chọn phải tải ngay lên Cloudinary, không đợi tới lúc đăng bộ.
 */
async function giuAnh(a: FoundImage): Promise<FoundImage> {
  if (a.src !== "Pixabay") return a;
  const url = await rehostImage(a.url);
  return url ? { ...a, url } : a;
}

export const dynamic = "force-dynamic";

/** Tìm ảnh cho một từ khoá (khung đổi ảnh). */
export async function GET(req: NextRequest) {
  const gate = await requireHq();
  if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });
  const sp = new URL(req.url).searchParams;
  const q = (sp.get("q") ?? "").trim();
  const page = Math.min(5, Math.max(1, Number(sp.get("page")) || 1));
  if (!q || q.length > 80) return NextResponse.json({ error: "Từ khoá không hợp lệ" }, { status: 400 });
  const anh = await searchImages(q, page);
  return NextResponse.json({ anh, pixabay: pixabayOn() });
}

const rehostInput = z.object({ rehost: z.string().url().max(1000) });

const postInput = z.object({
  items: z
    .array(z.object({ word: z.string().trim().min(1).max(80), meaning: z.string().max(200).optional(), pos: z.string().max(20).optional() }))
    .min(1)
    .max(12),
});

/**
 * Gợi ý ảnh cho một loạt từ: AI đổi mỗi từ thành từ khoá dễ minh hoạ, tìm theo
 * từ khoá đầu (hụt thì thử các từ khoá sau, rồi chính từ đó), trả ảnh đầu tiên.
 * Máy khách gửi từng đợt nhỏ để hiện tiến độ.
 */
export async function POST(req: NextRequest) {
  const gate = await requireHq();
  if (!gate.ok) return NextResponse.json({ error: gate.error }, { status: gate.status });
  const body = await req.json().catch(() => null);
  // Một ảnh vừa được chọn trong khung đổi ảnh: tải lên Cloudinary
  const rh = rehostInput.safeParse(body);
  if (rh.success) {
    const url = await rehostImage(rh.data.rehost);
    return NextResponse.json({ url: url ?? rh.data.rehost, saved: !!url });
  }
  const parsed = postInput.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Dữ liệu không hợp lệ" }, { status: 400 });
  const { items } = parsed.data;

  const kws = await imageKeywords(items);
  const out = await Promise.all(
    items.map(async (it) => {
      const ds = [...new Set([...(kws[it.word] ?? []), it.word])];
      for (const q of ds) {
        const anh = await searchImages(q);
        if (anh.length) return { word: it.word, kws: kws[it.word] ?? [it.word], best: await giuAnh(anh[0]) };
      }
      return { word: it.word, kws: kws[it.word] ?? [it.word], best: null };
    })
  );
  return NextResponse.json({ items: out, pixabay: pixabayOn() });
}
