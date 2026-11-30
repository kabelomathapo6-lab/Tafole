import type { Metadata } from "next";
import { StaffManager } from "@/components/manager/staff-manager";

export const metadata: Metadata = { title: "Staff | Tafole" };

export default function StaffPage() {
  return (
    <main className="flex flex-col gap-6">
      <h1 className="font-display text-[26px] leading-8 font-bold">Staff</h1>
      <StaffManager />
    </main>
  );
}
