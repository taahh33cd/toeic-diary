import { SeoLanding, landingMetadata } from "@/components/landing/SeoLanding";

const SLUG = "toeic-part-3";
export const metadata = landingMetadata(SLUG);

export default function Page() {
  return <SeoLanding slug={SLUG} />;
}
