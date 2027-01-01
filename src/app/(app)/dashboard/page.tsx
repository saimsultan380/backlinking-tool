"use client";

import Link from "next/link";
import {
  Activity,
  Calendar,
  CheckCircle2,
  Coins,
  Download,
  Globe,
  Link2,
  Link2Off,
  Plus,
  SearchCheck,
} from "lucide-react";
import { useAppContext } from "@/components/providers/app-provider";
import { StatCard } from "@/components/dashboard/stat-card";
import { DashboardCharts } from "@/components/dashboard/dashboard-charts";
import { DashboardTables } from "@/components/dashboard/dashboard-tables";
import { csvSafeCell, formatNumber } from "@/lib/utils";
import type { DateRangePreset } from "@/types/database";

const DATE_RANGE_OPTIONS: Array<{ value: DateRangePreset; label: string }> = [
  { value: "today", label: "Today" },
  { value: "yesterday", label: "Yesterday" },
  { value: "7d", label: "Last 7 days" },
  { value: "28d", label: "Last 28 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "90d", label: "Last 90 days" },
  { value: "this_month", label: "This month" },
  { value: "last_month", label: "Last month" },
];

export default function DashboardPage() {
  const {
    projects,
    activeProjectId,
    dashboardMetrics: metrics,
    dateRange,
    setDateRange,
  } = useAppContext();

  const selectedProject =
    activeProjectId === "all"
      ? null
      : projects.find((p) => p.id === activeProjectId) ?? null;

  const filteredCampaigns = selectedProject
    ? metrics.campaigns.filter((c) => c.projectId === selectedProject.id)
    : metrics.campaigns;

  const scopedMetrics = {
    ...metrics,
    campaigns: filteredCampaigns,
  };

  const handleExportCsv = () => {
    const headers = [
      "Source URL",
      "Source Domain",
      "Target URL",
      "Anchor Text",
      "Attribute",
      "Live Status",
      "Index Status",
      "DR",
    ];
    const rows = scopedMetrics.recentBacklinks.map((b) =>
      [
        csvSafeCell(b.sourceUrl),
        csvSafeCell(b.sourceDomain),
        csvSafeCell(b.targetUrl),
        csvSafeCell(b.anchorText),
        csvSafeCell(b.linkAttribute),
        csvSafeCell(b.liveStatus),
        csvSafeCell(b.indexStatus),
        csvSafeCell(b.domainRating ?? "Unknown"),
      ].join(",")
    );
    const csv = [headers.map(csvSafeCell).join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `apexrank-dashboard-report-${dateRange}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-[24px] font-semibold tracking-tight text-foreground sm:text-[26px]">
            Dashboard
          </h1>
          <p className="mt-0.5 text-[13px] text-muted-foreground">
            {selectedProject
              ? `Monitoring ${selectedProject.normalizedDomain} (${selectedProject.country ?? "Global"})`
              : `Overview across ${projects.length} active website projects`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex items-center">
            <Calendar className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-muted-foreground" />
            <select
              aria-label="Date range"
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value as DateRangePreset)}
              className="h-9 rounded-lg border border-border bg-card pr-7 pl-8 text-[13px] font-medium text-foreground outline-none transition focus:border-primary"
            >
              {DATE_RANGE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-[13px] font-medium text-foreground transition hover:bg-muted"
          >
            <Download className="h-3.5 w-3.5 text-muted-foreground" />
            Export Report
          </button>

          <Link
            href="/builder"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-[13px] font-medium text-primary-foreground transition hover:bg-primary-hover"
          >
            <Plus className="h-4 w-4" />
            New Campaign
          </Link>
        </div>
      </div>

      {/* 4 Primary KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Backlinks"
          value={scopedMetrics.totalBacklinks}
          changePercent={scopedMetrics.totalBacklinksChange}
          subtitle="vs previous period"
          icon={Link2}
          sparklineData={scopedMetrics.growthSeries.map((d) => d.totalBacklinks)}
          sparklineColor="#2563EB"
          href="/monitoring/backlinks"
        />
        <StatCard
          title="Referring Domains"
          value={scopedMetrics.referringDomains}
          changePercent={scopedMetrics.referringDomainsChange}
          subtitle={`+${scopedMetrics.newReferringDomains} new domains`}
          icon={Globe}
          sparklineData={scopedMetrics.growthSeries.map(
            (d) => d.referringDomains
          )}
          sparklineColor="#0D9488"
          href="/monitoring/domains"
        />
        <StatCard
          title="Verified Live Links"
          value={scopedMetrics.verifiedLiveLinks}
          changePercent={scopedMetrics.isDemo ? 6.4 : null}
          subtitle={`${scopedMetrics.livePercentage}% live rate`}
          icon={CheckCircle2}
          sparklineData={scopedMetrics.growthSeries.map(
            (d) => d.verifiedBacklinks
          )}
          sparklineColor="#16A34A"
          href="/monitoring/backlinks"
        />
        <StatCard
          title="Confirmed Indexed"
          value={scopedMetrics.confirmedIndexedPages}
          changePercent={scopedMetrics.isDemo ? 9.1 : null}
          subtitle={`${scopedMetrics.inspectionCoverage}% inspection coverage`}
          icon={SearchCheck}
          sparklineData={
            scopedMetrics.growthSeries.length > 0
              ? scopedMetrics.growthSeries.map(() => scopedMetrics.confirmedIndexedPages)
              : [0, scopedMetrics.confirmedIndexedPages]
          }
          sparklineColor="#2563EB"
          href="/indexing/history"
        />
      </div>

      {/* Compact Secondary Operational Metrics */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Link
          href="/indexing/checker"
          className="flex items-center justify-between rounded-lg border border-border bg-card px-4 py-3 transition hover:border-primary/40"
        >
          <div>
            <p className="text-[11px] font-medium text-muted-foreground">
              Pending Checks
            </p>
            <p className="mt-0.5 text-[18px] font-semibold text-foreground tabular-nums">
              {formatNumber(scopedMetrics.pendingChecks)}
            </p>
          </div>
          <Activity className="h-4 w-4 text-warning" />
        </Link>

        <Link
          href="/monitoring/lost"
          className="flex items-center justify-between rounded-lg border border-border bg-card px-4 py-3 transition hover:border-primary/40"
        >
          <div>
            <p className="text-[11px] font-medium text-muted-foreground">
              Lost Backlinks
            </p>
            <p className="mt-0.5 text-[18px] font-semibold text-destructive tabular-nums">
              {formatNumber(scopedMetrics.lostBacklinks)}
            </p>
          </div>
          <Link2Off className="h-4 w-4 text-destructive" />
        </Link>

        <Link
          href="/campaigns"
          className="flex items-center justify-between rounded-lg border border-border bg-card px-4 py-3 transition hover:border-primary/40"
        >
          <div>
            <p className="text-[11px] font-medium text-muted-foreground">
              Active Campaigns
            </p>
            <p className="mt-0.5 text-[18px] font-semibold text-foreground tabular-nums">
              {formatNumber(scopedMetrics.activeCampaigns)}
            </p>
          </div>
          <CheckCircle2 className="h-4 w-4 text-primary" />
        </Link>

        <Link
          href="/settings/billing"
          className="flex items-center justify-between rounded-lg border border-border bg-card px-4 py-3 transition hover:border-primary/40"
        >
          <div>
            <p className="text-[11px] font-medium text-muted-foreground">
              Available Credits
            </p>
            <p className="mt-0.5 text-[18px] font-semibold text-foreground tabular-nums">
              {formatNumber(scopedMetrics.availableCredits)}
            </p>
          </div>
          <Coins className="h-4 w-4 text-primary" />
        </Link>
      </div>

      {/* Analytics Charts */}
      <DashboardCharts metrics={scopedMetrics} />

      {/* Operational Tables & Feeds */}
      <DashboardTables metrics={scopedMetrics} />
    </div>
  );
}
