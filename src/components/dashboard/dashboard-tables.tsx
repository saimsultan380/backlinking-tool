"use client";

import Link from "next/link";
import type { ColumnDef } from "@tanstack/react-table";
import {
  AlertTriangle,
  ArrowRight,
  ExternalLink,
  Info,
  XCircle,
} from "lucide-react";
import type {
  BacklinkRow,
  CampaignRow,
  DashboardMetrics,
} from "@/types/database";
import { DataTable } from "@/components/ui/data-table";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatShortDate } from "@/lib/utils";

const campaignColumns: ColumnDef<CampaignRow>[] = [
  {
    accessorKey: "name",
    header: "Campaign",
    cell: ({ row }) => (
      <div className="min-w-[160px]">
        <p className="font-medium text-foreground">{row.original.name}</p>
        <p className="text-[11px] text-muted-foreground">
          {row.original.domain}
        </p>
      </div>
    ),
  },
  {
    accessorKey: "progress",
    header: "Progress",
    cell: ({ row }) => (
      <div className="flex min-w-[110px] items-center gap-2">
        <div className="h-1.5 w-20 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary"
            style={{ width: `${row.original.progress}%` }}
          />
        </div>
        <span className="text-[12px] text-muted-foreground tabular-nums">
          {row.original.progress}%
        </span>
      </div>
    ),
  },
  {
    accessorKey: "verified",
    header: "Verified",
    cell: ({ row }) => (
      <span className="font-medium text-foreground tabular-nums">
        {row.original.verified}
      </span>
    ),
  },
  {
    accessorKey: "pending",
    header: "Pending",
    cell: ({ row }) => (
      <span className="text-muted-foreground tabular-nums">
        {row.original.pending}
      </span>
    ),
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => <StatusBadge status={row.original.status} />,
  },
  {
    accessorKey: "createdAt",
    header: "Created",
    cell: ({ row }) => (
      <span className="text-[12px] whitespace-nowrap text-muted-foreground">
        {formatShortDate(row.original.createdAt)}
      </span>
    ),
  },
];

const backlinkColumns: ColumnDef<BacklinkRow>[] = [
  {
    accessorKey: "sourceDomain",
    header: "Source Domain",
    cell: ({ row }) => (
      <div className="max-w-[220px]">
        <div className="flex items-center gap-1.5">
          <span className="truncate font-medium text-foreground">
            {row.original.sourceDomain}
          </span>
          <a
            href={row.original.sourceUrl}
            target="_blank"
            rel="noreferrer noopener"
            aria-label={`Open ${row.original.sourceDomain}`}
            className="text-muted-foreground hover:text-primary"
          >
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
        <p className="truncate text-[11px] text-muted-foreground">
          {row.original.sourceUrl}
        </p>
      </div>
    ),
  },
  {
    accessorKey: "anchorText",
    header: "Anchor Text",
    cell: ({ row }) => (
      <span className="max-w-[160px] truncate text-[12px] text-foreground">
        {row.original.anchorText ?? "—"}
      </span>
    ),
  },
  {
    accessorKey: "linkAttribute",
    header: "Attribute",
    cell: ({ row }) => <StatusBadge status={row.original.linkAttribute} />,
  },
  {
    accessorKey: "liveStatus",
    header: "Verification",
    cell: ({ row }) => <StatusBadge status={row.original.liveStatus} />,
  },
  {
    accessorKey: "indexStatus",
    header: "Index Status",
    cell: ({ row }) => <StatusBadge status={row.original.indexStatus} />,
  },
  {
    accessorKey: "domainRating",
    header: "DR",
    cell: ({ row }) => (
      <span className="text-[12px] text-muted-foreground tabular-nums">
        {row.original.domainRating ?? "Unknown"}
      </span>
    ),
  },
];

export function DashboardTables({ metrics }: { metrics: DashboardMetrics }) {
  return (
    <div className="space-y-5">
      {/* Attention Required + Recent Activity */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="rounded-xl border border-border bg-card p-5 lg:col-span-7">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-[16px] font-semibold text-foreground">
              Attention Required
            </h2>
            <span className="text-[12px] text-muted-foreground">
              {metrics.attentionRequired.length} active items
            </span>
          </div>
          <div className="space-y-2.5">
            {metrics.attentionRequired.map((item) => (
              <Link
                key={item.id}
                href={item.href}
                className="flex items-start justify-between gap-3 rounded-lg border border-border bg-background/60 p-3 transition hover:border-primary/40 hover:bg-muted/40"
              >
                <div className="flex items-start gap-2.5">
                  {item.severity === "error" && (
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
                  )}
                  {item.severity === "warning" && (
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warning" />
                  )}
                  {item.severity === "info" && (
                    <Info className="mt-0.5 h-4 w-4 shrink-0 text-info" />
                  )}
                  <div>
                    <p className="text-[13px] font-medium text-foreground">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-[12px] text-muted-foreground">
                      {item.description}
                    </p>
                  </div>
                </div>
                <span className="shrink-0 text-[11px] text-muted-foreground">
                  {item.timestamp}
                </span>
              </Link>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-border bg-card p-5 lg:col-span-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-[16px] font-semibold text-foreground">
              Recent Activity
            </h2>
            <Link
              href="/activity"
              className="inline-flex items-center gap-1 text-[12px] font-medium text-primary hover:underline"
            >
              View log <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="space-y-3">
            {metrics.recentActivity.map((act) => (
              <div
                key={act.id}
                className="flex items-start justify-between gap-3 border-b border-divider pb-2.5 last:border-0 last:pb-0"
              >
                <div>
                  <p className="text-[13px] text-foreground">{act.summary}</p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    {act.actor}
                  </p>
                </div>
                <span className="shrink-0 text-[11px] whitespace-nowrap text-muted-foreground">
                  {act.timestamp}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Campaigns */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-[16px] font-semibold text-foreground">
            Recent Campaigns
          </h2>
          <Link
            href="/campaigns"
            className="inline-flex items-center gap-1 text-[12px] font-medium text-primary hover:underline"
          >
            View all <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <DataTable columns={campaignColumns} data={metrics.campaigns} />
      </div>

      {/* Recent Backlinks */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-[16px] font-semibold text-foreground">
            Recent Backlinks
          </h2>
          <Link
            href="/monitoring/backlinks"
            className="inline-flex items-center gap-1 text-[12px] font-medium text-primary hover:underline"
          >
            View all <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <DataTable columns={backlinkColumns} data={metrics.recentBacklinks} />
      </div>
    </div>
  );
}
