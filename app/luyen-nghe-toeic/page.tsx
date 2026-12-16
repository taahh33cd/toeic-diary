import { SeoLanding, landingMetadata } from "@/components/landing/SeoLanding";

const SLUG = "luyen-nghe-toeic";
export const metadata = landingMetadata(SLUG);

export default function Page() {
  return <SeoLanding slug={SLUG} />;
}
