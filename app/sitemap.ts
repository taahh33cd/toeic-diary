import type { MetadataRoute } from "next";
import { LEGAL_PATHS, SITE_URL } from "@/lib/legal/info";
import { LANDING_PATHS } from "@/lib/seo/landing-links";
import { SAMPLE_PATHS } from "@/lib/seo/dictation-samples";

/**
 * Chỉ liệt kê trang công khai (khách xem được không cần đăng nhập).
 * Thêm trang công khai mới (trang đích, blog…) thì thêm vào đây.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE_URL}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/course`, changeFrequency: "monthly", priority: 0.8 },
    { url: `${SITE_URL}/kiem-tra-trinh-do`, changeFrequency: "monthly", priority: 0.8 },
    ...LANDING_PATHS.map((path) => ({
      url: `${SITE_URL}${path}`,
      changeFrequency: "monthly" as const,
      priority: 0.9,
    })),
    ...SAMPLE_PATHS.map((path) => ({
      url: `${SITE_URL}${path}`,
      changeFrequency: "yearly" as const,
      priority: 0.7,
    })),
    ...LEGAL_PATHS.map((path) => ({
      url: `${SITE_URL}${path}`,
      changeFrequency: "yearly" as const,
      priority: 0.3,
    })),
  ];
}
