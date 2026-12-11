import type { Metadata } from "next";
import { Dashboard } from "@/components/hq/Dashboard";

export const metadata: Metadata = { title: "Tổng quan" };

export default function HqHome() {
  return <Dashboard />;
}
