"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Database,
  Download,
  ExternalLink,
  Layers,
  Plus,
  Search,
  ShieldCheck,
  UploadCloud,
  X,
} from "lucide-react";
import { useAppContext } from "@/components/providers/app-provider";
import { StatusBadge } from "@/components/ui/status-badge";
import { OpportunityDrawer } from "@/components/database/opportunity-drawer";
import { ImportOpportunitiesModal } from "@/components/database/import-opportunities-modal";
import { AddOpportunityModal } from "@/components/database/add-opportunity-modal";
import { cn, csvSafeCell, formatNumber, formatShortDate } from "@/lib/utils";
import type {
  BacklinkOpportunity,
  OpportunitiesQueryResponse,
} from "@/types/opportunities";

const CATEGORY_TABS = [
  { slug: "all", label: "All" },
  { slug: "product-launch-platforms", label: "Product Launch" },
  { slug: "saas-directories", label: "SaaS Directories" },
  { slug: "technology-directories", label: "Tech Directories" },
  { slug: "startup-directories", label: "Startup" },
  { slug: "developer-communities", label: "Developer" },
  { slug: "blogging-platforms", label: "Blogging" },
  { slug: "review-platforms", label: "Reviews" },
  { slug: "web-2-0-publishing", label: "Web 2.0" },
];

export default function BacklinkDatabasePage() {
  const queryClient = useQueryClient();
  const { activeWorkspace, isAuthenticated } = useAppContext();

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);
  const [searchInput, setSearchInput] = useState("");
  const [categorySlug, setCategorySlug] = useState("all");
  const [isFree, setIsFree] = useState("all");
  const [difficulty, setDifficulty] = useState("all");
  const [linkAttribute, setLinkAttribute] = useState("all");
  const [apiSupported, setApiSupported] = useState("all");
  const [favouritesOnly, setFavouritesOnly] = useState(false);

  const [selectedOpp, setSelectedOpp] = useState<BacklinkOpportunity | null>(
    null
  );
  const [importOpen, setImportOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [actionBanner, setActionBanner] = useState<string | null>(null);

  const queryParams = new URLSearchParams({
    page: String(page),
    pageSize: String(pageSize),
    q: searchInput,
    category: categorySlug,
    isFree,
    difficulty,
    linkAttribute,
    apiSupported,
    favouritesOnly: String(favouritesOnly),
    workspaceId: activeWorkspace.id,
  });

  const { data, isLoading, isError } = useQuery<OpportunitiesQueryResponse>({
    queryKey: ["opportunities", queryParams.toString()],
    queryFn: async () => {
      const res = await fetch(`/api/opportunities?${queryParams.toString()}`);
      if (!res.ok) throw new Error("Failed to load backlink opportunities");
      return res.json();
    },
  });

  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const categories = data?.categories ?? [];
  const stats = data?.stats ?? {
    totalOpportunities: 0,
    activeOpportunities: 0,
    totalCategories: 0,
    savedCount: 0,
  };

  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const startRow = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const endRow = Math.min(page * pageSize, total);

  const invalidate = () =>
    queryClient.invalidateQueries({ queryKey: ["opportunities"] });

  const handleToggleFavourite = async (opp: BacklinkOpportunity) => {
    setActionBanner(null);
    if (!isAuthenticated) {
      setActionBanner("Sign in to save favourite opportunities to your workspace.");
      return;
    }

    const res = await fetch("/api/opportunities/favourites", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        workspaceId: activeWorkspace.id,
        opportunityId: opp.id,
      }),
    });
    if (res.ok) {
      const { saved } = await res.json();
      if (selectedOpp?.id === opp.id) {
        setSelectedOpp({ ...opp, isFavourite: saved });
      }
      await invalidate();
    }
  };

  const handleReportIssue = async (
    opp: BacklinkOpportunity,
    reason: string,
    details: string
  ) => {
    if (!isAuthenticated) {
      throw new Error("Sign in to submit an opportunity issue report.");
    }
    const res = await fetch("/api/opportunities/report", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        workspaceId: activeWorkspace.id,
        opportunityId: opp.id,
        reason,
        details,
      }),
    });
    const body = await res.json();
    if (!res.ok) throw new Error(body.error ?? "Failed to report issue");
  };

  const handleExportCsv = () => {
    const headers = [
      "Platform Name",
      "Domain",
      "Category",
      "Homepage URL",
      "Submission URL",
      "DR",
      "DA",
      "Link Attribute",
      "Cost",
      "Difficulty",
      "Availability",
    ];
    const rows = items.map((o) =>
      [
        csvSafeCell(o.platformName),
        csvSafeCell(o.platformDomain),
        csvSafeCell(o.categoryName),
        csvSafeCell(o.homepageUrl),
        csvSafeCell(o.submissionUrl ?? ""),
        csvSafeCell(o.domainRating ?? "Unknown"),
        csvSafeCell(o.domainAuthority ?? "Unknown"),
        csvSafeCell(o.expectedLinkAttribute),
        csvSafeCell(o.isFree ? "Free" : o.estimatedCost ?? "Paid"),
        csvSafeCell(o.difficulty),
        csvSafeCell(o.availabilityStatus),
      ].join(",")
    );
    const csv = [headers.map(csvSafeCell).join(","), ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "apexrank-backlink-opportunities.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const clearFilters = () => {
    setSearchInput("");
    setCategorySlug("all");
    setIsFree("all");
    setDifficulty("all");
    setLinkAttribute("all");
    setApiSupported("all");
    setFavouritesOnly(false);
    setPage(1);
  };

  const activeFilterChips: Array<{ label: string; onClear: () => void }> = [];
  if (categorySlug !== "all") {
    activeFilterChips.push({
      label: `Category: ${categorySlug}`,
      onClear: () => {
        setCategorySlug("all");
        setPage(1);
      },
    });
  }
  if (isFree !== "all") {
    activeFilterChips.push({
      label: `Cost: ${isFree}`,
      onClear: () => {
        setIsFree("all");
        setPage(1);
      },
    });
  }
  if (difficulty !== "all") {
    activeFilterChips.push({
      label: `Difficulty: ${difficulty}`,
      onClear: () => {
        setDifficulty("all");
        setPage(1);
      },
    });
  }
  if (linkAttribute !== "all") {
    activeFilterChips.push({
      label: `Link: ${linkAttribute}`,
      onClear: () => {
        setLinkAttribute("all");
        setPage(1);
      },
    });
  }
  if (apiSupported === "true") {
    activeFilterChips.push({
      label: "API Supported",
      onClear: () => {
        setApiSupported("all");
        setPage(1);
      },
    });
  }
  if (favouritesOnly) {
    activeFilterChips.push({
      label: "Saved Only",
      onClear: () => {
        setFavouritesOnly(false);
        setPage(1);
      },
    });
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-[24px] font-semibold tracking-tight text-foreground">
            Backlink Database
          </h1>
          <p className="mt-0.5 text-[13px] text-muted-foreground">
            Verified backlink platforms with transparent submission rules and
            honest SEO metrics.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setImportOpen(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-[13px] font-medium text-foreground hover:bg-muted"
          >
            <UploadCloud className="h-3.5 w-3.5 text-muted-foreground" />
            Import CSV
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={items.length === 0}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-card px-3 text-[13px] font-medium text-foreground hover:bg-muted disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5 text-muted-foreground" />
            Export
          </button>
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-[13px] font-medium text-primary-foreground hover:bg-primary-hover"
          >
            <Plus className="h-4 w-4" />
            Add Opportunity
          </button>
        </div>
      </div>

      {actionBanner && (
        <div className="flex items-center justify-between rounded-lg border border-amber-500/20 bg-warning-bg px-4 py-2 text-[12px] text-warning">
          <span>{actionBanner}</span>
          <button
            type="button"
            onClick={() => setActionBanner(null)}
            className="ml-2 font-medium underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Summary Stats */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="flex items-center justify-between rounded-xl border border-border bg-card px-4 py-3">
          <div>
            <p className="text-[12px] text-muted-foreground">
              Total Opportunities
            </p>
            <p className="mt-0.5 text-[22px] font-semibold text-foreground tabular-nums">
              {formatNumber(stats.totalOpportunities)}
            </p>
          </div>
          <Database className="h-4 w-4 text-primary" />
        </div>
        <div className="flex items-center justify-between rounded-xl border border-border bg-card px-4 py-3">
          <div>
            <p className="text-[12px] text-muted-foreground">
              Verified Active
            </p>
            <p className="mt-0.5 text-[22px] font-semibold text-success tabular-nums">
              {formatNumber(stats.activeOpportunities)}
            </p>
          </div>
          <ShieldCheck className="h-4 w-4 text-success" />
        </div>
        <div className="flex items-center justify-between rounded-xl border border-border bg-card px-4 py-3">
          <div>
            <p className="text-[12px] text-muted-foreground">Categories</p>
            <p className="mt-0.5 text-[22px] font-semibold text-foreground tabular-nums">
              {formatNumber(stats.totalCategories)}
            </p>
          </div>
          <Layers className="h-4 w-4 text-muted-foreground" />
        </div>
        <div className="flex items-center justify-between rounded-xl border border-border bg-card px-4 py-3">
          <div>
            <p className="text-[12px] text-muted-foreground">
              Saved Opportunities
            </p>
            <p className="mt-0.5 text-[22px] font-semibold text-foreground tabular-nums">
              {formatNumber(stats.savedCount)}
            </p>
          </div>
          <Bookmark className="h-4 w-4 text-primary" />
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto border-b border-border pb-2">
        {CATEGORY_TABS.map((tab) => (
          <button
            key={tab.slug}
            type="button"
            onClick={() => {
              setCategorySlug(tab.slug);
              setPage(1);
            }}
            className={cn(
              "rounded-lg px-3 py-1.5 text-[13px] font-medium whitespace-nowrap transition",
              categorySlug === tab.slug
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center gap-2.5">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            type="text"
            value={searchInput}
            onChange={(e) => {
              setSearchInput(e.target.value);
              setPage(1);
            }}
            placeholder="Search platform or domain..."
            className="h-9 w-full rounded-lg border border-border bg-card pr-3 pl-8 text-[13px] text-foreground outline-none focus:border-primary"
          />
        </div>

        <select
          aria-label="Filter by cost"
          value={isFree}
          onChange={(e) => {
            setIsFree(e.target.value);
            setPage(1);
          }}
          className="h-9 rounded-lg border border-border bg-card px-2.5 text-[13px]"
        >
          <option value="all">Cost: All</option>
          <option value="free">Free Only</option>
          <option value="paid">Paid Only</option>
        </select>

        <select
          aria-label="Filter by difficulty"
          value={difficulty}
          onChange={(e) => {
            setDifficulty(e.target.value);
            setPage(1);
          }}
          className="h-9 rounded-lg border border-border bg-card px-2.5 text-[13px]"
        >
          <option value="all">Difficulty: All</option>
          <option value="easy">Easy</option>
          <option value="medium">Medium</option>
          <option value="hard">Hard</option>
        </select>

        <select
          aria-label="Filter by link attribute"
          value={linkAttribute}
          onChange={(e) => {
            setLinkAttribute(e.target.value);
            setPage(1);
          }}
          className="h-9 rounded-lg border border-border bg-card px-2.5 text-[13px]"
        >
          <option value="all">Attribute: All</option>
          <option value="follow_eligible">Follow Eligible</option>
          <option value="nofollow">Nofollow</option>
          <option value="ugc">UGC</option>
          <option value="sponsored">Sponsored</option>
        </select>

        <button
          type="button"
          onClick={() => {
            setApiSupported((prev) => (prev === "true" ? "all" : "true"));
            setPage(1);
          }}
          className={cn(
            "h-9 rounded-lg border px-3 text-[13px] font-medium transition",
            apiSupported === "true"
              ? "border-primary bg-primary-light text-primary"
              : "border-border bg-card text-foreground hover:bg-muted"
          )}
        >
          API Supported
        </button>

        <button
          type="button"
          onClick={() => {
            setFavouritesOnly((prev) => !prev);
            setPage(1);
          }}
          className={cn(
            "inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-[13px] font-medium transition",
            favouritesOnly
              ? "border-primary bg-primary-light text-primary"
              : "border-border bg-card text-foreground hover:bg-muted"
          )}
        >
          <Bookmark className="h-3.5 w-3.5" />
          Saved
        </button>
      </div>

      {/* Active Filter Chips */}
      {activeFilterChips.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          {activeFilterChips.map((chip) => (
            <span
              key={chip.label}
              className="inline-flex items-center gap-1 rounded-md border border-border bg-card px-2.5 py-1 text-[12px] text-foreground"
            >
              {chip.label}
              <button
                type="button"
                onClick={chip.onClear}
                aria-label={`Clear ${chip.label}`}
                className="text-muted-foreground hover:text-foreground"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
          <button
            type="button"
            onClick={clearFilters}
            className="text-[12px] font-medium text-primary hover:underline"
          >
            Clear all
          </button>
        </div>
      )}

      {/* Server-Paginated Table */}
      <div className="overflow-hidden rounded-xl border border-border bg-card">
        <div className="w-full overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead className="border-b border-border bg-table-header">
              <tr>
                <th className="h-10 px-4 text-[12px] font-medium text-muted-foreground">
                  Platform
                </th>
                <th className="h-10 px-4 text-[12px] font-medium text-muted-foreground">
                  Category
                </th>
                <th className="h-10 px-4 text-right text-[12px] font-medium text-muted-foreground">
                  DR
                </th>
                <th className="h-10 px-4 text-right text-[12px] font-medium text-muted-foreground">
                  DA
                </th>
                <th className="h-10 px-4 text-[12px] font-medium text-muted-foreground">
                  Link Type
                </th>
                <th className="h-10 px-4 text-[12px] font-medium text-muted-foreground">
                  Cost
                </th>
                <th className="h-10 px-4 text-[12px] font-medium text-muted-foreground">
                  Difficulty
                </th>
                <th className="h-10 px-4 text-[12px] font-medium text-muted-foreground">
                  Last Verified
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
                    colSpan={9}
                    className="py-10 text-center text-[13px] text-muted-foreground"
                  >
                    Loading backlink opportunities...
                  </td>
                </tr>
              ) : isError ? (
                <tr>
                  <td
                    colSpan={9}
                    className="py-10 text-center text-[13px] text-destructive"
                  >
                    Could not load backlink opportunities.
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td
                    colSpan={9}
                    className="py-10 text-center text-[13px] text-muted-foreground"
                  >
                    No opportunities match your current filters.
                  </td>
                </tr>
              ) : (
                items.map((opp) => (
                  <tr
                    key={opp.id}
                    onClick={() => setSelectedOpp(opp)}
                    className="h-12 cursor-pointer transition-colors hover:bg-muted/40"
                  >
                    <td className="px-4 py-2.5">
                      <div className="min-w-[170px]">
                        <p className="text-[13px] font-medium text-foreground">
                          {opp.platformName}
                        </p>
                        <p className="text-[11px] text-muted-foreground">
                          {opp.platformDomain}
                        </p>
                      </div>
                    </td>
                    <td className="px-4 py-2.5 text-[13px] whitespace-nowrap text-foreground">
                      {opp.categoryName}
                    </td>
                    <td className="px-4 py-2.5 text-right text-[12px] text-muted-foreground tabular-nums">
                      {opp.domainRating ?? "Unknown"}
                    </td>
                    <td className="px-4 py-2.5 text-right text-[12px] text-muted-foreground tabular-nums">
                      {opp.domainAuthority ?? "Unknown"}
                    </td>
                    <td className="px-4 py-2.5">
                      <StatusBadge status={opp.expectedLinkAttribute} />
                    </td>
                    <td className="px-4 py-2.5 text-[12px] whitespace-nowrap text-foreground">
                      {opp.isFree ? "Free" : opp.estimatedCost ?? "Paid"}
                    </td>
                    <td className="px-4 py-2.5 text-[12px] capitalize text-muted-foreground">
                      {opp.difficulty}
                    </td>
                    <td className="px-4 py-2.5 text-[12px] whitespace-nowrap text-muted-foreground">
                      {formatShortDate(opp.lastValidatedAt)}
                    </td>
                    <td
                      className="px-4 py-2.5 text-right"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleToggleFavourite(opp)}
                          aria-label={`Save ${opp.platformName}`}
                          className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-primary"
                        >
                          <Bookmark
                            className={cn(
                              "h-3.5 w-3.5",
                              opp.isFavourite && "fill-primary text-primary"
                            )}
                          />
                        </button>
                        <a
                          href={opp.submissionUrl ?? opp.homepageUrl}
                          target="_blank"
                          rel="noreferrer noopener"
                          aria-label={`Visit ${opp.platformName}`}
                          className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-primary"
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

        {/* Pagination Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border bg-card px-4 py-2.5 text-[12px] text-muted-foreground">
          <span className="tabular-nums">
            Showing {startRow}–{endRow} of {formatNumber(total)} results
          </span>

          <div className="flex items-center gap-3">
            <select
              aria-label="Rows per page"
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
              className="h-7 rounded-md border border-border bg-background px-2 text-[12px] text-foreground"
            >
              {[10, 25, 50, 100].map((size) => (
                <option key={size} value={size}>
                  {size} / page
                </option>
              ))}
            </select>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex h-7 items-center gap-1 rounded-md border border-border px-2 font-medium text-foreground hover:bg-muted disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                Prev
              </button>
              <span className="px-1 tabular-nums">
                {page} / {totalPages}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex h-7 items-center gap-1 rounded-md border border-border px-2 font-medium text-foreground hover:bg-muted disabled:opacity-40"
              >
                Next
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Drawers & Modals */}
      <OpportunityDrawer
        opportunity={selectedOpp}
        onClose={() => setSelectedOpp(null)}
        onToggleFavourite={handleToggleFavourite}
        onReportIssue={handleReportIssue}
      />

      <ImportOpportunitiesModal
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onSuccess={invalidate}
      />

      <AddOpportunityModal
        open={addOpen}
        categories={categories}
        onClose={() => setAddOpen(false)}
        onSuccess={invalidate}
      />
    </div>
  );
}
