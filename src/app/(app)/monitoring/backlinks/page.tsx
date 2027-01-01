"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Globe,
  Link2,
  Link2Off,
  Plus,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import { useAppContext } from "@/components/providers/app-provider";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatNumber, formatShortDate } from "@/lib/utils";
import type { BacklinkRow } from "@/types/database";

interface ApiBacklink {
  id: string;
  source_url: string;
  source_domain: string;
  target_url: string;
  anchor_text: string | null;
  link_attribute: BacklinkRow["linkAttribute"];
  live_status: BacklinkRow["liveStatus"];
  index_status: BacklinkRow["indexStatus"];
  domain_rating: number | null;
  last_checked_at: string | null;
}

export default function MyBacklinksPage() {
  const queryClient = useQueryClient();
  const {
    activeWorkspace,
    projects,
    activeProjectId,
    isAuthenticated,
    dashboardMetrics,
  } = useAppContext();

  const [search, setSearch] = useState("");
  const [liveStatus, setLiveStatus] = useState("all");
  const [addOpen, setAddOpen] = useState(false);
  const [verifyingId, setVerifyingId] = useState<string | null>(null);
  const [serpCheckingId, setSerpCheckingId] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);

  // Add Backlink form state
  const [projectId, setProjectId] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [targetUrl, setTargetUrl] = useState("");
  const [anchorText, setAnchorText] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const { data, isLoading } = useQuery<{ items: ApiBacklink[] }>({
    queryKey: [
      "backlinks",
      activeWorkspace.id,
      activeProjectId,
      liveStatus,
      search,
      isAuthenticated,
    ],
    enabled: isAuthenticated,
    queryFn: async () => {
      const qs = new URLSearchParams({
        workspaceId: activeWorkspace.id,
        projectId: activeProjectId,
        liveStatus,
        q: search,
      });
      const res = await fetch(`/api/backlinks?${qs.toString()}`);
      if (!res.ok) throw new Error("Failed to fetch backlinks");
      return res.json();
    },
  });

  const rows: BacklinkRow[] = isAuthenticated
    ? (data?.items ?? []).map((b) => ({
        id: b.id,
        sourceUrl: b.source_url,
        sourceDomain: b.source_domain,
        targetUrl: b.target_url,
        anchorText: b.anchor_text,
        linkAttribute: b.link_attribute,
        liveStatus: b.live_status,
        indexStatus: b.index_status,
        domainRating: b.domain_rating,
        lastCheckedAt: b.last_checked_at,
      }))
    : dashboardMetrics.recentBacklinks.filter((b) => {
        if (liveStatus !== "all" && b.liveStatus !== liveStatus) return false;
        if (
          search &&
          !b.sourceDomain.toLowerCase().includes(search.toLowerCase()) &&
          !b.sourceUrl.toLowerCase().includes(search.toLowerCase())
        ) {
          return false;
        }
        return true;
      });

  const totalCount = rows.length;
  const liveCount = rows.filter((r) => r.liveStatus === "verified_live").length;
  const lostCount = rows.filter(
    (r) =>
      r.liveStatus === "page_deleted" ||
      r.liveStatus === "link_missing" ||
      r.liveStatus === "broken_page"
  ).length;
  const uniqueDomains = new Set(rows.map((r) => r.sourceDomain)).size;

  const handleRecheck = async (row: BacklinkRow) => {
    setBanner(null);
    if (!isAuthenticated) {
      setBanner("Sign in with a live Supabase account to run real HTTP verification.");
      return;
    }
    setVerifyingId(row.id);
    try {
      const res = await fetch("/api/backlinks/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          backlinkId: row.id,
          workspaceId: activeWorkspace.id,
          sourceUrl: row.sourceUrl,
          targetUrl: row.targetUrl,
          expectedAnchorText: row.anchorText,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setBanner(json.error ?? "Verification failed");
      } else {
        setBanner(
          `Verified ${row.sourceDomain}: ${json.verification.liveStatus.replace(/_/g, " ")} (HTTP ${json.verification.httpStatus ?? "N/A"})`
        );
        await queryClient.invalidateQueries({ queryKey: ["backlinks"] });
      }
    } finally {
      setVerifyingId(null);
    }
  };

  const handleCheckSerp = async (row: BacklinkRow) => {
    setBanner(null);
    if (!isAuthenticated) {
      setBanner("Sign in with a live Supabase account to run SERP index checks.");
      return;
    }
    setSerpCheckingId(row.id);
    try {
      const res = await fetch("/api/indexing/check-serp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceId: activeWorkspace.id,
          url: row.sourceUrl,
          backlinkId: row.id,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setBanner(json.error ?? "SERP check failed");
      } else {
        setBanner(json.evidence.note);
        await queryClient.invalidateQueries({ queryKey: ["backlinks"] });
      }
    } finally {
      setSerpCheckingId(null);
    }
  };

  const handleAddBacklink = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!isAuthenticated) {
      setFormError("Sign in to add and verify backlinks.");
      return;
    }
    const chosenProjectId = projectId || projects[0]?.id;
    if (!chosenProjectId) {
      setFormError("Create a Website Project first before adding backlinks.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/backlinks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspaceId: activeWorkspace.id,
          projectId: chosenProjectId,
          sourceUrl,
          targetUrl,
          anchorText: anchorText || undefined,
          verifyNow: true,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFormError(json.error ?? "Failed to add backlink");
        return;
      }
      setSourceUrl("");
      setTargetUrl("");
      setAnchorText("");
      setAddOpen(false);
      await queryClient.invalidateQueries({ queryKey: ["backlinks"] });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-[24px] font-semibold tracking-tight text-foreground">
            My Backlinks
          </h1>
          <p className="mt-0.5 text-[13px] text-muted-foreground">
            Live HTML verification, anchor text monitoring, and rel-attribute
            detection.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setFormError(null);
            setAddOpen(true);
          }}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-[13px] font-medium text-primary-foreground hover:bg-primary-hover"
        >
          <Plus className="h-4 w-4" />
          Add & Verify Backlink
        </button>
      </div>

      {banner && (
        <div className="flex items-center justify-between rounded-lg border border-border bg-card px-4 py-2.5 text-[12px] text-foreground">
          <span>{banner}</span>
          <button
            type="button"
            onClick={() => setBanner(null)}
            className="text-muted-foreground hover:text-foreground"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Summary Stats */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="flex items-center justify-between rounded-xl border border-border bg-card px-4 py-3">
          <div>
            <p className="text-[12px] text-muted-foreground">Tracked Links</p>
            <p className="mt-0.5 text-[22px] font-semibold tabular-nums">
              {formatNumber(totalCount)}
            </p>
          </div>
          <Link2 className="h-4 w-4 text-primary" />
        </div>
        <div className="flex items-center justify-between rounded-xl border border-border bg-card px-4 py-3">
          <div>
            <p className="text-[12px] text-muted-foreground">Verified Live</p>
            <p className="mt-0.5 text-[22px] font-semibold text-success tabular-nums">
              {formatNumber(liveCount)}
            </p>
          </div>
          <CheckCircle2 className="h-4 w-4 text-success" />
        </div>
        <div className="flex items-center justify-between rounded-xl border border-border bg-card px-4 py-3">
          <div>
            <p className="text-[12px] text-muted-foreground">Lost / Broken</p>
            <p className="mt-0.5 text-[22px] font-semibold text-destructive tabular-nums">
              {formatNumber(lostCount)}
            </p>
          </div>
          <Link2Off className="h-4 w-4 text-destructive" />
        </div>
        <div className="flex items-center justify-between rounded-xl border border-border bg-card px-4 py-3">
          <div>
            <p className="text-[12px] text-muted-foreground">
              Referring Domains
            </p>
            <p className="mt-0.5 text-[22px] font-semibold tabular-nums">
              {formatNumber(uniqueDomains)}
            </p>
          </div>
          <Globe className="h-4 w-4 text-muted-foreground" />
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search source domain, URL, or anchor text..."
            className="h-9 w-full rounded-lg border border-border bg-card pr-3 pl-8 text-[13px] outline-none focus:border-primary"
          />
        </div>

        <select
          aria-label="Filter by verification status"
          value={liveStatus}
          onChange={(e) => setLiveStatus(e.target.value)}
          className="h-9 rounded-lg border border-border bg-card px-3 text-[13px]"
        >
          <option value="all">Status: All</option>
          <option value="verified_live">Verified Live</option>
          <option value="pending">Pending</option>
          <option value="awaiting_approval">Awaiting Approval</option>
          <option value="link_missing">Link Missing</option>
          <option value="anchor_changed">Anchor Changed</option>
          <option value="page_deleted">Page Deleted</option>
          <option value="broken_page">Broken Page</option>
        </select>
      </div>

      {/* Table */}
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="w-full overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead className="border-b border-border bg-table-header">
              <tr>
                <th className="h-10 px-4 text-[12px] font-medium text-muted-foreground">
                  Source Page
                </th>
                <th className="h-10 px-4 text-[12px] font-medium text-muted-foreground">
                  Target URL
                </th>
                <th className="h-10 px-4 text-[12px] font-medium text-muted-foreground">
                  Anchor Text
                </th>
                <th className="h-10 px-4 text-[12px] font-medium text-muted-foreground">
                  Attribute
                </th>
                <th className="h-10 px-4 text-[12px] font-medium text-muted-foreground">
                  Live Status
                </th>
                <th className="h-10 px-4 text-[12px] font-medium text-muted-foreground">
                  Index Status
                </th>
                <th className="h-10 px-4 text-[12px] font-medium text-muted-foreground">
                  Last Checked
                </th>
                <th className="h-10 px-4 text-right text-[12px] font-medium text-muted-foreground">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-divider">
              {isLoading ? (
                <tr>
                  <td
                    colSpan={8}
                    className="py-10 text-center text-[13px] text-muted-foreground"
                  >
                    Loading backlinks...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="py-10 text-center text-[13px] text-muted-foreground"
                  >
                    No backlinks found. Click &ldquo;Add & Verify Backlink&rdquo; to check a source page.
                  </td>
                </tr>
              ) : (
                rows.map((row) => (
                  <tr key={row.id} className="h-12 hover:bg-muted/40">
                    <td className="max-w-[220px] px-4 py-2.5">
                      <p className="truncate text-[13px] font-medium text-foreground">
                        {row.sourceDomain}
                      </p>
                      <p className="truncate text-[11px] text-muted-foreground">
                        {row.sourceUrl}
                      </p>
                    </td>
                    <td className="max-w-[180px] truncate px-4 py-2.5 text-[12px] text-muted-foreground">
                      {row.targetUrl}
                    </td>
                    <td className="max-w-[150px] truncate px-4 py-2.5 text-[12px] text-foreground">
                      {row.anchorText ?? "—"}
                    </td>
                    <td className="px-4 py-2.5">
                      <StatusBadge status={row.linkAttribute} />
                    </td>
                    <td className="px-4 py-2.5">
                      <StatusBadge status={row.liveStatus} />
                    </td>
                    <td className="px-4 py-2.5">
                      <StatusBadge status={row.indexStatus} />
                    </td>
                    <td className="px-4 py-2.5 text-[12px] whitespace-nowrap text-muted-foreground">
                      {formatShortDate(row.lastCheckedAt)}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={verifyingId === row.id}
                          onClick={() => handleRecheck(row)}
                          title="Recheck backlink now"
                          className="inline-flex h-7 items-center gap-1 rounded-md border border-border px-2 text-[11px] font-medium text-foreground hover:bg-muted disabled:opacity-50"
                        >
                          <RefreshCw
                            className={`h-3 w-3 ${
                              verifyingId === row.id ? "animate-spin" : ""
                            }`}
                          />
                          Verify
                        </button>
                        <button
                          type="button"
                          disabled={serpCheckingId === row.id}
                          onClick={() => handleCheckSerp(row)}
                          title="Check Google SERP visibility via DataForSEO"
                          className="inline-flex h-7 items-center gap-1 rounded-md border border-border px-2 text-[11px] font-medium text-foreground hover:bg-muted disabled:opacity-50"
                        >
                          {serpCheckingId === row.id ? "Checking..." : "Check SERP"}
                        </button>
                        <a
                          href={row.sourceUrl}
                          target="_blank"
                          rel="noreferrer noopener"
                          className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-primary"
                          aria-label="Open source URL"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add & Verify Modal */}
      {addOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-xl border border-border bg-card p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-divider pb-3">
              <h2 className="text-[16px] font-semibold text-foreground">
                Add & Verify Backlink
              </h2>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="rounded-md p-1 text-muted-foreground hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {formError && (
              <div className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-destructive-bg p-3 text-[12px] text-destructive">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleAddBacklink} className="mt-4 space-y-4">
              <div>
                <label className="mb-1 block text-[13px] font-medium">
                  Website Project
                </label>
                <select
                  value={projectId || projects[0]?.id || ""}
                  onChange={(e) => setProjectId(e.target.value)}
                  className="h-9 w-full rounded-lg border border-input bg-background px-2.5 text-[13px]"
                >
                  {projects.length === 0 ? (
                    <option value="">No projects yet</option>
                  ) : (
                    projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.normalizedDomain})
                      </option>
                    ))
                  )}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-[13px] font-medium">
                  Source Page URL (contains the backlink)
                </label>
                <input
                  type="url"
                  required
                  value={sourceUrl}
                  onChange={(e) => setSourceUrl(e.target.value)}
                  placeholder="https://example.com/blog/post"
                  className="h-9 w-full rounded-lg border border-input bg-background px-3 text-[13px] outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="mb-1 block text-[13px] font-medium">
                  Target URL (your website)
                </label>
                <input
                  type="url"
                  required
                  value={targetUrl}
                  onChange={(e) => setTargetUrl(e.target.value)}
                  placeholder="https://skyglassiptv-app.com/"
                  className="h-9 w-full rounded-lg border border-input bg-background px-3 text-[13px] outline-none focus:border-primary"
                />
              </div>

              <div>
                <label className="mb-1 block text-[13px] font-medium">
                  Expected Anchor Text (Optional)
                </label>
                <input
                  type="text"
                  value={anchorText}
                  onChange={(e) => setAnchorText(e.target.value)}
                  placeholder="SkyGlass IPTV"
                  className="h-9 w-full rounded-lg border border-input bg-background px-3 text-[13px] outline-none focus:border-primary"
                />
              </div>

              <div className="flex justify-end gap-2 border-t border-divider pt-4">
                <button
                  type="button"
                  onClick={() => setAddOpen(false)}
                  className="h-9 rounded-lg border border-border px-3 text-[13px]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="h-9 rounded-lg bg-primary px-4 text-[13px] font-medium text-primary-foreground hover:bg-primary-hover disabled:opacity-60"
                >
                  {submitting ? "Verifying..." : "Save & Verify Now"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
