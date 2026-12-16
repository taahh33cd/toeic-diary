import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { LEGAL_PATHS, SITE_URL } from "@/lib/legal/info";
import { LANDING_PATHS } from "@/lib/seo/landing-links";
import { SAMPLE_PATHS } from "@/lib/seo/dictation-samples";

const PROTECTED_PREFIXES = ["/test", "/vocabulary", "/progress"];

function isAdminRole(role?: string) {
  return role === "admin" || role === "teacher";
}

function roleHome(role?: string) {
  if (role === "staff") return "/hq";
  return isAdminRole(role) ? "/admin" : "/journal";
}

const STUDENT_URL =
  process.env.NEXT_PUBLIC_STUDENT_URL ?? 'https://toeicdiary.com'

// Web admin (/hq) chạy chung bản deploy với web giáo viên. Nếu gắn thêm một tên
// miền riêng cho nó (vd toeic-hq.vercel.app) thì trên tên miền đó "/" dẫn vào
// /hq; /admin vẫn mở để admin sang web giáo viên.
const HQ_HOST = process.env.HQ_HOST ?? 'toeic-hq.vercel.app'

// Tên miền cũ của web học viên. Chuyển hẳn (301) sang tên miền chính để Google
// không thấy 2 bản trùng nội dung. /api/* không qua proxy (xem matcher) nên
// webhook payOS và OAuth callback trên tên miền cũ vẫn chạy như trước.
const LEGACY_HOST = 'toeic-dictation-diary.vercel.app'

// Web admin (SITE_MODE=admin, admin.toeicdiary.com, tên miền HQ) không được lên Google.
function isAdminSite(request: NextRequest) {
  const host = request.headers.get('host') ?? ''
  return process.env.SITE_MODE === 'admin' || host.startsWith('admin.') || host === HQ_HOST
}

export async function proxy(request: NextRequest) {
  const res = await handle(request)
  if (isAdminSite(request)) res.headers.set('X-Robots-Tag', 'noindex, nofollow')
  return res
}

async function handle(request: NextRequest) {
  const { pathname } = request.nextUrl

  if (request.headers.get('host') === LEGACY_HOST) {
    const url = new URL(pathname + request.nextUrl.search, SITE_URL)
    if (url.hostname !== LEGACY_HOST) return NextResponse.redirect(url, 301)
  }

  // ── Domain separation ─────────────────────────────────────────────────────────
  if (process.env.SITE_MODE === 'admin') {
    const hqHost = request.nextUrl.hostname === HQ_HOST
    // Root "/" → vào thẳng admin dashboard (hoặc web admin trên tên miền HQ)
    if (pathname === '/') {
      const url = request.nextUrl.clone()
      url.pathname = hqHost ? '/hq' : '/admin'
      url.search = ''
      return NextResponse.redirect(url)
    }
    // Admin-only site: only /admin, /hq, /auth, /api, /invite allowed
    const allowed =
      pathname.startsWith('/admin') ||
      pathname === '/hq' || pathname.startsWith('/hq/') ||
      pathname.startsWith('/auth') ||
      pathname.startsWith('/api') ||
      pathname.startsWith('/invite')
    if (!allowed) return NextResponse.redirect(STUDENT_URL + pathname)
  } else if (pathname.startsWith('/admin') || pathname === '/hq' || pathname.startsWith('/hq/')) {
    // Student site: hide /admin and /hq completely (404, don't reveal they exist)
    return NextResponse.rewrite(new URL('/not-found', request.url))
  }

  // ── Trang giới thiệu: không cần biết là ai ───────────────────────────────────
  // /home mở cho tất cả, kể cả admin đã đăng nhập (xem isPublicForAdmin ở cuối).
  // Mọi nhánh bên dưới đều không đụng tới /home, nên gọi getUser() ở đây chỉ tổ
  // tốn một lượt hỏi Supabase Auth cho mỗi lượt khách lạ và mỗi lượt bot crawl.
  if (pathname === "/home") return NextResponse.next({ request });

  // 4 trang chính sách: công khai như /home (Google OAuth, payOS, bot quảng cáo
  // phải đọc được khi chưa đăng nhập), và cũng không cần biết là ai.
  if (LEGAL_PATHS.includes(pathname)) return NextResponse.next({ request });

  // Trang đích SEO (lib/seo/landing-links.ts): tĩnh, công khai, không cần biết là ai.
  if (LANDING_PATHS.includes(pathname) || SAMPLE_PATHS.includes(pathname)) return NextResponse.next({ request });

  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // IMPORTANT: Do not add code between createServerClient and getClaims().
  // getClaims() kiểm chữ ký JWT ngay tại chỗ (project dùng khoá ES256, JWKS được
  // cache) thay vì hỏi Supabase Auth mỗi request như getUser() — bớt ~0.3–1s ở
  // mọi lần chuyển trang. Vẫn tự refresh phiên hết hạn. Trang/API cần chắc chắn
  // phiên chưa bị thu hồi thì tự gọi getUser() như cũ.
  const { data: claimsData } = await supabase.auth.getClaims();
  const claims = claimsData?.claims;
  const user = claims?.sub ? { id: claims.sub } : null;

  const role = (claims?.app_metadata as { role?: string } | undefined)?.role;

  function redirectTo(dest: string) {
    const url = request.nextUrl.clone();
    url.pathname = dest;
    url.search = "";
    return NextResponse.redirect(url);
  }

  // Trang chủ theo vai trò. Sub-admin ở web học viên (không có /hq) → sang web admin.
  function goHome(r?: string) {
    if (r === "staff" && process.env.SITE_MODE !== "admin") return NextResponse.redirect(`https://${HQ_HOST}/hq`);
    return redirectTo(roleHome(r));
  }

  // ── Root "/" ─────────────────────────────────────────────────────────────────
  // Khách (và Googlebot) thấy trang giới thiệu ngay tại "/" — không redirect, để
  // "/" là trang chủ chính thức (canonical của /home cũng trỏ về "/").
  if (pathname === "/") {
    if (!user) {
      const res = NextResponse.rewrite(new URL("/home", request.url));
      supabaseResponse.cookies.getAll().forEach((c) => res.cookies.set(c));
      return res;
    }
    return goHome(role);
  }

  // ── Auth pages: redirect logged-in users to their home ───────────────────────
  if (pathname === "/auth/login" || pathname === "/auth/register") {
    if (user) return goHome(role);
    return supabaseResponse;
  }

  // ── Web admin (/hq): chỉ admin, giáo viên không vào ─────────────────────────
  if (pathname === "/hq" || pathname.startsWith("/hq/")) {
    if (!user) {
      const url = request.nextUrl.clone();
      url.pathname = "/auth/login";
      url.search = "";
      return NextResponse.redirect(url);
    }
    if (role !== "admin" && role !== "staff") return redirectTo(roleHome(role));
    return supabaseResponse;
  }

  // ── Sub-admin (staff): chỉ dùng web admin /hq ────────────────────────────────
  if (user && role === "staff" && !pathname.startsWith("/auth/") && pathname !== "/home") {
    return goHome(role);
  }

  // ── Admin routes ─────────────────────────────────────────────────────────────
  if (pathname.startsWith("/admin")) {
    if (!user) {
      const url = request.nextUrl.clone();
      url.pathname = "/auth/login";
      url.search = "";
      return NextResponse.redirect(url);
    }
    if (!isAdminRole(role)) return redirectTo("/journal");
    return supabaseResponse;
  }

  // ── Student journal routes ───────────────────────────────────────────────────
  if (pathname.startsWith("/journal")) {
    if (!user) {
      const url = request.nextUrl.clone();
      url.pathname = "/auth/login";
      url.searchParams.set("next", pathname);
      return NextResponse.redirect(url);
    }
    if (isAdminRole(role)) return redirectTo("/admin");
    return supabaseResponse;
  }

  // ── Luyện đề: giữ nguyên trang đang mở để đăng nhập xong quay lại đúng đề ──
  // (layout /skills cũng chặn, nhưng layout không biết pathname nên chỉ về /skills)
  if (pathname.startsWith("/skills") && !user) {
    const url = request.nextUrl.clone();
    url.pathname = "/auth/login";
    url.search = "";
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }

  // ── Other protected routes (test, vocabulary, progress) ─────────────────────
  const isProtected = PROTECTED_PREFIXES.some((prefix) =>
    pathname.startsWith(prefix)
  );
  if (isProtected && !user) {
    const url = request.nextUrl.clone();
    url.pathname = "/auth/login";
    url.searchParams.set("redirectTo", pathname);
    return NextResponse.redirect(url);
  }

  // ── Admin logged in → redirect away from any non-admin route ─────────────────
  // Allow: /auth/* (logout/OAuth), /home (public landing)
  if (user && isAdminRole(role)) {
    const isPublicForAdmin =
      pathname.startsWith("/auth/") || pathname === "/home";
    if (!isPublicForAdmin) return redirectTo("/admin");
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon\\.ico|icon\\.svg|icon\\.png|sw\\.js|manifest\\.json|offline|api/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|mp3|mp4|woff2?|ttf|eot)).*)",
  ],
};
