import { notFound, redirect } from "next/navigation";

const VALID_TYPES = ["single", "double", "triple"];

/** Danh sách bài theo loại giờ nằm ngay ở trang tổng quan (tab). Giữ route cho link cũ. */
export default async function ReadingTypeListPage({ params }: { params: Promise<{ type: string }> }) {
  const { type } = await params;
  if (!VALID_TYPES.includes(type)) notFound();
  redirect(`/reading-practice?tab=${type}`);
}
