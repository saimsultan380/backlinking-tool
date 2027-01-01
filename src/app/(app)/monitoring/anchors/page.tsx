"use client";

import { useMemo } from "react";
import { useAppContext } from "@/components/providers/app-provider";

export default function AnchorAnalysisPage() {
  const { dashboardMetrics } = useAppContext();

  const anchors = useMemo(() => {
    const counts = new Map<string, number>();
    for (const b of dashboardMetrics.recentBacklinks) {
      const key = b.anchorText?.trim() || "(empty / image)";
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    const total = Math.max(dashboardMetrics.recentBacklinks.length, 1);
    return Array.from(counts.entries())
      .map(([anchor, count]) => ({
        anchor,
        count,
        share: ((count / total) * 100).toFixed(1),
      }))
      .sort((a, b) => b.count - a.count);
  }, [dashboardMetrics.recentBacklinks]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-semibold tracking-tight text-foreground">
          Anchor Text Analysis
        </h1>
        <p className="mt-0.5 text-[13px] text-muted-foreground">
          Distribution of observed anchor text across tracked backlinks.
        </p>
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <table className="w-full border-collapse text-left">
          <thead className="border-b border-border bg-table-header">
            <tr>
              <th className="h-10 px-4 text-[12px] font-medium text-muted-foreground">
                Anchor Text
              </th>
              <th className="h-10 px-4 text-right text-[12px] font-medium text-muted-foreground">
                Backlinks
              </th>
              <th className="h-10 px-4 text-right text-[12px] font-medium text-muted-foreground">
                Share
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-divider">
            {anchors.length === 0 ? (
              <tr>
                <td
                  colSpan={3}
                  className="py-10 text-center text-[13px] text-muted-foreground"
                >
                  No anchor text data available yet.
                </td>
              </tr>
            ) : (
              anchors.map((a) => (
                <tr key={a.anchor} className="h-11">
                  <td className="px-4 py-2 text-[13px] font-medium">
                    {a.anchor}
                  </td>
                  <td className="px-4 py-2 text-right text-[13px] tabular-nums">
                    {a.count}
                  </td>
                  <td className="px-4 py-2 text-right text-[12px] text-muted-foreground tabular-nums">
                    {a.share}%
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
