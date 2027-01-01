"use client";

import { AlertCircle, Radar } from "lucide-react";

export default function CompetitorsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-semibold tracking-tight text-foreground">
          Competitor Backlink & Link Gap Analysis
        </h1>
        <p className="mt-0.5 text-[13px] text-muted-foreground">
          Compare referring domains against competitors and identify link-gap
          opportunities.
        </p>
      </div>

      <div className="rounded-xl border border-border bg-card p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border bg-background text-primary">
            <Radar className="h-5 w-5" />
          </div>
          <div className="space-y-2">
            <h2 className="text-[16px] font-semibold text-foreground">
              Licensed Backlink Intelligence Provider Required
            </h2>
            <p className="max-w-2xl text-[13px] leading-relaxed text-secondary-foreground">
              ApexRank AI never fabricates competitor backlinks, Domain Rating
              (DR), or link-gap counts. To enable live competitor backlink
              discovery, configure a licensed provider such as{" "}
              <strong>DataForSEO</strong> in <code className="font-mono">.env.local</code>:
            </p>
            <div className="mt-2 flex items-start gap-2 rounded-lg border border-amber-500/20 bg-warning-bg p-3 text-[12px] text-warning">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                Set <code className="font-mono">SEO_DATA_PROVIDER=&quot;dataforseo&quot;</code>,{" "}
                <code className="font-mono">DATAFORSEO_LOGIN</code>, and{" "}
                <code className="font-mono">DATAFORSEO_PASSWORD</code> in{" "}
                <code className="font-mono">.env.local</code>.
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
