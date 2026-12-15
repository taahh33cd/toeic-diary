import JoinRoom from "@/components/vocab/hw/JoinRoom";

export const metadata = { title: "Vào phòng ôn tập", robots: { index: false } };

export default async function JoinCodePage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <JoinRoom initialCode={code} />;
}
