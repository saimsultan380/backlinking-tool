import { NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { verifyBacklink } from "@/lib/seo/backlink-verifier";
import { normalizeDomain } from "@/lib/utils";

const logPublishedSchema = z.object({
  workspaceId: z.string().uuid(),
  documentId: z.string().uuid(),
  publishedUrl: z.string().url("Enter a valid published URL"),
});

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
  const parsed = logPublishedSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid URL" },
      { status: 400 }
    );
  }

  const { workspaceId, documentId, publishedUrl } = parsed.data;

  const { data: doc, error: docError } = await supabase
    .from("content_documents")
    .select("*")
    .eq("id", documentId)
    .eq("workspace_id", workspaceId)
    .single();

  if (docError || !doc) {
    return NextResponse.json({ error: "Content document not found" }, { status: 404 });
  }

  const verification = await verifyBacklink({
    sourceUrl: publishedUrl,
    targetUrl: doc.target_url,
    expectedAnchorText: doc.anchor_text,
  });

  const now = new Date().toISOString();
  const sourceDomain = normalizeDomain(publishedUrl);

  const { data: backlink, error: blError } = await supabase
    .from("backlinks")
    .insert({
      workspace_id: workspaceId,
      project_id: doc.project_id,
      campaign_id: doc.campaign_id,
      source_url: publishedUrl,
      source_domain: sourceDomain,
      target_url: doc.target_url,
      anchor_text: verification.foundAnchorText ?? doc.anchor_text,
      link_attribute: verification.linkAttribute,
      rel_values: verification.relValues,
      live_status: verification.liveStatus,
      index_status: "unknown",
      http_status: verification.httpStatus,
      first_seen_at: verification.liveStatus === "verified_live" ? now : null,
      last_seen_at: verification.liveStatus === "verified_live" ? now : null,
      last_checked_at: now,
    })
    .select("id, live_status, source_domain")
    .single();

  if (blError) {
    return NextResponse.json({ error: blError.message }, { status: 400 });
  }

  await supabase
    .from("content_documents")
    .update({ approval_status: "published" })
    .eq("id", documentId);

  await supabase.from("activity_logs").insert({
    workspace_id: workspaceId,
    project_id: doc.project_id,
    actor_id: user.id,
    event_type: "content_published_logged",
    summary: `Logged & verified published URL on ${sourceDomain}: ${verification.liveStatus.replace(/_/g, " ")}`,
  });

  return NextResponse.json({ backlink, verification }, { status: 201 });
}
