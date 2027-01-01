import { NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { verifyBacklink } from "@/lib/seo/backlink-verifier";

const verifySchema = z.object({
  backlinkId: z.string().uuid().optional(),
  workspaceId: z.string().uuid().optional(),
  sourceUrl: z.string().url(),
  targetUrl: z.string().url(),
  expectedAnchorText: z.string().optional().nullable(),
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
  const parsed = verifySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid verify payload" },
      { status: 400 }
    );
  }

  const { backlinkId, workspaceId, sourceUrl, targetUrl, expectedAnchorText } =
    parsed.data;

  const result = await verifyBacklink({
    sourceUrl,
    targetUrl,
    expectedAnchorText,
  });

  if (backlinkId && workspaceId) {
    const now = new Date().toISOString();
    await supabase
      .from("backlinks")
      .update({
        live_status: result.liveStatus,
        http_status: result.httpStatus,
        link_attribute: result.linkAttribute,
        rel_values: result.relValues,
        anchor_text: result.foundAnchorText ?? expectedAnchorText ?? null,
        last_seen_at:
          result.liveStatus === "verified_live" ? now : undefined,
        last_checked_at: now,
      })
      .eq("id", backlinkId)
      .eq("workspace_id", workspaceId);

    await supabase.from("backlink_checks").insert({
      workspace_id: workspaceId,
      backlink_id: backlinkId,
      http_status: result.httpStatus,
      live_status: result.liveStatus,
      found_target_url: result.foundTargetUrl,
      found_anchor_text: result.foundAnchorText,
      rel_values: result.relValues,
      evidence_snippet: result.evidenceSnippet,
      redirect_chain: result.redirectChain,
    });
  }

  return NextResponse.json({ verification: result });
}
