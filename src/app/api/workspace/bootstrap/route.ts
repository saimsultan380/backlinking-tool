import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type {
  ActivityItem,
  BacklinkRow,
  CampaignRow,
  NotificationItem,
  ProjectSummary,
  WorkspaceRole,
  WorkspaceSummary,
} from "@/types/database";

export async function GET() {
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
      workspaces: [],
      projects: [],
      notifications: [],
      campaigns: [],
      backlinks: [],
      indexingUrls: [],
      availableCredits: 0,
      recentActivity: [],
    });
  }

  const [
    projectsRes,
    walletRes,
    notifRes,
    campaignsRes,
    backlinksRes,
    indexingRes,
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
      .select("available_credits")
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
      .limit(100),
    supabase
      .from("backlinks")
      .select(
        "id, project_id, source_url, source_domain, target_url, anchor_text, link_attribute, live_status, index_status, domain_rating, last_checked_at, created_at"
      )
      .eq("workspace_id", activeWorkspace.id)
      .order("created_at", { ascending: false })
      .limit(500),
    supabase
      .from("indexing_urls")
      .select("id, project_id, google_index_status, technical_indexability")
      .eq("workspace_id", activeWorkspace.id)
      .limit(500),
    supabase
      .from("activity_logs")
      .select("id, event_type, summary, created_at")
      .eq("workspace_id", activeWorkspace.id)
      .order("created_at", { ascending: false })
      .limit(12),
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

  const campaigns: CampaignRow[] = (campaignsRes.data ?? []).map((c) => {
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

  const backlinks: Array<BacklinkRow & { projectId: string; createdAt: string }> =
    (backlinksRes.data ?? []).map((b) => ({
      id: b.id,
      projectId: b.project_id,
      sourceUrl: b.source_url,
      sourceDomain: b.source_domain,
      targetUrl: b.target_url,
      anchorText: b.anchor_text,
      linkAttribute: b.link_attribute,
      liveStatus: b.live_status,
      indexStatus: b.index_status,
      domainRating: b.domain_rating,
      lastCheckedAt: b.last_checked_at,
      createdAt: b.created_at,
    }));

  const recentActivity: ActivityItem[] = (activityRes.data ?? []).map((a) => ({
    id: a.id,
    eventType: a.event_type,
    summary: a.summary,
    actor: "Workspace Member",
    timestamp: new Date(a.created_at).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    }),
  }));

  return NextResponse.json({
    authenticated: true,
    configured: true,
    workspaces,
    projects,
    notifications,
    campaigns,
    backlinks,
    indexingUrls: indexingRes.data ?? [],
    availableCredits: Number(walletRes.data?.available_credits ?? 0),
    recentActivity,
  });
}
