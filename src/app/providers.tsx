"use client";

import { SessionProvider } from "next-auth/react";
import { HistoryProvider } from "@/components/HistoryProvider";
import { RunProvider } from "@/components/RunProvider";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <HistoryProvider>
        <RunProvider>{children}</RunProvider>
      </HistoryProvider>
    </SessionProvider>
  );
}
