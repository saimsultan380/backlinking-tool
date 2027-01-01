import { NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { decryptSecret } from "@/lib/security/crypto";
import { publishWordPressPost } from "@/lib/publishing/wordpress-connector";
import { normalizeDomain } from "@/lib/utils";

const publishSchema = z.object({
  workspaceId: z.string().uuid(),
  documentId: z.string().uuid(),
  publishingAccountId: z.string().uuid(),
  publishStatus: z.enum(["draft", "publish"]).default("publish"),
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
  const parsed = publishSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid publish payload" },
      { status: 400 }
    );
  }

  const { workspaceId, documentId, publishingAccountId, publishStatus } =
    parsed.data;
  const idempotencyKey = `pub-${documentId}-${publishingAccountId}-${publishStatus}`;

  const { data: existingPost } = await supabase
    .from("published_posts")
    .select("id, published_url, external_post_id, status")
    .eq("idempotency_key", idempotencyKey)
    .maybeSingle();

  if (existingPost) {
    return NextResponse.json({
      publishedPost: existingPost,
      idempotentReplay: true,
    });
  }

  const [{ data: doc }, { data: account }] = await Promise.all([
    supabase
      .from("content_documents")
      .select("*")
      .eq("id", documentId)
      .eq("workspace_id", workspaceId)
      .single(),
    supabase
      .from("publishing_accounts")
      .select("*")
      .eq("id", publishingAccountId)
      .eq("workspace_id", workspaceId)
      .single(),
  ]);

  if (!doc || !account) {
    return NextResponse.json(
      { error: "Content document or publishing account not found" },
      { status: 404 }
    );
  }

  if (doc.approval_status !== "approved") {
    return NextResponse.json(
      { error: "Content must be approved before publishing." },
      { status: 400 }
    );
  }

  if (account.platform !== "wordpress" || !account.encrypted_secret) {
    return NextResponse.json(
      { error: "Selected publishing connector is not ready." },
      { status: 400 }
    );
  }

  try {
    const appPassword = decryptSecret(account.encrypted_secret);
    const result = await publishWordPressPost({
      siteUrl: account.site_url,
      username: account.username ?? "",
      appPassword,
      title: doc.title,
      contentHtml: doc.body,
      status: publishStatus,
    });

    const { data: publishedPost } = await supabase
      .from("published_posts")
      .insert({
        workspace_id: workspaceId,
        document_id: documentId,
        publishing_account_id: publishingAccountId,
        external_post_id: result.externalPostId,
        published_url: result.publishedUrl,
        idempotency_key: idempotencyKey,
        status: "published",
      })
      .select("*")
      .single();

    await supabase
      .from("content_documents")
      .update({ approval_status: "published" })
      .eq("id", documentId);

    if (publishStatus === "publish") {
      await supabase.from("backlinks").insert({
        workspace_id: workspaceId,
        project_id: doc.project_id,
        campaign_id: doc.campaign_id,
        source_url: result.publishedUrl,
        source_domain: normalizeDomain(result.publishedUrl),
        target_url: doc.target_url,
        anchor_text: doc.anchor_text,
        live_status: "published",
        index_status: "unknown",
      });
    }

    return NextResponse.json({ publishedPost }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Publishing failed",
      },
      { status: 500 }
    );
  }
}
