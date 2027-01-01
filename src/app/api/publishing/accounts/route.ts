import { NextResponse } from "next/server";
import { z } from "zod";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { encryptSecret } from "@/lib/security/crypto";
import { validateWordPressConnection } from "@/lib/publishing/wordpress-connector";

const connectAccountSchema = z.object({
  workspaceId: z.string().uuid(),
  platform: z.enum(["wordpress", "wordpress_com", "wix", "blogger"]),
  displayName: z.string().min(2).max(120),
  siteUrl: z.string().url(),
  username: z.string().min(1),
  secret: z.string().min(4),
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
    .from("publishing_accounts")
    .select(
      "id, platform, display_name, site_url, username, status, last_validated_at, created_at"
    )
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ accounts: data ?? [] });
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
  const parsed = connectAccountSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid account payload" },
      { status: 400 }
    );
  }

  const d = parsed.data;

  if (d.platform === "wordpress") {
    const check = await validateWordPressConnection({
      siteUrl: d.siteUrl,
      username: d.username,
      appPassword: d.secret,
    });
    if (!check.valid) {
      return NextResponse.json(
        { error: check.error ?? "WordPress validation failed" },
        { status: 400 }
      );
    }
  } else {
    return NextResponse.json(
      {
        error: `${d.platform} OAuth integration requires official provider OAuth credentials in .env.local.`,
      },
      { status: 503 }
    );
  }

  const encryptedSecret = encryptSecret(d.secret);

  const { data: account, error } = await supabase
    .from("publishing_accounts")
    .insert({
      workspace_id: d.workspaceId,
      platform: d.platform,
      display_name: d.displayName.trim(),
      site_url: d.siteUrl.trim(),
      username: d.username.trim(),
      encrypted_secret: encryptedSecret,
      status: "connected",
      last_validated_at: new Date().toISOString(),
    })
    .select("id, platform, display_name, site_url, username, status, last_validated_at")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ account }, { status: 201 });
}
