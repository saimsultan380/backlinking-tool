import { cn } from "@/lib/utils";

type Tone = "success" | "warning" | "error" | "info" | "neutral";

const TONE_CLASSES: Record<Tone, string> = {
  success: "bg-success-bg text-success border-emerald-500/20",
  warning: "bg-warning-bg text-warning border-amber-500/20",
  error: "bg-destructive-bg text-destructive border-red-500/20",
  info: "bg-info-bg text-info border-sky-500/20",
  neutral: "bg-muted text-muted-foreground border-border",
};

const STATUS_MAP: Record<string, { label: string; tone: Tone }> = {
  // Campaign statuses
  active: { label: "Active", tone: "info" },
  completed: { label: "Completed", tone: "success" },
  paused: { label: "Paused", tone: "warning" },
  draft: { label: "Draft", tone: "neutral" },
  archived: { label: "Archived", tone: "neutral" },

  // Backlink live statuses
  verified_live: { label: "Verified Live", tone: "success" },
  published: { label: "Published", tone: "success" },
  pending: { label: "Pending", tone: "neutral" },
  submitted: { label: "Submitted", tone: "info" },
  awaiting_approval: { label: "Awaiting Approval", tone: "warning" },
  link_missing: { label: "Link Missing", tone: "error" },
  page_deleted: { label: "Page Deleted", tone: "error" },
  broken_page: { label: "Broken Page", tone: "error" },
  anchor_changed: { label: "Anchor Changed", tone: "warning" },
  destination_changed: { label: "URL Changed", tone: "warning" },
  attributes_changed: { label: "Attr Changed", tone: "warning" },

  // Index statuses
  indexed_confirmed: { label: "Indexed Confirmed", tone: "success" },
  search_result_observed: { label: "SERP Observed", tone: "info" },
  crawl_observed: { label: "Crawl Observed", tone: "info" },
  awaiting_inspection: { label: "Pending Inspection", tone: "warning" },
  indexability_issue: { label: "Indexability Issue", tone: "warning" },
  not_indexed_confirmed: { label: "Not Indexed", tone: "error" },
  canonicalized_elsewhere: { label: "Canonicalized", tone: "warning" },
  unknown: { label: "Unknown", tone: "neutral" },

  // Link attributes
  follow_eligible: { label: "Follow", tone: "success" },
  nofollow: { label: "Nofollow", tone: "neutral" },
  ugc: { label: "UGC", tone: "info" },
  sponsored: { label: "Sponsored", tone: "warning" },
  other: { label: "Other", tone: "neutral" },
};

export function StatusBadge({
  status,
  className,
}: {
  status: string;
  className?: string;
}) {
  const mapped = STATUS_MAP[status] ?? {
    label: status.replace(/_/g, " "),
    tone: "neutral" as Tone,
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap",
        TONE_CLASSES[mapped.tone],
        className
      )}
    >
      <span
        className={cn(
          "h-1.5 w-1.5 rounded-full",
          mapped.tone === "success" && "bg-success",
          mapped.tone === "warning" && "bg-warning",
          mapped.tone === "error" && "bg-destructive",
          mapped.tone === "info" && "bg-info",
          mapped.tone === "neutral" && "bg-muted-foreground"
        )}
      />
      {mapped.label}
    </span>
  );
}
