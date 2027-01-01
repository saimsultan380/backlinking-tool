import { NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  generateIndexNowKey,
  submitToIndexNow,
  verifyIndexNowKeyFile,
} from "@/lib/integrations/indexnow";

const actionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("generate_key"),
    workspaceId: z.string().uuid(),
    projectId: z.string().uuid(),
    host: z.string().min(3),
  }),
  z.object({
    action: z.literal("verify_key"),
    workspaceId: z.string().uuid(),
    projectId: z.string().uuid(),
  }),
  z.object({
    action: z.literal("submit_urls"),
    workspaceId: z.string().uuid(),
    projectId: z.string().uuid(),
    urls: z.array(z.string().url()).min(1).max(100),
  }),
]);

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

  const [connectionsRes, submissionsRes] = await Promise.all([
    supabase
      .from("indexnow_connections")
      .select("id, project_id, host, api_key, key_location, key_verified, last_verified_at")
      .eq("workspace_id", workspaceId),
    supabase
      .from("index_submissions")
      .select("id, project_id, provider, submitted_urls, http_status, status, response_summary, submitted_at")
      .eq("workspace_id", workspaceId)
      .order("submitted_at", { ascending: false })
      .limit(20),
  ]);

  return NextResponse.json({
    connections: connectionsRes.data ?? [],
    submissions: submissionsRes.data ?? [],
  });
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
  const parsed = actionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid IndexNow payload" },
      { status: 400 }
    );
  }

  const payload = parsed.data;

  if (payload.action === "generate_key") {
    const apiKey = generateIndexNowKey();
    const host = payload.host.replace(/^https?:\/\//i, "").replace(/\/.*$/, "");
    const keyLocation = `https://${host}/${apiKey}.txt`;

    const { data, error } = await supabase
      .from("indexnow_connections")
      .upsert(
        {
          workspace_id: payload.workspaceId,
          project_id: payload.projectId,
          host,
          api_key: apiKey,
          key_location: keyLocation,
          key_verified: false,
          last_verified_at: null,
        },
        { onConflict: "project_id" }
      )
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ connection: data });
  }

  const { data: conn } = await supabase
    .from("indexnow_connections")
    .select("*")
    .eq("workspace_id", payload.workspaceId)
    .eq("project_id", payload.projectId)
    .maybeSingle();

  if (!conn) {
    return NextResponse.json(
      { error: "Generate an IndexNow key for this project first." },
      { status: 404 }
    );
  }

  if (payload.action === "verify_key") {
    const verification = await verifyIndexNowKeyFile({
      host: conn.host,
      apiKey: conn.api_key,
    });

    await supabase
      .from("indexnow_connections")
      .update({
        key_verified: verification.verified,
        last_verified_at: new Date().toISOString(),
      })
      .eq("id", conn.id);

    return NextResponse.json({ verification });
  }

  if (!conn.key_verified) {
    return NextResponse.json(
      { error: "Verify your hosted IndexNow key file before submitting URLs." },
      { status: 400 }
    );
  }

  const result = await submitToIndexNow({
    host: conn.host,
    apiKey: conn.api_key,
    keyLocation: conn.key_location,
    urlList: payload.urls,
  });

  await supabase.from("index_submissions").insert({
    workspace_id: payload.workspaceId,
    project_id: payload.projectId,
    provider: "indexnow",
    submitted_urls: payload.urls,
    http_status: result.httpStatus,
    status: result.ok ? "submitted" : "failed",
    response_summary: result.summary,
  });

  return NextResponse.json({ result });
}
