"use client";

import { useMemo } from "react";
import { useAppContext } from "@/components/providers/app-provider";
import { formatNumber } from "@/lib/utils";

export default function ReferringDomainsPage() {
  const { dashboardMetrics } = useAppContext();

  const domains = useMemo(() => {
    const map = new Map<
      string,
      { domain: string; links: number; live: number; dr: number | null }
    >();
    for (const b of dashboardMetrics.recentBacklinks) {
      const existing = map.get(b.sourceDomain) ?? {
        domain: b.sourceDomain,
        links: 0,
        live: 0,
        dr: b.domainRating,
      };
      existing.links += 1;
      if (b.liveStatus === "verified_live") existing.live += 1;
      map.set(b.sourceDomain, existing);
    }
    return Array.from(map.values());
  }, [dashboardMetrics.recentBacklinks]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-semibold tracking-tight text-foreground">
          Referring Domains
        </h1>
        <p className="mt-0.5 text-[13px] text-muted-foreground">
          Unique domains linking to your workspace projects (
          {formatNumber(dashboardMetrics.referringDomains)} total).
        </p>
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <table className="w-full border-collapse text-left">
          <thead className="border-b border-border bg-table-header">
            <tr>
              <th className="h-10 px-4 text-[12px] font-medium text-muted-foreground">
                Referring Domain
              </th>
              <th className="h-10 px-4 text-right text-[12px] font-medium text-muted-foreground">
                DR
              </th>
              <th className="h-10 px-4 text-right text-[12px] font-medium text-muted-foreground">
                Backlinks
              </th>
              <th className="h-10 px-4 text-right text-[12px] font-medium text-muted-foreground">
                Verified Live
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-divider">
            {domains.length === 0 ? (
              <tr>
                <td
                  colSpan={4}
                  className="py-10 text-center text-[13px] text-muted-foreground"
                >
                  No referring domains recorded yet.
                </td>
              </tr>
            ) : (
              domains.map((d) => (
                <tr key={d.domain} className="h-12">
                  <td className="px-4 py-2.5 text-[13px] font-medium">
                    {d.domain}
                  </td>
                  <td className="px-4 py-2.5 text-right text-[12px] text-muted-foreground tabular-nums">
                    {d.dr ?? "Unknown"}
                  </td>
                  <td className="px-4 py-2.5 text-right text-[13px] tabular-nums">
                    {d.links}
                  </td>
                  <td className="px-4 py-2.5 text-right text-[13px] text-success tabular-nums">
                    {d.live}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
