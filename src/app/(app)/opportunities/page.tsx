"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ExternalLink } from "lucide-react";
import { useAppContext } from "@/components/providers/app-provider";
import { scoreOpportunityForProject } from "@/lib/ai/opportunity-scorer";
import type { OpportunitiesQueryResponse } from "@/types/opportunities";

export default function OpportunityFinderPage() {
  const { activeWorkspace, projects, activeProjectId } = useAppContext();

  const selectedProject =
    activeProjectId === "all"
      ? projects[0] ?? null
      : projects.find((p) => p.id === activeProjectId) ?? null;

  const { data } = useQuery<OpportunitiesQueryResponse>({
    queryKey: ["opportunity-finder", activeWorkspace.id],
    queryFn: async () => {
      const res = await fetch(
        `/api/opportunities?page=1&pageSize=25&workspaceId=${encodeURIComponent(activeWorkspace.id)}`
      );
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const ranked = useMemo(() => {
    return (data?.items ?? [])
      .map((opp) => ({
        opp,
        scoring: scoreOpportunityForProject(opp, selectedProject),
      }))
      .sort((a, b) => b.scoring.score - a.scoring.score);
  }, [data?.items, selectedProject]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-[24px] font-semibold tracking-tight text-foreground">
            Opportunity Finder
          </h1>
          <p className="mt-0.5 text-[13px] text-muted-foreground">
            AI-ranked backlink recommendations for{" "}
            {selectedProject?.normalizedDomain ?? "your workspace"} (0–100
            internal score).
          </p>
        </div>
        <Link
          href="/builder"
          className="inline-flex h-9 items-center rounded-lg bg-primary px-3.5 text-[13px] font-medium text-primary-foreground hover:bg-primary-hover"
        >
          Use in Link Builder
        </Link>
      </div>

      <div className="space-y-3">
        {ranked.map(({ opp, scoring }) => (
          <div
            key={opp.id}
            className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-card p-4 sm:flex-row sm:items-center"
          >
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-[15px] font-semibold text-foreground">
                  {opp.platformName}
                </h2>
                <span className="rounded-md border border-border bg-background px-2 py-0.5 text-[11px] text-muted-foreground">
                  {opp.categoryName}
                </span>
              </div>
              <p className="mt-1 text-[12px] text-muted-foreground">
                {scoring.reasons.join(" • ")}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <div className="text-right">
                <p className="text-[11px] text-muted-foreground">
                  Internal Score
                </p>
                <p className="text-[18px] font-semibold text-primary tabular-nums">
                  {scoring.score}/100
                </p>
              </div>
              <a
                href={opp.submissionUrl ?? opp.homepageUrl}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-[13px] font-medium hover:bg-muted"
              >
                Open <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
