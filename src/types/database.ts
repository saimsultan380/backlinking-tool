export type WorkspaceRole =
  | "platform_super_admin"
  | "platform_support_admin"
  | "agency_owner"
  | "workspace_admin"
  | "seo_manager"
  | "team_member"
  | "read_only_client";

export type CampaignStatus = "draft" | "active" | "paused" | "completed" | "archived";

export type BacklinkLiveStatus =
  | "pending"
  | "submitted"
  | "awaiting_approval"
  | "published"
  | "verified_live"
  | "link_missing"
  | "anchor_changed"
  | "destination_changed"
  | "attributes_changed"
  | "page_deleted"
  | "broken_page"
  | "login_required"
  | "access_restricted"
  | "inconclusive"
  | "temporary_failure";

export type IndexStatus =
  | "queued"
  | "validating"
  | "accessible"
  | "indexability_issue"
  | "eligible_for_discovery"
  | "notification_submitted"
  | "awaiting_inspection"
  | "crawl_observed"
  | "indexed_confirmed"
  | "search_result_observed"
  | "not_indexed_confirmed"
  | "canonicalized_elsewhere"
  | "unknown"
  | "failed";

export type DateRangePreset =
  | "today"
  | "yesterday"
  | "7d"
  | "28d"
  | "30d"
  | "90d"
  | "this_month"
  | "last_month";

export interface WorkspaceSummary {
  id: string;
  name: string;
  slug: string;
  planTier: string;
  isDemo: boolean;
  role: WorkspaceRole;
}

export interface ProjectSummary {
  id: string;
  workspaceId: string;
  name: string;
  websiteUrl: string;
  normalizedDomain: string;
  country: string | null;
  industry: string | null;
  gscConnected: boolean;
}

export interface CampaignRow {
  id: string;
  name: string;
  domain: string;
  projectId: string;
  progress: number;
  verified: number;
  pending: number;
  status: CampaignStatus;
  createdAt: string;
}

export interface BacklinkRow {
  id: string;
  sourceUrl: string;
  sourceDomain: string;
  targetUrl: string;
  anchorText: string | null;
  linkAttribute: "follow_eligible" | "nofollow" | "sponsored" | "ugc" | "other";
  liveStatus: BacklinkLiveStatus;
  indexStatus: IndexStatus;
  domainRating: number | null;
  lastCheckedAt: string | null;
}

export interface AttentionItem {
  id: string;
  title: string;
  description: string;
  severity: "warning" | "error" | "info";
  href: string;
  timestamp: string;
}

export interface ActivityItem {
  id: string;
  eventType: string;
  summary: string;
  actor: string;
  timestamp: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  severity: "info" | "success" | "warning" | "error";
  isRead: boolean;
  createdAt: string;
  actionUrl?: string;
}

export interface DashboardMetrics {
  isDemo: boolean;
  totalBacklinks: number;
  totalBacklinksChange: number | null;
  referringDomains: number;
  newReferringDomains: number;
  referringDomainsChange: number | null;
  verifiedLiveLinks: number;
  livePercentage: number;
  confirmedIndexedPages: number;
  inspectionCoverage: number;
  pendingChecks: number;
  lostBacklinks: number;
  lostBacklinksChange: number | null;
  activeCampaigns: number;
  availableCredits: number;
  growthSeries: Array<{
    date: string;
    totalBacklinks: number;
    verifiedBacklinks: number;
    referringDomains: number;
  }>;
  indexingDistribution: Array<{
    key: string;
    label: string;
    count: number;
    color: string;
  }>;
  newVsLostSeries: Array<{
    date: string;
    newLinks: number;
    lostLinks: number;
  }>;
  linkAttributes: Array<{
    label: string;
    count: number;
    color: string;
  }>;
  campaigns: CampaignRow[];
  recentBacklinks: BacklinkRow[];
  attentionRequired: AttentionItem[];
  recentActivity: ActivityItem[];
}
