"use client";

import { useState } from "react";
import { Download, FileBarChart, Printer } from "lucide-react";
import { useAppContext } from "@/components/providers/app-provider";
import { csvSafeCell, formatNumber } from "@/lib/utils";

export default function AgencyReportsPage() {
  const { projects, dashboardMetrics } = useAppContext();
  const [agencyName, setAgencyName] = useState("Apex Codester");
  const [clientName, setClientName] = useState("SkyGlass IPTV");
  const [projectId, setProjectId] = useState(projects[0]?.id ?? "");

  const selectedProject =
    projects.find((p) => p.id === projectId) ?? projects[0] ?? null;

  const exportCsv = () => {
    const headers = [
      "Agency",
      "Client",
      "Website",
      "Total Backlinks",
      "Referring Domains",
      "Verified Live",
      "Confirmed Indexed",
      "Lost Backlinks",
    ];
    const row = [
      csvSafeCell(agencyName),
      csvSafeCell(clientName),
      csvSafeCell(selectedProject?.websiteUrl ?? "All Projects"),
      csvSafeCell(dashboardMetrics.totalBacklinks),
      csvSafeCell(dashboardMetrics.referringDomains),
      csvSafeCell(dashboardMetrics.verifiedLiveLinks),
      csvSafeCell(dashboardMetrics.confirmedIndexedPages),
      csvSafeCell(dashboardMetrics.lostBacklinks),
    ];
    const csv = `${headers.map(csvSafeCell).join(",")}\n${row.join(",")}`;
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${clientName.toLowerCase().replace(/\s+/g, "-")}-seo-report.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-[24px] font-semibold tracking-tight text-foreground">
            White-Label Agency Reports
          </h1>
          <p className="mt-0.5 text-[13px] text-muted-foreground">
            Generate client-ready backlink and indexability reports with your
            agency branding.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-[13px] font-medium hover:bg-muted"
          >
            <Download className="h-3.5 w-3.5" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-[13px] font-medium text-primary-foreground hover:bg-primary-hover"
          >
            <Printer className="h-3.5 w-3.5" />
            Print / Save PDF
          </button>
        </div>
      </div>

      {/* White-Label Branding Controls */}
      <div className="grid grid-cols-1 gap-4 rounded-xl border border-border bg-card p-5 md:grid-cols-3">
        <div>
          <label className="mb-1 block text-[12px] font-medium text-muted-foreground">
            Agency Name
          </label>
          <input
            type="text"
            value={agencyName}
            onChange={(e) => setAgencyName(e.target.value)}
            className="h-9 w-full rounded-lg border border-input bg-background px-3 text-[13px]"
          />
        </div>
        <div>
          <label className="mb-1 block text-[12px] font-medium text-muted-foreground">
            Client Name
          </label>
          <input
            type="text"
            value={clientName}
            onChange={(e) => setClientName(e.target.value)}
            className="h-9 w-full rounded-lg border border-input bg-background px-3 text-[13px]"
          />
        </div>
        <div>
          <label className="mb-1 block text-[12px] font-medium text-muted-foreground">
            Website Project
          </label>
          <select
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
            className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-[13px]"
          >
            {projects.length === 0 ? (
              <option value="">All Projects</option>
            ) : (
              projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.normalizedDomain}
                </option>
              ))
            )}
          </select>
        </div>
      </div>

      {/* Printable White-Label Preview */}
      <div className="rounded-xl border border-border bg-card p-6">
        <div className="flex items-start justify-between border-b border-divider pb-4">
          <div>
            <p className="text-[12px] font-semibold uppercase tracking-wider text-primary">
              {agencyName}
            </p>
            <h2 className="mt-1 text-[20px] font-semibold text-foreground">
              SEO Backlink & Indexability Report — {clientName}
            </h2>
            <p className="text-[13px] text-muted-foreground">
              Target Domain: {selectedProject?.websiteUrl ?? "Workspace Overview"}
            </p>
          </div>
          <FileBarChart className="h-6 w-6 text-primary" />
        </div>

        <div className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="rounded-lg border border-border bg-background p-3">
            <p className="text-[11px] text-muted-foreground">Total Backlinks</p>
            <p className="mt-1 text-[22px] font-semibold tabular-nums">
              {formatNumber(dashboardMetrics.totalBacklinks)}
            </p>
          </div>
          <div className="rounded-lg border border-border bg-background p-3">
            <p className="text-[11px] text-muted-foreground">
              Referring Domains
            </p>
            <p className="mt-1 text-[22px] font-semibold tabular-nums">
              {formatNumber(dashboardMetrics.referringDomains)}
            </p>
          </div>
          <div className="rounded-lg border border-border bg-background p-3">
            <p className="text-[11px] text-muted-foreground">Verified Live</p>
            <p className="mt-1 text-[22px] font-semibold text-success tabular-nums">
              {formatNumber(dashboardMetrics.verifiedLiveLinks)}
            </p>
          </div>
          <div className="rounded-lg border border-border bg-background p-3">
            <p className="text-[11px] text-muted-foreground">
              Confirmed Indexed
            </p>
            <p className="mt-1 text-[22px] font-semibold text-primary tabular-nums">
              {formatNumber(dashboardMetrics.confirmedIndexedPages)}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
