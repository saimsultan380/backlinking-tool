"use client";

import { Suspense } from "react";
import { AppSidebar } from "@/components/shell/app-sidebar";
import { AppHeader } from "@/components/shell/app-header";
import { useAppContext } from "@/components/providers/app-provider";

export function AppShell({ children }: { children: React.ReactNode }) {
  const { activeWorkspace, isBootstrapping } = useAppContext();

  return (
    <div className="flex min-h-screen w-full bg-background text-foreground">
      <Suspense fallback={<div className="hidden w-[252px] shrink-0 bg-sidebar lg:block" />}>
        <AppSidebar />
      </Suspense>
      <div className="flex min-w-0 flex-1 flex-col">
        <Suspense fallback={<div className="h-16 shrink-0 border-b border-border bg-card" />}>
          <AppHeader />
        </Suspense>
        {!isBootstrapping && activeWorkspace.isDemo && (
          <div className="border-b border-amber-500/20 bg-warning-bg px-4 py-1.5 text-[12px] text-warning sm:px-6">
            <span className="font-medium">Isolated Demo Workspace:</span>{" "}
            Displaying sample fixture data for{" "}
            <span className="font-mono">skyglassiptv-app.com</span>. Connect
            Supabase in <code className="font-mono">.env.local</code> to use
            live workspace data.
          </div>
        )}
        <main className="mx-auto w-full max-w-[1600px] flex-1 p-4 sm:p-5 lg:p-6">
          <Suspense
            fallback={
              <div className="h-64 animate-pulse rounded-xl border border-border bg-card" />
            }
          >
            {children}
          </Suspense>
        </main>
      </div>
    </div>
  );
}
