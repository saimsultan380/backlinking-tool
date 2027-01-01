"use client";

import Link from "next/link";
import { BarChart3, Plug } from "lucide-react";

export default function KeywordTrackingPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-semibold tracking-tight text-foreground">
          Keyword Tracking
        </h1>
        <p className="mt-0.5 text-[13px] text-muted-foreground">
          Track organic impressions, clicks, CTR, and average search position
          from Google Search Console.
        </p>
      </div>

      <div className="rounded-xl border border-border bg-card p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border bg-background text-primary">
            <BarChart3 className="h-5 w-5" />
          </div>
          <div className="space-y-2">
            <h2 className="text-[16px] font-semibold text-foreground">
              Search Console Performance Sync
            </h2>
            <p className="max-w-2xl text-[13px] leading-relaxed text-secondary-foreground">
              ApexRank AI only displays real keyword impressions, clicks, and
              positions pulled from your verified Google Search Console
              properties or licensed SERP providers—never simulated rankings.
            </p>
            <Link
              href="/settings/integrations"
              className="mt-2 inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-[13px] font-medium text-primary-foreground hover:bg-primary-hover"
            >
              <Plug className="h-3.5 w-3.5" />
              Manage Search Console Connection
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
