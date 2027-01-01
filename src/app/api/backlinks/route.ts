import { NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { verifyBacklink } from "@/lib/seo/backlink-verifier";
import { normalizeDomain } from "@/lib/utils";

const createBacklinkSchema = z.object({
  workspaceId: z.string().uuid(),
  projectId: z.string().uuid(),
  sourceUrl: z.string().url("Valid source URL required"),
  targetUrl: z.string().url("Valid target URL required"),
  anchorText: z.string().max(255).optional(),
  verifyNow: z.boolean().default(true),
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
  const projectId = searchParams.get("projectId") ?? "all";
  const liveStatus = searchParams.get("liveStatus") ?? "all";
  const q = (searchParams.get("q") ?? "").trim();

  let query = supabase
    .from("backlinks")
    .select(
      "id, workspace_id, project_id, source_url, source_domain, target_url, anchor_text, link_attribute, rel_values, live_status, index_status, http_status, domain_rating, first_seen_at, last_seen_at, last_checked_at, created_at"
    )
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false })
    .limit(100);

  if (projectId !== "all") query = query.eq("project_id", projectId);
  if (liveStatus !== "all") query = query.eq("live_status", liveStatus);
  if (q) {
    query = query.or(
      `source_domain.ilike.%${q}%,source_url.ilike.%${q}%,anchor_text.ilike.%${q}%`
    );
  }

  const { data, error } = await query;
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
  const parsed = createBacklinkSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid backlink payload" },
      { status: 400 }
    );
  }

  const { workspaceId, projectId, sourceUrl, targetUrl, anchorText, verifyNow } =
    parsed.data;

  const verification = verifyNow
    ? await verifyBacklink({
        sourceUrl,
        targetUrl,
        expectedAnchorText: anchorText,
      })
    : null;

  const now = new Date().toISOString();
  const sourceDomain = normalizeDomain(sourceUrl);

  const { data: inserted, error } = await supabase
    .from("backlinks")
    .insert({
      workspace_id: workspaceId,
      project_id: projectId,
      source_url: sourceUrl,
      source_domain: sourceDomain,
      target_url: targetUrl,
      anchor_text: verification?.foundAnchorText ?? anchorText ?? null,
      link_attribute: verification?.linkAttribute ?? "follow_eligible",
      rel_values: verification?.relValues ?? [],
      live_status: verification?.liveStatus ?? "pending",
      index_status: "unknown",
      http_status: verification?.httpStatus ?? null,
      first_seen_at:
        verification?.liveStatus === "verified_live" ? now : null,
      last_seen_at: verification?.liveStatus === "verified_live" ? now : null,
      last_checked_at: verification ? now : null,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  if (verification) {
    await supabase.from("backlink_checks").insert({
      workspace_id: workspaceId,
      backlink_id: inserted.id,
      http_status: verification.httpStatus,
      live_status: verification.liveStatus,
      found_target_url: verification.foundTargetUrl,
      found_anchor_text: verification.foundAnchorText,
      rel_values: verification.relValues,
      evidence_snippet: verification.evidenceSnippet,
      redirect_chain: verification.redirectChain,
    });

    await supabase.from("activity_logs").insert({
      workspace_id: workspaceId,
      project_id: projectId,
      actor_id: user.id,
      event_type: "backlink_verified",
      summary: `Checked ${sourceDomain}: ${verification.liveStatus.replace(/_/g, " ")}`,
    });
  }

  return NextResponse.json({ backlink: inserted, verification }, { status: 201 });
}
