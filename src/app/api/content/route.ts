import { NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const updateContentSchema = z.object({
  id: z.string().uuid(),
  workspaceId: z.string().uuid(),
  title: z.string().min(2).max(200).optional(),
  body: z.string().min(10).optional(),
  approvalStatus: z
    .enum(["draft", "pending_review", "approved", "rejected"])
    .optional(),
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
    .from("content_documents")
    .select(
      "id, project_id, campaign_id, title, content_type, body, target_url, anchor_text, approval_status, version_number, updated_at"
    )
    .eq("workspace_id", workspaceId)
    .order("updated_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ items: data ?? [] });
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
  const parsed = updateContentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid update payload" },
      { status: 400 }
    );
  }

  const d = parsed.data;
  const { data: existing } = await supabase
    .from("content_documents")
    .select("version_number, title, body")
    .eq("id", d.id)
    .eq("workspace_id", d.workspaceId)
    .single();

  if (!existing) {
    return NextResponse.json({ error: "Document not found" }, { status: 404 });
  }

  const nextVersion =
    d.title || d.body ? existing.version_number + 1 : existing.version_number;

  const { data: updated, error } = await supabase
    .from("content_documents")
    .update({
      title: d.title ?? existing.title,
      body: d.body ?? existing.body,
      approval_status: d.approvalStatus,
      version_number: nextVersion,
    })
    .eq("id", d.id)
    .eq("workspace_id", d.workspaceId)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  if (d.title || d.body) {
    await supabase.from("content_versions").insert({
      workspace_id: d.workspaceId,
      document_id: d.id,
      version_number: nextVersion,
      title: updated.title,
      body: updated.body,
      edited_by: user.id,
    });
  }

  return NextResponse.json({ document: updated });
}
