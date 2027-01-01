"use client";

import Link from "next/link";
import { useAppContext } from "@/components/providers/app-provider";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatShortDate } from "@/lib/utils";

export default function LostBacklinksPage() {
  const { dashboardMetrics } = useAppContext();

  const lostRows = dashboardMetrics.recentBacklinks.filter(
    (b) =>
      b.liveStatus === "page_deleted" ||
      b.liveStatus === "link_missing" ||
      b.liveStatus === "broken_page"
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-[24px] font-semibold tracking-tight text-foreground">
            Lost & Broken Backlinks
          </h1>
          <p className="mt-0.5 text-[13px] text-muted-foreground">
            Backlinks that returned HTTP 404/410 or had the target link removed.
          </p>
        </div>
        <Link
          href="/monitoring/backlinks"
          className="h-9 rounded-lg border border-border bg-card px-3 text-[13px] font-medium leading-9 hover:bg-muted"
        >
          All Backlinks
        </Link>
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <table className="w-full border-collapse text-left">
          <thead className="border-b border-border bg-table-header">
            <tr>
              <th className="h-10 px-4 text-[12px] font-medium text-muted-foreground">
                Source URL
              </th>
              <th className="h-10 px-4 text-[12px] font-medium text-muted-foreground">
                Target URL
              </th>
              <th className="h-10 px-4 text-[12px] font-medium text-muted-foreground">
                Issue
              </th>
              <th className="h-10 px-4 text-[12px] font-medium text-muted-foreground">
                Last Checked
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-divider">
            {lostRows.length === 0 ? (
              <tr>
                <td
                  colSpan={4}
                  className="py-10 text-center text-[13px] text-muted-foreground"
                >
                  No lost or broken backlinks detected.
                </td>
              </tr>
            ) : (
              lostRows.map((row) => (
                <tr key={row.id} className="h-12">
                  <td className="max-w-[260px] truncate px-4 py-2.5 text-[13px] font-medium">
                    {row.sourceUrl}
                  </td>
                  <td className="max-w-[200px] truncate px-4 py-2.5 text-[12px] text-muted-foreground">
                    {row.targetUrl}
                  </td>
                  <td className="px-4 py-2.5">
                    <StatusBadge status={row.liveStatus} />
                  </td>
                  <td className="px-4 py-2.5 text-[12px] text-muted-foreground">
                    {formatShortDate(row.lastCheckedAt)}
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
