"use client";

import { useState } from "react";
import {
  Bookmark,
  CheckCircle2,
  ExternalLink,
  Flag,
  Globe,
  Info,
  X,
} from "lucide-react";
import type { BacklinkOpportunity } from "@/types/opportunities";
import { StatusBadge } from "@/components/ui/status-badge";
import { formatNumber, formatShortDate } from "@/lib/utils";

interface OpportunityDrawerProps {
  opportunity: BacklinkOpportunity | null;
  onClose: () => void;
  onToggleFavourite: (opp: BacklinkOpportunity) => void;
  onReportIssue: (
    opp: BacklinkOpportunity,
    reason: string,
    details: string
  ) => Promise<void>;
}

export function OpportunityDrawer({
  opportunity,
  onClose,
  onToggleFavourite,
  onReportIssue,
}: OpportunityDrawerProps) {
  const [reportOpen, setReportOpen] = useState(false);
  const [reason, setReason] = useState("Broken or dead submission URL");
  const [details, setDetails] = useState("");
  const [submittingReport, setSubmittingReport] = useState(false);
  const [reportFeedback, setReportFeedback] = useState<string | null>(null);

  if (!opportunity) return null;

  const handleReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingReport(true);
    setReportFeedback(null);
    try {
      await onReportIssue(opportunity, reason, details);
      setReportFeedback("Issue report submitted for review.");
      setDetails("");
      setReportOpen(false);
    } catch (err) {
      setReportFeedback(
        err instanceof Error ? err.message : "Failed to submit report"
      );
    } finally {
      setSubmittingReport(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
      <div
        className="fixed inset-0"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className="relative z-10 flex h-full w-full max-w-lg flex-col border-l border-border bg-card shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-border px-6 py-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border bg-background text-primary">
              <Globe className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-[18px] font-semibold text-foreground">
                {opportunity.platformName}
              </h2>
              <p className="text-[13px] text-muted-foreground">
                {opportunity.platformDomain} • {opportunity.categoryName}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="rounded-lg p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {/* Quick Status Row */}
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={opportunity.availabilityStatus} />
            <StatusBadge status={opportunity.expectedLinkAttribute} />
            <span className="rounded-md border border-border bg-muted px-2 py-0.5 text-[11px] font-medium capitalize text-foreground">
              {opportunity.isFree ? "Free" : opportunity.estimatedCost ?? "Paid"}
            </span>
            <span className="rounded-md border border-border bg-muted px-2 py-0.5 text-[11px] font-medium capitalize text-foreground">
              {opportunity.difficulty} difficulty
            </span>
          </div>

          {/* SEO Metrics (Honest Unknown when unlicensed) */}
          <div className="rounded-xl border border-border bg-background p-4">
            <div className="mb-2 flex items-center justify-between">
              <h3 className="text-[13px] font-semibold text-foreground">
                SEO Metrics
              </h3>
              <span className="text-[11px] text-muted-foreground">
                Provider: {opportunity.metricProvider ?? "Not connected"}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-lg border border-border bg-card p-2.5">
                <p className="text-[11px] text-muted-foreground">DR</p>
                <p className="mt-0.5 text-[16px] font-semibold text-foreground tabular-nums">
                  {opportunity.domainRating ?? "Unknown"}
                </p>
              </div>
              <div className="rounded-lg border border-border bg-card p-2.5">
                <p className="text-[11px] text-muted-foreground">DA</p>
                <p className="mt-0.5 text-[16px] font-semibold text-foreground tabular-nums">
                  {opportunity.domainAuthority ?? "Unknown"}
                </p>
              </div>
              <div className="rounded-lg border border-border bg-card p-2.5">
                <p className="text-[11px] text-muted-foreground">Est. Traffic</p>
                <p className="mt-0.5 text-[16px] font-semibold text-foreground tabular-nums">
                  {opportunity.estimatedTraffic !== null
                    ? formatNumber(opportunity.estimatedTraffic)
                    : "Unknown"}
                </p>
              </div>
            </div>
          </div>

          {/* URLs */}
          <div className="space-y-2.5 rounded-xl border border-border bg-background p-4 text-[13px]">
            <div>
              <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                Homepage URL
              </span>
              <a
                href={opportunity.homepageUrl}
                target="_blank"
                rel="noreferrer noopener"
                className="mt-0.5 flex items-center gap-1.5 text-primary hover:underline"
              >
                <span className="truncate">{opportunity.homepageUrl}</span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0" />
              </a>
            </div>
            {opportunity.submissionUrl && (
              <div>
                <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                  Submission URL
                </span>
                <a
                  href={opportunity.submissionUrl}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="mt-0.5 flex items-center gap-1.5 text-primary hover:underline"
                >
                  <span className="truncate">{opportunity.submissionUrl}</span>
                  <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                </a>
              </div>
            )}
          </div>

          {/* Requirements */}
          <div className="rounded-xl border border-border bg-background p-4">
            <h3 className="text-[13px] font-semibold text-foreground">
              Submission Requirements
            </h3>
            <dl className="mt-3 grid grid-cols-2 gap-y-2.5 text-[12px]">
              <dt className="text-muted-foreground">Registration</dt>
              <dd className="font-medium text-foreground">
                {opportunity.registrationRequired ? "Required" : "Not required"}
              </dd>
              <dt className="text-muted-foreground">Email Verification</dt>
              <dd className="font-medium text-foreground">
                {opportunity.emailVerificationRequired
                  ? "Required"
                  : "Not required"}
              </dd>
              <dt className="text-muted-foreground">Manual Approval</dt>
              <dd className="font-medium text-foreground">
                {opportunity.manualApprovalRequired
                  ? "Editorial review"
                  : "Instant / Self-serve"}
              </dd>
              <dt className="text-muted-foreground">Official API</dt>
              <dd className="font-medium text-foreground">
                {opportunity.apiSupported ? "Supported" : "Manual / Browser"}
              </dd>
              <dt className="text-muted-foreground">Last Validated</dt>
              <dd className="font-medium text-foreground">
                {formatShortDate(opportunity.lastValidatedAt)}
              </dd>
            </dl>
          </div>

          {/* Submission Guide & Rules */}
          {opportunity.submissionInstructions && (
            <div className="rounded-xl border border-border bg-background p-4">
              <div className="flex items-center gap-1.5 text-[13px] font-semibold text-foreground">
                <CheckCircle2 className="h-4 w-4 text-primary" />
                Submission Guide
              </div>
              <p className="mt-2 text-[13px] leading-relaxed text-secondary-foreground">
                {opportunity.submissionInstructions}
              </p>
            </div>
          )}

          {opportunity.platformRules && (
            <div className="rounded-xl border border-border bg-background p-4">
              <div className="flex items-center gap-1.5 text-[13px] font-semibold text-foreground">
                <Info className="h-4 w-4 text-warning" />
                Platform Rules
              </div>
              <p className="mt-2 text-[13px] leading-relaxed text-secondary-foreground">
                {opportunity.platformRules}
              </p>
            </div>
          )}

          {reportFeedback && (
            <div className="rounded-lg border border-border bg-muted p-3 text-[12px] text-foreground">
              {reportFeedback}
            </div>
          )}

          {reportOpen && (
            <form
              onSubmit={handleReport}
              className="space-y-3 rounded-xl border border-border bg-background p-4"
            >
              <h4 className="text-[13px] font-semibold text-foreground">
                Report Broken or Outdated Opportunity
              </h4>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="h-9 w-full rounded-lg border border-input bg-card px-2.5 text-[13px]"
              >
                <option>Broken or dead submission URL</option>
                <option>Platform closed or no longer accepts links</option>
                <option>Incorrect cost or link attribute</option>
                <option>Duplicate platform entry</option>
              </select>
              <textarea
                rows={2}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Optional details..."
                className="w-full rounded-lg border border-input bg-card p-2.5 text-[13px] outline-none focus:border-primary"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReportOpen(false)}
                  className="h-8 rounded-md border border-border px-3 text-[12px]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submittingReport}
                  className="h-8 rounded-md bg-destructive px-3 text-[12px] font-medium text-white disabled:opacity-60"
                >
                  {submittingReport ? "Sending..." : "Submit Report"}
                </button>
              </div>
            </form>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-card px-6 py-3.5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onToggleFavourite(opportunity)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-[13px] font-medium text-foreground hover:bg-muted"
            >
              <Bookmark
                className={`h-3.5 w-3.5 ${
                  opportunity.isFavourite
                    ? "fill-primary text-primary"
                    : "text-muted-foreground"
                }`}
              />
              {opportunity.isFavourite ? "Saved" : "Save"}
            </button>
            <button
              type="button"
              onClick={() => setReportOpen((prev) => !prev)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-background px-3 text-[13px] font-medium text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <Flag className="h-3.5 w-3.5" />
              Report Issue
            </button>
          </div>

          <a
            href={opportunity.submissionUrl ?? opportunity.homepageUrl}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-4 text-[13px] font-medium text-primary-foreground hover:bg-primary-hover"
          >
            Visit Platform
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </aside>
    </div>
  );
}
