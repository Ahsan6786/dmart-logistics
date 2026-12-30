import React, { Suspense } from "react";
import { AppShell } from "@/components/layout/AppShell";

export default function ErpLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#F7F8FA]" />}>
      <AppShell>{children}</AppShell>
    </Suspense>
  );
}
