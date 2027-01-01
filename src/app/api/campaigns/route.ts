import { NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const createCampaignSchema = z.object({
  workspaceId: z.string().uuid(),
  projectId: z.string().uuid(),
  name: z.string().min(2).max(140),
  objective: z.string().max(500).optional(),
  targetUrl: z.string().url(),
  anchorText: z.string().max(160).optional(),
  contentType: z.string().default("article"),
  draftTitle: z.string().min(2).max(200),
  draftBody: z.string().min(10),
  opportunityIds: z.array(z.string().uuid()).min(1),
  status: z.enum(["draft", "active"]).default("active"),
});

export async function GET(request: Request) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase is not configured" },
      { status: 503 }
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const workspaceId = searchParams.get("workspaceId") ?? "";

  const { data, error } = await supabase
    .from("campaigns")
    .select(
      "id, name, objective, status, total_targets, completed_targets, verified_count, pending_count, created_at, projects(normalized_domain)"
    )
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ items: data ?? [] });
}

export async function POST(request: Request) {
  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return NextResponse.json(
      { error: "Supabase is not configured" },
      { status: 503 }
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const parsed = createCampaignSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid campaign payload" },
      { status: 400 }
    );
  }

  const d = parsed.data;

  const { data: campaign, error: campError } = await supabase
    .from("campaigns")
    .insert({
      workspace_id: d.workspaceId,
      project_id: d.projectId,
      name: d.name.trim(),
      objective: d.objective?.trim() || null,
      status: d.status,
      total_targets: d.opportunityIds.length,
      completed_targets: 0,
      verified_count: 0,
      pending_count: d.opportunityIds.length,
      created_by: user.id,
    })
    .select("id, name, status")
    .single();

  if (campError || !campaign) {
    return NextResponse.json(
      { error: campError?.message ?? "Failed to create campaign" },
      { status: 400 }
    );
  }

  await supabase.from("campaign_opportunities").insert(
    d.opportunityIds.map((oppId) => ({
      workspace_id: d.workspaceId,
      campaign_id: campaign.id,
      opportunity_id: oppId,
      status: "queued",
    }))
  );

  const { data: doc } = await supabase
    .from("content_documents")
    .insert({
      workspace_id: d.workspaceId,
      project_id: d.projectId,
      campaign_id: campaign.id,
      title: d.draftTitle.trim(),
      content_type: d.contentType,
      body: d.draftBody,
      target_url: d.targetUrl,
      anchor_text: d.anchorText?.trim() || null,
      approval_status: "pending_review",
      created_by: user.id,
    })
    .select("id")
    .single();

  if (doc) {
    await supabase.from("content_versions").insert({
      workspace_id: d.workspaceId,
      document_id: doc.id,
      version_number: 1,
      title: d.draftTitle.trim(),
      body: d.draftBody,
      edited_by: user.id,
    });
  }

  await supabase.from("activity_logs").insert({
    workspace_id: d.workspaceId,
    project_id: d.projectId,
    actor_id: user.id,
    event_type: "campaign_created",
    summary: `Created campaign "${d.name.trim()}" with ${d.opportunityIds.length} target platforms`,
  });

  return NextResponse.json({ campaign }, { status: 201 });
}
