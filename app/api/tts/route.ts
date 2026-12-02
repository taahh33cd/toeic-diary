import { NextRequest, NextResponse } from "next/server";

/**
 * TTS — Google Cloud Text-to-Speech Neural2-F
 *
 * GET  /api/tts?text=...   ← dùng cái này (xem lib/tts.ts)
 * POST /api/tts  { text }  ← giữ cho chuỗi dài, không nhét vừa query string
 *
 * Trả { audioContent: string } — MP3 mã base64.
 *
 * Vì sao có bản GET: cùng một từ thì audio y hệt nhau, nhưng POST thì CDN
 * không cache được nên mỗi lần bấm loa là một lượt gọi function. Bản GET kèm
 * Cache-Control dài để CDN của Vercel giữ lại — từ thứ hai trở đi không chạm
 * tới function nữa.
 *
 * Requires env var: GOOGLE_TTS_KEY
 * Voice: en-US-Neural2-F — clear American English female
 */

const TTS_URL = "https://texttospeech.googleapis.com/v1/text:synthesize";

/** Audio của một đoạn chữ không bao giờ đổi — giữ thật lâu. */
const CACHE_HEADERS = {
  "Cache-Control": "public, max-age=86400, s-maxage=31536000, immutable",
};

async function synthesize(text: string, cacheable: boolean) {
  const trimmed = text.trim();
  if (!trimmed) {
    return NextResponse.json({ error: "text required" }, { status: 400 });
  }

  const apiKey = process.env.GOOGLE_TTS_KEY;
  if (!apiKey) {
    // Graceful degradation — client sẽ fallback về Web Speech API
    return NextResponse.json({ error: "TTS not configured" }, { status: 503 });
  }

  const res = await fetch(`${TTS_URL}?key=${apiKey}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      input: { text: trimmed },
      voice: { languageCode: "en-US", name: "en-US-Neural2-F" },
      audioConfig: { audioEncoding: "MP3" },
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    console.error("[/api/tts] Google TTS error:", res.status, errText);
    return NextResponse.json({ error: "TTS upstream error" }, { status: 502 });
  }

  // Google TTS trả về { audioContent: base64 } trực tiếp
  const { audioContent } = await res.json();

  return NextResponse.json(
    { audioContent },
    cacheable ? { headers: CACHE_HEADERS } : undefined,
  );
}

export async function GET(request: NextRequest) {
  const text = request.nextUrl.searchParams.get("text");
  if (!text) {
    return NextResponse.json({ error: "text required" }, { status: 400 });
  }
  return synthesize(text, true);
}

export async function POST(request: NextRequest) {
  const { text } = (await request.json().catch(() => ({}))) as { text?: string };

  if (!text || typeof text !== "string" || text.trim().length === 0) {
    return NextResponse.json({ error: "text required" }, { status: 400 });
  }

  return synthesize(text, false);
}
