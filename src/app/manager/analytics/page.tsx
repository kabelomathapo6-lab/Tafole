import type { Metadata } from "next";
import { AnalyticsDashboard } from "@/components/manager/analytics-dashboard";

export const metadata: Metadata = {
  title: "Analytics | Tafole",
};

export default function AnalyticsPage() {
  return (
    <main>
      <AnalyticsDashboard />
    </main>
  );
}