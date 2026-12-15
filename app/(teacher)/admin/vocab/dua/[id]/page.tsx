import RaceScreen from "@/components/admin/vocab/RaceScreen";

export const metadata = { title: "Màn đua ôn tập" };

export default async function RacePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <RaceScreen id={id} />;
}
