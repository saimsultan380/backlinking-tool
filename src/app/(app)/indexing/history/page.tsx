"use client";

import { useQuery } from "@tanstack/react-query";
import { useAppContext } from "@/components/providers/app-provider";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatShortDate } from "@/lib/utils";

interface BatchRow {
  id: string;
  name: string;
  total_urls: number;
  processed_urls: number;
  status: string;
  created_at: string;
}

interface SubmissionRow {
  id: string;
  provider: string;
  submitted_urls: string[];
  http_status: number | null;
  status: string;
  response_summary: string | null;
  submitted_at: string;
}

export default function IndexingHistoryPage() {
  const { activeWorkspace, isAuthenticated } = useAppContext();

  const { data: batchData } = useQuery<{ batches: BatchRow[] }>({
    queryKey: ["indexing-history-batches", activeWorkspace.id, isAuthenticated],
    enabled: isAuthenticated,
    queryFn: async () => {
      const res = await fetch(
        `/api/indexing/batches?workspaceId=${encodeURIComponent(activeWorkspace.id)}`
      );
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const { data: subData } = useQuery<{ submissions: SubmissionRow[] }>({
    queryKey: ["indexing-history-subs", activeWorkspace.id, isAuthenticated],
    enabled: isAuthenticated,
    queryFn: async () => {
      const res = await fetch(
        `/api/integrations/indexnow?workspaceId=${encodeURIComponent(activeWorkspace.id)}`
      );
      if (!res.ok) throw new Error("Failed");
      return res.json();
    },
  });

  const batches = batchData?.batches ?? [];
  const submissions = subData?.submissions ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-[24px] font-semibold tracking-tight text-foreground">
          Indexing & Audit History
        </h1>
        <p className="mt-0.5 text-[13px] text-muted-foreground">
          Chronological record of indexability audit batches and IndexNow
          search notifications.
        </p>
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="border-b border-border px-4 py-3">
          <h2 className="text-[15px] font-semibold">Indexability Batches</h2>
        </div>
        <div className="w-full overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead className="border-b border-border bg-table-header">
              <tr>
                <th className="h-10 px-4 text-[12px] font-medium text-muted-foreground">
                  Batch Name
                </th>
                <th className="h-10 px-4 text-right text-[12px] font-medium text-muted-foreground">
                  Processed / Total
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
              {batches.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="py-8 text-center text-[13px] text-muted-foreground"
                  >
                    No indexability batches recorded yet.
                  </td>
                </tr>
              ) : (
                batches.map((b) => (
                  <tr key={b.id} className="h-12">
                    <td className="px-4 py-2.5 text-[13px] font-medium">
                      {b.name}
                    </td>
                    <td className="px-4 py-2.5 text-right text-[12px] tabular-nums">
                      {b.processed_urls} / {b.total_urls}
                    </td>
                    <td className="px-4 py-2.5">
                      <StatusBadge status={b.status} />
                    </td>
                    <td className="px-4 py-2.5 text-[12px] text-muted-foreground">
                      {formatShortDate(b.created_at)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="border-b border-border px-4 py-3">
          <h2 className="text-[15px] font-semibold">
            IndexNow Notification Log
          </h2>
        </div>
        <div className="w-full overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead className="border-b border-border bg-table-header">
              <tr>
                <th className="h-10 px-4 text-[12px] font-medium text-muted-foreground">
                  Provider
                </th>
                <th className="h-10 px-4 text-right text-[12px] font-medium text-muted-foreground">
                  URLs
                </th>
                <th className="h-10 px-4 text-right text-[12px] font-medium text-muted-foreground">
                  HTTP
                </th>
                <th className="h-10 px-4 text-[12px] font-medium text-muted-foreground">
                  Summary
                </th>
                <th className="h-10 px-4 text-[12px] font-medium text-muted-foreground">
                  Submitted
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-divider">
              {submissions.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="py-8 text-center text-[13px] text-muted-foreground"
                  >
                    No IndexNow notifications sent yet.
                  </td>
                </tr>
              ) : (
                submissions.map((s) => (
                  <tr key={s.id} className="h-12">
                    <td className="px-4 py-2.5 text-[13px] font-medium uppercase">
                      {s.provider}
                    </td>
                    <td className="px-4 py-2.5 text-right text-[12px] tabular-nums">
                      {s.submitted_urls.length}
                    </td>
                    <td className="px-4 py-2.5 text-right text-[12px] tabular-nums">
                      {s.http_status ?? "—"}
                    </td>
                    <td className="max-w-[300px] truncate px-4 py-2.5 text-[12px] text-muted-foreground">
                      {s.response_summary ?? "—"}
                    </td>
                    <td className="px-4 py-2.5 text-[12px] text-muted-foreground">
                      {formatShortDate(s.submitted_at)}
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
