import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type {
  BacklinkRow,
  CampaignRow,
  DashboardMetrics,
  NotificationItem,
  ProjectSummary,
  WorkspaceRole,
  WorkspaceSummary,
} from "@/types/database";

export async function GET(request: Request) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json({ authenticated: false, configured: false });
  }

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ authenticated: false, configured: true });
  }

  const { searchParams } = new URL(request.url);
  const requestedProjectId = searchParams.get("projectId") ?? "all";

  // 1. Fetch workspaces via workspace_members
  const { data: memberRows } = await supabase
    .from("workspace_members")
    .select("role, workspaces(id, name, slug, plan_tier, is_demo)")
    .eq("user_id", user.id);

  const workspaces: WorkspaceSummary[] = (memberRows ?? [])
    .map((row) => {
      const ws = Array.isArray(row.workspaces)
        ? row.workspaces[0]
        : row.workspaces;
      if (!ws) return null;
      return {
        id: ws.id as string,
        name: ws.name as string,
        slug: ws.slug as string,
        planTier: ws.plan_tier as string,
        isDemo: Boolean(ws.is_demo),
        role: row.role as WorkspaceRole,
      };
    })
    .filter((w): w is WorkspaceSummary => w !== null);

  const activeWorkspace = workspaces[0];
  if (!activeWorkspace) {
    return NextResponse.json({
      authenticated: true,
      configured: true,
      user: { id: user.id, email: user.email },
      workspaces: [],
      projects: [],
      notifications: [],
      dashboardMetrics: null,
    });
  }

  // 2. Fetch projects, wallet, notifications, campaigns, backlinks, activity
  const [
    projectsRes,
    walletRes,
    notifRes,
    campaignsRes,
    backlinksRes,
    activityRes,
  ] = await Promise.all([
    supabase
      .from("projects")
      .select(
        "id, workspace_id, name, website_url, normalized_domain, target_country, industry, gsc_connected"
      )
      .eq("workspace_id", activeWorkspace.id)
      .order("created_at", { ascending: false }),
    supabase
      .from("credit_wallets")
      .select("available_credits, reserved_credits, monthly_allowance")
      .eq("workspace_id", activeWorkspace.id)
      .maybeSingle(),
    supabase
      .from("notifications")
      .select("id, title, message, severity, is_read, action_url, created_at")
      .eq("workspace_id", activeWorkspace.id)
      .order("created_at", { ascending: false })
      .limit(10),
    supabase
      .from("campaigns")
      .select(
        "id, name, project_id, status, total_targets, completed_targets, verified_count, pending_count, created_at, projects(normalized_domain)"
      )
      .eq("workspace_id", activeWorkspace.id)
      .order("created_at", { ascending: false })
      .limit(10),
    supabase
      .from("backlinks")
      .select(
        "id, project_id, source_url, source_domain, target_url, anchor_text, link_attribute, live_status, index_status, domain_rating, last_checked_at"
      )
      .eq("workspace_id", activeWorkspace.id)
      .order("created_at", { ascending: false })
      .limit(50),
    supabase
      .from("activity_logs")
      .select("id, event_type, summary, created_at")
      .eq("workspace_id", activeWorkspace.id)
      .order("created_at", { ascending: false })
      .limit(8),
  ]);

  const projects: ProjectSummary[] = (projectsRes.data ?? []).map((p) => ({
    id: p.id,
    workspaceId: p.workspace_id,
    name: p.name,
    websiteUrl: p.website_url,
    normalizedDomain: p.normalized_domain,
    country: p.target_country,
    industry: p.industry,
    gscConnected: p.gsc_connected,
  }));

  const notifications: NotificationItem[] = (notifRes.data ?? []).map((n) => ({
    id: n.id,
    title: n.title,
    message: n.message,
    severity: n.severity,
    isRead: n.is_read,
    createdAt: n.created_at,
    actionUrl: n.action_url ?? undefined,
  }));

  const rawCampaigns = (campaignsRes.data ?? []).filter(
    (c) =>
      requestedProjectId === "all" || c.project_id === requestedProjectId
  );

  const campaigns: CampaignRow[] = rawCampaigns.map((c) => {
    const proj = Array.isArray(c.projects) ? c.projects[0] : c.projects;
    const progress =
      c.total_targets > 0
        ? Math.round((c.completed_targets / c.total_targets) * 100)
        : 0;
    return {
      id: c.id,
      name: c.name,
      domain: (proj?.normalized_domain as string | undefined) ?? "—",
      projectId: c.project_id,
      progress,
      verified: c.verified_count,
      pending: c.pending_count,
      status: c.status,
      createdAt: c.created_at,
    };
  });

  const scopedBacklinks = (backlinksRes.data ?? []).filter(
    (b) =>
      requestedProjectId === "all" || b.project_id === requestedProjectId
  );

  const recentBacklinks: BacklinkRow[] = scopedBacklinks
    .slice(0, 10)
    .map((b) => ({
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
    }));

  const totalBacklinks = scopedBacklinks.length;
  const uniqueDomains = new Set(scopedBacklinks.map((b) => b.source_domain))
    .size;
  const verifiedLiveLinks = scopedBacklinks.filter(
    (b) => b.live_status === "verified_live"
  ).length;
  const confirmedIndexedPages = scopedBacklinks.filter(
    (b) => b.index_status === "indexed_confirmed"
  ).length;
  const lostBacklinks = scopedBacklinks.filter(
    (b) => b.live_status === "page_deleted" || b.live_status === "link_missing"
  ).length;
  const pendingChecks = scopedBacklinks.filter(
    (b) => b.live_status === "pending" || b.live_status === "awaiting_approval"
  ).length;

  const dashboardMetrics: DashboardMetrics = {
    isDemo: activeWorkspace.isDemo,
    totalBacklinks,
    totalBacklinksChange: null,
    referringDomains: uniqueDomains,
    newReferringDomains: 0,
    referringDomainsChange: null,
    verifiedLiveLinks,
    livePercentage:
      totalBacklinks > 0
        ? Number(((verifiedLiveLinks / totalBacklinks) * 100).toFixed(1))
        : 0,
    confirmedIndexedPages,
    inspectionCoverage:
      totalBacklinks > 0
        ? Number(((confirmedIndexedPages / totalBacklinks) * 100).toFixed(1))
        : 0,
    pendingChecks,
    lostBacklinks,
    lostBacklinksChange: null,
    activeCampaigns: campaigns.filter((c) => c.status === "active").length,
    availableCredits: Number(walletRes.data?.available_credits ?? 0),
    growthSeries: [],
    indexingDistribution: [
      {
        key: "indexed_confirmed",
        label: "Confirmed Indexed",
        count: confirmedIndexedPages,
        color: "var(--chart-green)",
      },
      {
        key: "not_indexed_confirmed",
        label: "Not Indexed",
        count: scopedBacklinks.filter(
          (b) => b.index_status === "not_indexed_confirmed"
        ).length,
        color: "var(--chart-red)",
      },
      {
        key: "awaiting_inspection",
        label: "Pending Inspection",
        count: scopedBacklinks.filter(
          (b) => b.index_status === "awaiting_inspection"
        ).length,
        color: "var(--chart-amber)",
      },
      {
        key: "unknown",
        label: "Unknown",
        count: scopedBacklinks.filter((b) => b.index_status === "unknown")
          .length,
        color: "var(--chart-neutral)",
      },
      {
        key: "indexability_issue",
        label: "Technical Issues",
        count: scopedBacklinks.filter(
          (b) => b.index_status === "indexability_issue"
        ).length,
        color: "var(--chart-indigo)",
      },
    ],
    newVsLostSeries: [],
    linkAttributes: [
      {
        label: "Follow Eligible",
        count: scopedBacklinks.filter(
          (b) => b.link_attribute === "follow_eligible"
        ).length,
        color: "var(--chart-blue)",
      },
      {
        label: "Nofollow",
        count: scopedBacklinks.filter((b) => b.link_attribute === "nofollow")
          .length,
        color: "var(--chart-teal)",
      },
      {
        label: "UGC",
        count: scopedBacklinks.filter((b) => b.link_attribute === "ugc").length,
        color: "var(--chart-indigo)",
      },
      {
        label: "Sponsored",
        count: scopedBacklinks.filter((b) => b.link_attribute === "sponsored")
          .length,
        color: "var(--chart-amber)",
      },
      {
        label: "Other",
        count: scopedBacklinks.filter((b) => b.link_attribute === "other")
          .length,
        color: "var(--chart-neutral)",
      },
    ],
    campaigns,
    recentBacklinks,
    attentionRequired:
      projects.length === 0
        ? [
            {
              id: "att-empty-proj",
              title: "Add your first website project",
              description:
                "Create a website project to start discovering backlink opportunities and tracking links.",
              severity: "info",
              href: "/projects",
              timestamp: "Setup",
            },
          ]
        : [],
    recentActivity: (activityRes.data ?? []).map((a) => ({
      id: a.id,
      eventType: a.event_type,
      summary: a.summary,
      actor: "Workspace Member",
      timestamp: new Date(a.created_at).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      }),
    })),
  };

  return NextResponse.json({
    authenticated: true,
    configured: true,
    user: { id: user.id, email: user.email },
    workspaces,
    projects,
    notifications,
    dashboardMetrics,
  });
}
