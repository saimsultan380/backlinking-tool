import { NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const createSessionSchema = z.object({
  workspaceId: z.string().uuid(),
  projectId: z.string().uuid().optional().nullable(),
  platformName: z.string().min(2).max(120),
  targetUrl: z.string().url("Valid submission URL required"),
});

const updateSessionSchema = z.object({
  id: z.string().uuid(),
  workspaceId: z.string().uuid(),
  status: z.enum([
    "running",
    "paused_for_user",
    "completed",
    "terminated",
  ]),
  currentStep: z.string().max(200).optional(),
  publishedUrl: z.string().url().optional().or(z.literal("")),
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
    .from("browser_sessions")
    .select("*")
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false })
    .limit(25);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ sessions: data ?? [] });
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
  const parsed = createSessionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid session payload" },
      { status: 400 }
    );
  }

  const { data, error } = await supabase
    .from("browser_sessions")
    .insert({
      workspace_id: parsed.data.workspaceId,
      project_id: parsed.data.projectId ?? null,
      platform_name: parsed.data.platformName.trim(),
      target_url: parsed.data.targetUrl.trim(),
      status: "paused_for_user",
      current_step:
        "Awaiting Playwright worker & user login/consent verification",
      created_by: user.id,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ session: data }, { status: 201 });
}

export async function PATCH(request: Request) {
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
  const parsed = updateSessionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid session update" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const { data, error } = await supabase
    .from("browser_sessions")
    .update({
      status: d.status,
      current_step: d.currentStep ?? undefined,
      published_url: d.publishedUrl || null,
    })
    .eq("id", d.id)
    .eq("workspace_id", d.workspaceId)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ session: data });
}
