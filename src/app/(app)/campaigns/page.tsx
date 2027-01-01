"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import { useAppContext } from "@/components/providers/app-provider";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatShortDate } from "@/lib/utils";

interface ApiCampaign {
  id: string;
  name: string;
  objective: string | null;
  status: string;
  total_targets: number;
  completed_targets: number;
  verified_count: number;
  pending_count: number;
  created_at: string;
  projects: { normalized_domain: string } | { normalized_domain: string }[] | null;
}

export default function CampaignsPage() {
  const { activeWorkspace, isAuthenticated, dashboardMetrics } = useAppContext();

  const { data, isLoading } = useQuery<{ items: ApiCampaign[] }>({
    queryKey: ["campaigns", activeWorkspace.id, isAuthenticated],
    enabled: isAuthenticated,
    queryFn: async () => {
      const res = await fetch(
        `/api/campaigns?workspaceId=${encodeURIComponent(activeWorkspace.id)}`
      );
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const rows = isAuthenticated
    ? (data?.items ?? []).map((c) => {
        const proj = Array.isArray(c.projects) ? c.projects[0] : c.projects;
        const progress =
          c.total_targets > 0
            ? Math.round((c.completed_targets / c.total_targets) * 100)
            : 0;
        return {
          id: c.id,
          name: c.name,
          domain: proj?.normalized_domain ?? "—",
          progress,
          verified: c.verified_count,
          pending: c.pending_count,
          status: c.status,
          createdAt: c.created_at,
        };
      })
    : dashboardMetrics.campaigns;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-[24px] font-semibold tracking-tight text-foreground">
            Campaigns
          </h1>
          <p className="mt-0.5 text-[13px] text-muted-foreground">
            Track backlink building campaigns, target placements, and
            verification progress.
          </p>
        </div>

        <Link
          href="/builder"
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-[13px] font-medium text-primary-foreground hover:bg-primary-hover"
        >
          <Plus className="h-4 w-4" />
          New Campaign
        </Link>
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="w-full overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead className="border-b border-border bg-table-header">
              <tr>
                <th className="h-10 px-4 text-[12px] font-medium text-muted-foreground">
                  Campaign
                </th>
                <th className="h-10 px-4 text-[12px] font-medium text-muted-foreground">
                  Progress
                </th>
                <th className="h-10 px-4 text-right text-[12px] font-medium text-muted-foreground">
                  Verified
                </th>
                <th className="h-10 px-4 text-right text-[12px] font-medium text-muted-foreground">
                  Pending
                </th>
                <th className="h-10 px-4 text-[12px] font-medium text-muted-foreground">
                  Status
                </th>
                <th className="h-10 px-4 text-[12px] font-medium text-muted-foreground">
                  Created
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-divider">
              {isLoading ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-10 text-center text-[13px] text-muted-foreground"
                  >
                    Loading campaigns...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-10 text-center text-[13px] text-muted-foreground"
                  >
                    No campaigns yet. Click &ldquo;New Campaign&rdquo; to launch one.
                  </td>
                </tr>
              ) : (
                rows.map((c) => (
                  <tr key={c.id} className="h-12 hover:bg-muted/40">
                    <td className="px-4 py-2.5">
                      <p className="text-[13px] font-medium text-foreground">
                        {c.name}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {c.domain}
                      </p>
                    </td>
                    <td className="px-4 py-2.5">
                      <div className="flex items-center gap-2">
                        <div className="h-1.5 w-20 overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full rounded-full bg-primary"
                            style={{ width: `${c.progress}%` }}
                          />
                        </div>
                        <span className="text-[12px] tabular-nums">
                          {c.progress}%
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-2.5 text-right text-[13px] font-medium tabular-nums">
                      {c.verified}
                    </td>
                    <td className="px-4 py-2.5 text-right text-[13px] text-muted-foreground tabular-nums">
                      {c.pending}
                    </td>
                    <td className="px-4 py-2.5">
                      <StatusBadge status={c.status} />
                    </td>
                    <td className="px-4 py-2.5 text-[12px] text-muted-foreground">
                      {formatShortDate(c.createdAt)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
