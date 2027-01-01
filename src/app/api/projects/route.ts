import { NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { normalizeDomain } from "@/lib/utils";

const createProjectSchema = z.object({
  workspaceId: z.string().uuid(),
  name: z.string().min(2, "Project name must be at least 2 characters").max(120),
  websiteUrl: z
    .string()
    .url("Enter a valid URL starting with http:// or https://"),
  country: z.string().max(80).optional(),
  industry: z.string().max(120).optional(),
  description: z.string().max(500).optional(),
});

export async function GET() {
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

  const { data, error } = await supabase
    .from("projects")
    .select(
      "id, workspace_id, name, website_url, normalized_domain, target_country, industry, description, gsc_connected, created_at"
    )
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ projects: data ?? [] });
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
  const parsed = createProjectSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid project payload" },
      { status: 400 }
    );
  }

  const { workspaceId, name, websiteUrl, country, industry, description } =
    parsed.data;
  const normalizedDomain = normalizeDomain(websiteUrl);

  const { data: project, error } = await supabase
    .from("projects")
    .insert({
      workspace_id: workspaceId,
      name: name.trim(),
      website_url: websiteUrl.trim(),
      normalized_domain: normalizedDomain,
      target_country: country?.trim() || null,
      industry: industry?.trim() || null,
      description: description?.trim() || null,
    })
    .select(
      "id, workspace_id, name, website_url, normalized_domain, target_country, industry, gsc_connected, created_at"
    )
    .single();

  if (error) {
    const message =
      error.code === "23505"
        ? `A project for ${normalizedDomain} already exists in this workspace.`
        : error.message;
    return NextResponse.json({ error: message }, { status: 400 });
  }

  await supabase.from("activity_logs").insert({
    workspace_id: workspaceId,
    project_id: project.id,
    actor_id: user.id,
    event_type: "project_created",
    summary: `Added website project ${normalizedDomain}`,
  });

  return NextResponse.json({ project }, { status: 201 });
}
